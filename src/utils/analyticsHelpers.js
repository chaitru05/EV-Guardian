/**
 * EV Guardian - Pure Analytics Calculation & Insight Helpers
 * Every metric is computed strictly from genuine vehicle history records.
 * Missing or non-numeric entries are excluded rather than replaced with defaults.
 */

export function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export function fmt(value, decimals = 1) {
  const n = toNumber(value);
  return n === null ? null : n.toFixed(decimals);
}

export function computeStats(records, field) {
  if (!Array.isArray(records) || records.length === 0) {
    return { count: 0, mean: null, min: null, max: null, first: null, last: null, delta: null };
  }
  const values = [];
  for (const row of records) {
    const n = toNumber(row?.[field]);
    if (n !== null) values.push(n);
  }
  if (values.length === 0) {
    return { count: 0, mean: null, min: null, max: null, first: null, last: null, delta: null };
  }
  let sum = 0;
  let min = values[0];
  let max = values[0];
  for (const v of values) {
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const first = values[0];
  const last = values[values.length - 1];
  return {
    count: values.length,
    mean: sum / values.length,
    min,
    max,
    first,
    last,
    delta: values.length >= 2 ? last - first : null,
  };
}

export function filterHistoryRecords(history, recordFilter, startDate, endDate) {
  if (!Array.isArray(history) || history.length === 0) return [];

  let filtered = history;
  if (startDate || endDate) {
    filtered = history.filter((row) => {
      const dateStr = row?.Timestamp ? String(row.Timestamp).slice(0, 10) : '';
      if (!dateStr) return true;
      if (startDate && dateStr < startDate) return false;
      if (endDate && dateStr > endDate) return false;
      return true;
    });
  }

  if (recordFilter === '10') return filtered.slice(-10);
  if (recordFilter === '25') return filtered.slice(-25);
  return filtered;
}

export function formatShortLabel(ts, fallbackIdx) {
  if (!ts) return `#${fallbackIdx + 1}`;
  const s = String(ts);
  if (s.includes(' ')) {
    const [d, t] = s.split(' ');
    return `${d.slice(5)} ${t.slice(0, 5)}`;
  }
  return s.slice(0, 16);
}

export function computeThermalMetrics(records) {
  const battStats = computeStats(records, 'Battery_Temperature');
  const motorStats = computeStats(records, 'Motor_Temperature');

  let battAbove40 = 0;
  let battAbove50 = 0;
  let motorAbove65 = 0;

  for (const r of records) {
    const bt = toNumber(r?.Battery_Temperature);
    if (bt !== null) {
      if (bt > 40) battAbove40 += 1;
      if (bt > 50) battAbove50 += 1;
    }
    const mt = toNumber(r?.Motor_Temperature);
    if (mt !== null && mt > 65) {
      motorAbove65 += 1;
    }
  }

  return {
    battStats,
    motorStats,
    battAbove40,
    battAbove50,
    motorAbove65,
  };
}

export function computeRiskAndFaultAnalytics(records) {
  const riskCounts = { Low: 0, Medium: 0, High: 0 };
  const faultCounts = {};
  let validRiskTotal = 0;
  let validFaultTotal = 0;

  const timeline = [];
  const riskMap = { Low: 1, Medium: 2, High: 3 };

  records.forEach((row, idx) => {
    const risk = row?.Failure_Risk;
    if (risk && riskCounts[risk] !== undefined) {
      riskCounts[risk] += 1;
      validRiskTotal += 1;
    }
    const fault = row?.Predicted_Failure;
    if (fault) {
      faultCounts[fault] = (faultCounts[fault] || 0) + 1;
      validFaultTotal += 1;
    }
    timeline.push({
      index: idx + 1,
      label: formatShortLabel(row?.Timestamp, idx),
      timestamp: row?.Timestamp || `Record #${idx + 1}`,
      riskLabel: risk || 'Unavailable',
      riskLevel: riskMap[risk] ?? null,
      faultLabel: fault || 'Unavailable',
    });
  });

  const faultDistribution = Object.entries(faultCounts)
    .map(([name, count]) => ({
      name,
      count,
      percentage: validFaultTotal > 0 ? (count / validFaultTotal) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    riskCounts,
    validRiskTotal,
    faultDistribution,
    validFaultTotal,
    timeline,
  };
}

export function generateAnalyticsInsights(records) {
  if (!Array.isArray(records) || records.length === 0) return [];

  const insights = [];
  const sohStats = computeStats(records, 'Battery_SOH');
  const energyStats = computeStats(records, 'Energy_Consumption_Wh_per_km');
  const rangeStats = computeStats(records, 'Estimated_Range');
  const thermal = computeThermalMetrics(records);
  const risk = computeRiskAndFaultAnalytics(records);

  // 1. Battery SOH historical change
  if (sohStats.delta !== null) {
    const absDelta = Math.abs(sohStats.delta).toFixed(2);
    if (sohStats.delta < -1.0) {
      insights.push({
        id: 'insight-soh',
        category: 'Attention required',
        tone: 'warning',
        text: `Battery SOH decreased by ${absDelta} percentage points across the ${sohStats.count} selected records (from ${sohStats.first.toFixed(1)}% to ${sohStats.last.toFixed(1)}%).`,
      });
    } else {
      const sign = sohStats.delta >= 0 ? '+' : '';
      insights.push({
        id: 'insight-soh',
        category: 'Positive observation',
        tone: 'positive',
        text: `Battery SOH changed by ${sign}${sohStats.delta.toFixed(2)} percentage points across the ${sohStats.count} selected records (${sohStats.first.toFixed(1)}% to ${sohStats.last.toFixed(1)}%), remaining relatively stable.`,
      });
    }
  }

  // 2. Average energy consumption
  if (energyStats.mean !== null) {
    insights.push({
      id: 'insight-energy',
      category: 'Historical observation',
      tone: 'neutral',
      text: `Average energy consumption is ${energyStats.mean.toFixed(1)} Wh/km across ${energyStats.count} records (ranging from ${energyStats.min.toFixed(1)} to ${energyStats.max.toFixed(1)} Wh/km).`,
    });
  }

  // 3. Battery temperature threshold exceedances (> 40 °C configured in VehicleContext)
  if (thermal.battStats.count > 0) {
    if (thermal.battAbove40 > 0) {
      insights.push({
        id: 'insight-temp',
        category: 'Attention required',
        tone: thermal.battAbove50 > 0 ? 'critical' : 'warning',
        text: `Battery temperature exceeded the 40 °C normal threshold in ${thermal.battAbove40} of ${thermal.battStats.count} records (peak ${thermal.battStats.max.toFixed(1)} °C).`,
      });
    } else {
      insights.push({
        id: 'insight-temp',
        category: 'Positive observation',
        tone: 'positive',
        text: `Battery temperature stayed within the <= 40 °C normal threshold across all ${thermal.battStats.count} selected records (average ${thermal.battStats.mean.toFixed(1)} °C).`,
      });
    }
  }

  // 4. High failure-risk share
  if (risk.validRiskTotal > 0) {
    const highPct = (risk.riskCounts.High / risk.validRiskTotal) * 100;
    if (highPct >= 30) {
      insights.push({
        id: 'insight-risk',
        category: 'Attention required',
        tone: 'critical',
        text: `High-risk records represent ${highPct.toFixed(1)}% (${risk.riskCounts.High} of ${risk.validRiskTotal}) of the selected history.`,
      });
    } else {
      insights.push({
        id: 'insight-risk',
        category: highPct === 0 ? 'Positive observation' : 'Historical observation',
        tone: highPct === 0 ? 'positive' : 'neutral',
        text: `High-risk records represent ${highPct.toFixed(1)}% (${risk.riskCounts.High} of ${risk.validRiskTotal}) of the selected history, with ${risk.riskCounts.Low} Low-risk records.`,
      });
    }
  }

  // 5. Estimated range delta
  if (rangeStats.delta !== null) {
    const sign = rangeStats.delta >= 0 ? '+' : '';
    insights.push({
      id: 'insight-range',
      category: 'Historical observation',
      tone: 'neutral',
      text: `Estimated range changed by ${sign}${rangeStats.delta.toFixed(1)} km across the selected period (from ${rangeStats.first.toFixed(1)} km to ${rangeStats.last.toFixed(1)} km).`,
    });
  }

  return insights;
}

