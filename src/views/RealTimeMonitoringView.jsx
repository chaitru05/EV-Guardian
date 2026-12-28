import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  Gauge,
  History,
  Info,
  RefreshCw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useVehicle } from '../context/VehicleContext';
import {
  CHART_AXIS_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
} from '../theme/tokens';

const STATUS_STYLES = {
  normal: {
    badge: 'bg-[#DCEFE1] text-[#16834A]',
    dot: 'bg-[#16834A]',
    text: 'text-[#16834A]',
    label: 'Normal',
  },
  warning: {
    badge: 'bg-[#FEF3C7] text-[#8A5800]',
    dot: 'bg-[#E9A11B]',
    text: 'text-[#B7791F]',
    label: 'Warning',
  },
  critical: {
    badge: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: 'bg-[#DC4545]',
    text: 'text-[#DC4545]',
    label: 'Critical',
  },
  neutral: {
    badge: 'bg-white text-[#68776D]',
    dot: 'bg-[#68776D]',
    text: 'text-[#68776D]',
    label: 'Unavailable',
  },
};

const TREND_METRICS = [
  {
    id: 'battery_temp',
    label: 'Battery Temperature',
    field: 'Battery_Temperature',
    unit: '°C',
    decimals: 1,
    description: 'Recorded battery pack temperature across recent vehicle logs.',
  },
  {
    id: 'battery_soc',
    label: 'Battery Charge (SOC)',
    field: 'Battery_SOC',
    unit: '%',
    decimals: 1,
    description: 'Recorded battery charge percentage across recent logs.',
  },
  {
    id: 'speed',
    label: 'Vehicle Speed',
    field: 'Vehicle_Speed',
    unit: 'km/h',
    decimals: 1,
    description: 'Recorded driving speed across recent vehicle logs.',
  },
  {
    id: 'energy',
    label: 'Energy Consumption',
    field: 'Energy_Consumption_Wh_per_km',
    unit: 'Wh/km',
    decimals: 1,
    description: 'Recorded energy usage per kilometre across recent logs.',
  },
  {
    id: 'motor_temp',
    label: 'Motor Temperature',
    field: 'Motor_Temperature',
    unit: '°C',
    decimals: 1,
    description: 'Recorded traction motor temperature across recent logs.',
  },
];

function fmt(val, decimals = 1) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return null;
  return Number(val).toFixed(decimals);
}

function formatShortTime(ts) {
  if (!ts) return '';
  const str = String(ts);
  if (str.includes(' ')) {
    const [datePart, timePart] = str.split(' ');
    return `${datePart.slice(5)} ${timePart.slice(0, 5)}`;
  }
  return str.slice(0, 16);
}

function parseTimestampMs(ts) {
  if (!ts) return null;
  const parsed = Date.parse(String(ts).replace(' ', 'T'));
  return Number.isNaN(parsed) ? null : parsed;
}

function getSocTone(soc) {
  if (soc === null) return { tone: 'neutral', status: 'Unavailable' };
  if (soc < 25) return { tone: 'critical', status: 'Low Charge' };
  if (soc < 45) return { tone: 'warning', status: 'Moderate' };
  return { tone: 'normal', status: 'Good' };
}

function getSohTone(soh) {
  if (soh === null) return { tone: 'neutral', status: 'Unavailable' };
  if (soh < 75) return { tone: 'critical', status: 'Needs Attention' };
  if (soh < 85) return { tone: 'warning', status: 'Fair' };
  return { tone: 'normal', status: 'Healthy' };
}

function getBatteryTempTone(temp) {
  if (temp === null) return { tone: 'neutral', status: 'Unavailable' };
  if (temp > 50) return { tone: 'critical', status: 'Overheating' };
  if (temp > 40) return { tone: 'warning', status: 'Above Normal' };
  return { tone: 'normal', status: 'Normal' };
}

function getMotorTempTone(temp) {
  if (temp === null) return { tone: 'neutral', status: 'Unavailable' };
  if (temp > 80) return { tone: 'critical', status: 'High' };
  if (temp > 65) return { tone: 'warning', status: 'Elevated' };
  return { tone: 'normal', status: 'Normal' };
}

function getCellImbalanceTone(imbVolts) {
  if (imbVolts === null) return { tone: 'neutral', status: 'Unavailable' };
  if (imbVolts >= 0.05) return { tone: 'critical', status: 'High Spread' };
  if (imbVolts > 0.03) return { tone: 'warning', status: 'Elevated Spread' };
  return { tone: 'normal', status: 'Balanced' };
}

function buildDeduplicatedAlerts(latest, history, notifications) {
  const active = [];
  const historical = [];
  const seenKeys = new Set();

  const pushUniqueActive = (alert) => {
    if (seenKeys.has(alert.dedupeKey)) return;
    seenKeys.add(alert.dedupeKey);
    active.push(alert);
  };

  if (latest) {
    const ts = latest.Timestamp || 'Latest record';
    const battTemp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    const cellImb = latest.Battery_Cell_Imbalance != null ? Number(latest.Battery_Cell_Imbalance) : null;
    const soc = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
    const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
    const motorTemp = latest.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;

    if (latest.Predicted_Failure && latest.Predicted_Failure !== 'No Failure') {
      pushUniqueActive({
        id: 'alert-predicted-failure',
        dedupeKey: 'predicted_failure',
        title: `Recorded Fault Flag: ${latest.Predicted_Failure}`,
        parameter: 'Predicted_Failure',
        value: latest.Predicted_Failure,
        condition: 'Dataset fault signature != No Failure',
        severity: 'critical',
        timestamp: ts,
        action:
          latest.Preventive_Measure ||
          'Arrange prompt diagnostic inspection. Treat this flag as an analytical warning, not confirmed hardware damage.',
      });
    }

    if (latest.Failure_Risk === 'High' || latest.Failure_Risk === 'Medium') {
      pushUniqueActive({
        id: 'alert-failure-risk',
        dedupeKey: 'failure_risk',
        title: `${latest.Failure_Risk} Failure Risk Classification`,
        parameter: 'Failure Risk Tier',
        value: latest.Failure_Risk,
        condition: 'Risk tier classified as Medium or High',
        severity: latest.Failure_Risk === 'High' ? 'critical' : 'warning',
        timestamp: ts,
        action:
          latest.Preventive_Measure ||
          'Monitor vehicle condition and schedule inspection as advised.',
      });
    }

    if (battTemp !== null && battTemp > 40) {
      pushUniqueActive({
        id: 'alert-battery-temp',
        dedupeKey: 'battery_temp',
        title: battTemp > 50 ? 'High Battery Temperature' : 'Elevated Battery Temperature',
        parameter: 'Battery Temperature',
        value: `${battTemp.toFixed(1)} °C`,
        condition: battTemp > 50 ? '> 50.0 °C (Critical threshold)' : '> 40.0 °C (Warning threshold)',
        severity: battTemp > 50 ? 'critical' : 'warning',
        timestamp: ts,
        action:
          'Allow the battery pack to cool before heavy load or fast charging; inspect thermal cooling if elevated readings persist.',
      });
    }

    if (cellImb !== null && cellImb > 0.03) {
      pushUniqueActive({
        id: 'alert-cell-imbalance',
        dedupeKey: 'cell_imbalance',
        title: 'Elevated Cell Voltage Spread',
        parameter: 'Battery Cell Imbalance',
        value: `${(cellImb * 1000).toFixed(1)} mV (${cellImb.toFixed(3)} V)`,
        condition: cellImb >= 0.05 ? '>= 50 mV (Critical)' : '> 30 mV (Warning)',
        severity: cellImb >= 0.05 ? 'critical' : 'warning',
        timestamp: ts,
        action:
          'Allow complete AC charging/balancing cycle and check cell voltage spread on Battery Health.',
      });
    }

    if (soc !== null && soc < 25) {
      pushUniqueActive({
        id: 'alert-low-soc',
        dedupeKey: 'battery_soc',
        title: 'Low Battery Charge (SOC)',
        parameter: 'Battery SOC',
        value: `${soc.toFixed(1)}%`,
        condition: '< 25.0% remaining charge',
        severity: 'warning',
        timestamp: ts,
        action: 'Plan charging soon before longer travel.',
      });
    }

    if (soh !== null && soh < 75) {
      pushUniqueActive({
        id: 'alert-low-soh',
        dedupeKey: 'battery_soh',
        title: 'Reduced Battery Health (SOH)',
        parameter: 'Battery SOH',
        value: `${soh.toFixed(1)}%`,
        condition: '< 75.0% estimated capacity health',
        severity: 'warning',
        timestamp: ts,
        action: 'Review long-term capacity trend and schedule battery evaluation.',
      });
    }

    if (motorTemp !== null && motorTemp > 65) {
      pushUniqueActive({
        id: 'alert-motor-temp',
        dedupeKey: 'motor_temp',
        title: 'Elevated Motor Temperature',
        parameter: 'Motor Temperature',
        value: `${motorTemp.toFixed(1)} °C`,
        condition: motorTemp > 80 ? '> 80.0 °C (Critical)' : '> 65.0 °C (Warning)',
        severity: motorTemp > 80 ? 'critical' : 'warning',
        timestamp: ts,
        action: 'Reduce sustained heavy load and verify motor cooling performance.',
      });
    }
  }

  // Historical / cleared observations from history (excluding duplicate active keys on latest row)
  if (Array.isArray(history) && history.length > 1) {
    const priorRows = history.slice(0, -1);
    const prevTempPeak = priorRows.find((r) => Number(r.Battery_Temperature || 0) > 40);
    if (prevTempPeak && !seenKeys.has('battery_temp')) {
      historical.push({
        id: 'hist-temp-resolved',
        title: 'Earlier Elevated Battery Temperature Cleared',
        parameter: 'Battery Temperature',
        value: `${Number(prevTempPeak.Battery_Temperature).toFixed(1)} °C`,
        condition: '> 40.0 °C recorded earlier (now normal)',
        severity: 'normal',
        timestamp: prevTempPeak.Timestamp || 'Earlier record',
        action: 'Current reading has returned within the normal range (<= 40 °C).',
      });
    }

    const prevFaultRow = priorRows.find(
      (r) => r.Predicted_Failure && r.Predicted_Failure !== 'No Failure'
    );
    if (prevFaultRow && !seenKeys.has('predicted_failure')) {
      historical.push({
        id: 'hist-fault-resolved',
        title: `Previous Fault Flag (${prevFaultRow.Predicted_Failure})`,
        parameter: 'Predicted_Failure',
        value: prevFaultRow.Predicted_Failure,
        condition: 'Recorded in earlier history; latest record shows No Failure',
        severity: 'normal',
        timestamp: prevFaultRow.Timestamp || 'Earlier record',
        action: 'Continue monitoring recent readings to confirm stability.',
      });
    }
  }

  // Include system sync info from VehicleContext notifications
  const syncNotif = (notifications || []).find((n) => n.id === 'NOTIF-SYS-05');
  if (syncNotif) {
    historical.push({
      id: syncNotif.id,
      title: syncNotif.title,
      parameter: 'API Data Sync',
      value: 'Synchronized',
      condition: 'Latest dataset payload retrieved',
      severity: 'normal',
      timestamp: syncNotif.timestamp,
      action: syncNotif.message,
    });
  }

  return { active, historical };
}

function buildRecentActivity(history) {
  if (!Array.isArray(history) || history.length < 2) return [];
  const slice = history.slice(-12);
  const events = [];

  for (let i = slice.length - 1; i >= 1; i -= 1) {
    const curr = slice[i];
    const prev = slice[i - 1];
    const ts = curr.Timestamp || `Record #${i + 1}`;

    const battTempCurr = curr.Battery_Temperature != null ? Number(curr.Battery_Temperature) : null;
    const battTempPrev = prev.Battery_Temperature != null ? Number(prev.Battery_Temperature) : null;
    if (battTempCurr !== null && battTempPrev !== null && Math.abs(battTempCurr - battTempPrev) >= 0.5) {
      const diff = battTempCurr - battTempPrev;
      events.push({
        id: `act-temp-${i}`,
        timestamp: ts,
        parameter: 'Battery Temperature',
        text: `Battery temperature ${diff >= 0 ? 'increased' : 'decreased'} (${diff >= 0 ? '+' : ''}${diff.toFixed(1)} °C to ${battTempCurr.toFixed(1)} °C)`,
        tone: battTempCurr > 40 ? 'warning' : 'normal',
      });
    }

    const socCurr = curr.Battery_SOC != null ? Number(curr.Battery_SOC) : null;
    const socPrev = prev.Battery_SOC != null ? Number(prev.Battery_SOC) : null;
    if (socCurr !== null && socPrev !== null && Math.abs(socCurr - socPrev) >= 1.0) {
      const diff = socCurr - socPrev;
      events.push({
        id: `act-soc-${i}`,
        timestamp: ts,
        parameter: 'Battery SOC',
        text: `Battery charge ${diff >= 0 ? 'increased' : 'decreased'} (${diff >= 0 ? '+' : ''}${diff.toFixed(1)}% to ${socCurr.toFixed(1)}%)`,
        tone: socCurr < 25 ? 'warning' : 'normal',
      });
    }

    const spdCurr = curr.Vehicle_Speed != null ? Number(curr.Vehicle_Speed) : null;
    const spdPrev = prev.Vehicle_Speed != null ? Number(prev.Vehicle_Speed) : null;
    if (spdCurr !== null && spdPrev !== null && Math.abs(spdCurr - spdPrev) >= 3.0) {
      events.push({
        id: `act-speed-${i}`,
        timestamp: ts,
        parameter: 'Vehicle Speed',
        text: `Vehicle speed updated to ${spdCurr.toFixed(1)} km/h (previous ${spdPrev.toFixed(1)} km/h)`,
        tone: 'normal',
      });
    }

    const energyCurr =
      curr.Energy_Consumption_Wh_per_km != null ? Number(curr.Energy_Consumption_Wh_per_km) : null;
    const energyPrev =
      prev.Energy_Consumption_Wh_per_km != null ? Number(prev.Energy_Consumption_Wh_per_km) : null;
    if (energyCurr !== null && energyPrev !== null && Math.abs(energyCurr - energyPrev) >= 1.5) {
      events.push({
        id: `act-energy-${i}`,
        timestamp: ts,
        parameter: 'Energy Consumption',
        text: `Energy consumption updated to ${energyCurr.toFixed(1)} Wh/km`,
        tone: 'normal',
      });
    }

    if (curr.Failure_Risk && prev.Failure_Risk && curr.Failure_Risk !== prev.Failure_Risk) {
      events.push({
        id: `act-risk-${i}`,
        timestamp: ts,
        parameter: 'Failure Risk',
        text: `Risk level changed from ${prev.Failure_Risk} to ${curr.Failure_Risk}`,
        tone: curr.Failure_Risk === 'High' ? 'critical' : curr.Failure_Risk === 'Medium' ? 'warning' : 'normal',
      });
    }

    if (events.length >= 10) break;
  }

  return events.slice(0, 8);
}

export const RealTimeMonitoringView = () => {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    vehiclesList,
    vehicleData,
    notifications,
    isLoading,
    apiError,
    fetchVehicleDetails,
  } = useVehicle();

  const [selectedMetricId, setSelectedMetricId] = useState('battery_temp');
  const [rangeFilter, setRangeFilter] = useState('25'); // '10' | '25' | 'all'
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(null);
  const [lastCheckedAt, setLastCheckedAt] = useState(() => new Date().toLocaleTimeString());

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const history = Array.isArray(vehicleData?.history) ? vehicleData.history : [];

  const vehicleTitle = summary?.id || latest?.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest?.Vehicle_Type || 'Electric Vehicle';
  const latestTimestamp = latest?.Timestamp || summary?.latest_timestamp || null;

  // Honest monitoring status derived from actual API retrieval + record age
  const monitoringStatus = useMemo(() => {
    if (apiError || refreshError) {
      return {
        label: 'Error',
        tone: 'critical',
        detail: apiError || refreshError,
      };
    }
    if (isLoading || isManualRefreshing) {
      return {
        label: 'Updating',
        tone: 'warning',
        detail: 'Retrieving latest available vehicle records from the backend API.',
      };
    }
    if (!latest) {
      return {
        label: 'Offline / No Recent Data',
        tone: 'neutral',
        detail: 'No telemetry record is available for the selected vehicle.',
      };
    }

    const recordMs = parseTimestampMs(latestTimestamp);
    const hoursOld = recordMs !== null ? (Date.now() - recordMs) / 3600000 : null;
    if (hoursOld !== null && hoursOld > 24) {
      return {
        label: 'Delayed Data (Dataset Snapshot)',
        tone: 'warning',
        detail:
          'Showing the latest recorded dataset entry via API retrieval (no live vehicle stream). Click Refresh to re-check backend data.',
      };
    }

    return {
      label: 'Connected / Receiving Data',
      tone: 'normal',
      detail:
        'Latest vehicle telemetry loaded from the backend API. Click Refresh to check for new readings.',
    };
  }, [apiError, refreshError, isLoading, isManualRefreshing, latest, latestTimestamp]);

  const handleManualRefresh = async () => {
    if (isLoading || isManualRefreshing || !selectedVehicleId) return;
    setIsManualRefreshing(true);
    setRefreshError(null);
    try {
      await fetchVehicleDetails(selectedVehicleId);
      setLastCheckedAt(new Date().toLocaleTimeString());
    } catch (err) {
      setRefreshError(err?.message || 'Unable to refresh vehicle telemetry.');
    } finally {
      setIsManualRefreshing(false);
    }
  };

  // Current readings
  const socNum = latest?.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
  const sohNum = latest?.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
  const battTempNum = latest?.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
  const speedNum = latest?.Vehicle_Speed != null ? Number(latest.Vehicle_Speed) : null;
  const rangeNum = latest?.Estimated_Range != null ? Number(latest.Estimated_Range) : null;
  const energyNum =
    latest?.Energy_Consumption_Wh_per_km != null ? Number(latest.Energy_Consumption_Wh_per_km) : null;
  const motorTempNum = latest?.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;
  const motorEffNum = latest?.Motor_Efficiency != null ? Number(latest.Motor_Efficiency) : null;
  const cellImbNum =
    latest?.Battery_Cell_Imbalance != null ? Number(latest.Battery_Cell_Imbalance) : null;

  const socInfo = getSocTone(socNum);
  const sohInfo = getSohTone(sohNum);
  const battTempInfo = getBatteryTempTone(battTempNum);
  const motorTempInfo = getMotorTempTone(motorTempNum);
  const cellImbInfo = getCellImbalanceTone(cellImbNum);

  const priorityKpis = [
    {
      name: 'Battery Charge (SOC)',
      value: fmt(socNum, 1),
      unit: '%',
      status: socInfo.status,
      tone: socInfo.tone,
      explanation: 'Current charge remaining for driving.',
    },
    {
      name: 'Battery Temperature',
      value: fmt(battTempNum, 1),
      unit: '°C',
      status: battTempInfo.status,
      tone: battTempInfo.tone,
      explanation: 'Normal operating reference is <= 40 °C.',
    },
    {
      name: 'Vehicle Speed',
      value: fmt(speedNum, 1),
      unit: 'km/h',
      status: speedNum !== null ? 'Recorded' : 'Unavailable',
      tone: speedNum !== null ? 'normal' : 'neutral',
      explanation: 'Speed reported in the latest vehicle reading.',
    },
    {
      name: 'Estimated Remaining Range',
      value: fmt(rangeNum, 1),
      unit: 'km',
      status: rangeNum !== null && rangeNum < 30 ? 'Low Range' : rangeNum !== null ? 'Available' : 'Unavailable',
      tone: rangeNum !== null && rangeNum < 30 ? 'warning' : rangeNum !== null ? 'normal' : 'neutral',
      explanation: 'Estimated travel distance under current conditions.',
    },
  ];

  const secondaryKpis = [
    {
      name: 'Battery Health (SOH)',
      value: fmt(sohNum, 1),
      unit: '%',
      status: sohInfo.status,
      tone: sohInfo.tone,
      explanation: 'Long-term capacity condition vs reference.',
    },
    {
      name: 'Energy Consumption',
      value: fmt(energyNum, 1),
      unit: 'Wh/km',
      status: energyNum !== null ? 'Recorded' : 'Unavailable',
      tone: energyNum !== null ? 'normal' : 'neutral',
      explanation: 'Average electrical energy used per kilometre.',
    },
    {
      name: 'Motor Temperature',
      value: fmt(motorTempNum, 1),
      unit: '°C',
      status: motorTempInfo.status,
      tone: motorTempInfo.tone,
      explanation: 'Normal operating reference is <= 65 °C.',
    },
    {
      name: 'Motor Efficiency',
      value: fmt(motorEffNum, 1),
      unit: '%',
      status: motorEffNum !== null && motorEffNum < 85 ? 'Reduced' : motorEffNum !== null ? 'Optimal' : 'Unavailable',
      tone: motorEffNum !== null && motorEffNum < 85 ? 'warning' : motorEffNum !== null ? 'normal' : 'neutral',
      explanation: 'Traction motor electrical-to-mechanical efficiency.',
    },
  ];

  const activeTrendMetric =
    TREND_METRICS.find((m) => m.id === selectedMetricId) || TREND_METRICS[0];

  const chartData = useMemo(() => {
    if (!history.length) return [];
    const count = rangeFilter === '10' ? 10 : rangeFilter === '25' ? 25 : history.length;
    return history
      .slice(-count)
      .filter((row) => row[activeTrendMetric.field] != null)
      .map((row, idx) => ({
        idx: idx + 1,
        label: formatShortTime(row.Timestamp) || `#${idx + 1}`,
        fullTimestamp: row.Timestamp || `Record #${idx + 1}`,
        value: Number(Number(row[activeTrendMetric.field]).toFixed(activeTrendMetric.decimals)),
      }));
  }, [history, rangeFilter, activeTrendMetric]);

  const { active: activeAlerts, historical: historicalAlerts } = useMemo(
    () => buildDeduplicatedAlerts(latest, history, notifications),
    [latest, history, notifications]
  );

  const recentActivity = useMemo(() => buildRecentActivity(history), [history]);

  const statusToneStyle = STATUS_STYLES[monitoringStatus.tone] || STATUS_STYLES.neutral;

  return (
    <div className="space-y-6">
      {/* ── Section 1: Page Header & Vehicle Selection ── */}
      <section
        aria-labelledby="realtime-monitoring-heading"
        className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                id="realtime-monitoring-heading"
                className="text-2xl font-bold text-[#193326] tracking-tight"
              >
                Real-Time Monitoring
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${statusToneStyle.badge}`}
              >
                <span className={`w-2 h-2 rounded-full ${statusToneStyle.dot}`} />
                {monitoringStatus.label}
              </span>
            </div>

            <p className="text-sm text-[#68776D] mt-1">
              Monitor your vehicle&apos;s latest available performance and operating conditions.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#68776D]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#193326]">
                <Car className="w-4 h-4 text-[#16834A]" />
                {vehicleTitle}
                <span className="font-normal text-[#68776D]">• {vehicleType}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#68776D]" />
                Last telemetry timestamp: {latestTimestamp || 'Unavailable'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 shrink-0">
            <div className="w-full sm:w-[270px] rounded-xl bg-[#EDF4EE] p-3">
              <label
                htmlFor="monitoring-vehicle-selector"
                className="block text-xs font-semibold text-[#193326] mb-1.5"
              >
                Selected Vehicle
              </label>
              {vehiclesList.length > 0 ? (
                <div className="relative">
                  <select
                    id="monitoring-vehicle-selector"
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    disabled={isLoading || isManualRefreshing}
                    className="w-full min-h-[42px] appearance-none pl-3.5 pr-10 py-2 rounded-lg bg-white border-2 border-[#16834A]/50 hover:border-[#16834A] text-[#193326] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#16834A]/25 focus:border-[#16834A] disabled:opacity-60 cursor-pointer transition-colors"
                  >
                    {vehiclesList.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} — {v.type}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#193326] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              ) : (
                <div className="px-3.5 py-2 rounded-lg bg-white border border-[#D6E3D8] text-sm font-semibold text-[#193326]">
                  {vehicleTitle} — {vehicleType}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isLoading || isManualRefreshing}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#16834A] hover:bg-[#126B3C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading || isManualRefreshing ? 'animate-spin' : ''}`}
              />
              {isLoading || isManualRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </section>

      {/* ── Section 2: Compact Monitoring Status Banner ── */}
      <section
        aria-label="Monitoring connection status"
        className="rounded-2xl bg-[#DCEFE1] border border-[#C6E0CC] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3">
          {monitoringStatus.tone === 'critical' ? (
            <WifiOff className="w-5 h-5 text-[#DC4545] shrink-0 mt-0.5" />
          ) : monitoringStatus.tone === 'warning' ? (
            <Info className="w-5 h-5 text-[#B7791F] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#16834A] shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-bold text-[#193326]">
              Monitoring Status: {monitoringStatus.label}
            </p>
            <p className="text-xs text-[#193326]/80 mt-0.5">
              {monitoringStatus.detail}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#193326] shrink-0">
          <span>
            Last API check: <strong>{lastCheckedAt}</strong>
          </span>
          <span>
            History points: <strong>{history.length}</strong>
          </span>
        </div>
      </section>

      {apiError && !latest ? (
        <section className="rounded-2xl bg-[#FDECEC] border border-[#DC4545]/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DC4545] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#991B1B]">
                Unable to load vehicle telemetry
              </h2>
              <p className="text-sm text-[#991B1B]/90 mt-0.5">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="px-4 py-2 rounded-xl bg-[#DC4545] text-white text-sm font-semibold hover:bg-[#B91C1C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </section>
      ) : !latest && isLoading ? (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <RefreshCw className="w-6 h-6 text-[#16834A] animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-[#193326]">
            Loading latest available telemetry for {vehicleTitle}...
          </p>
        </section>
      ) : !latest ? (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <Info className="w-6 h-6 text-[#68776D] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#193326]">
            No recent telemetry available
          </h2>
          <p className="text-sm text-[#68776D] mt-1">
            Select another vehicle above or click Refresh to re-check backend data.
          </p>
        </section>
      ) : (
        <>
          {/* ── Section 3: Key Vehicle Metrics (Prioritized 4-card top row + 4 supporting cards) ── */}
          <section aria-labelledby="key-metrics-heading" className="space-y-4">
            <div>
              <h2 id="key-metrics-heading" className="text-lg font-bold text-[#193326]">
                Key Vehicle Metrics
              </h2>
              <p className="text-sm text-[#68776D] mt-0.5">
                Primary charge, thermal, speed, and range indicators from the latest available record.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {priorityKpis.map((item) => {
                const style = STATUS_STYLES[item.tone];
                return (
                  <div
                    key={item.name}
                    className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#68776D]">
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${style.badge}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold text-[#193326] tabular-nums">
                        {item.value ?? 'Unavailable'}
                      </span>
                      {item.value !== null && (
                        <span className="text-sm font-semibold text-[#68776D]">
                          {item.unit}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#68776D] mt-2">{item.explanation}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {secondaryKpis.map((item) => {
                const style = STATUS_STYLES[item.tone];
                return (
                  <div
                    key={item.name}
                    className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#68776D]">
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${style.badge}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold text-[#193326] tabular-nums">
                        {item.value ?? 'Unavailable'}
                      </span>
                      {item.value !== null && (
                        <span className="text-xs font-semibold text-[#68776D]">
                          {item.unit}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#68776D] mt-2">{item.explanation}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Section 4: Battery Monitoring ── */}
          <section
            aria-labelledby="battery-monitoring-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <BatteryCharging className="w-5 h-5 text-[#16834A]" />
                <div>
                  <h2
                    id="battery-monitoring-heading"
                    className="text-lg font-bold text-[#193326]"
                  >
                    Battery Monitoring
                  </h2>
                  <p className="text-sm text-[#68776D]">
                    Electrical, thermal, and capacity details from {vehicleTitle}&apos;s battery telemetry.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] px-3.5 py-2 text-xs text-[#193326]">
                <strong>SOC</strong> = current charge level &nbsp;|&nbsp; <strong>SOH</strong> = estimated battery health
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  label: 'Battery Charge (SOC)',
                  value: fmt(socNum, 1),
                  unit: '%',
                  status: socInfo,
                  note: 'Current charge available',
                },
                {
                  label: 'Battery Health (SOH)',
                  value: fmt(sohNum, 1),
                  unit: '%',
                  status: sohInfo,
                  note: 'Estimated capacity health',
                },
                {
                  label: 'Battery Temperature',
                  value: fmt(battTempNum, 1),
                  unit: '°C',
                  status: battTempInfo,
                  note: 'Normal threshold <= 40 °C',
                },
                {
                  label: 'Battery Voltage',
                  value: fmt(latest.Battery_Voltage, 1),
                  unit: 'V',
                  status: { tone: latest.Battery_Voltage != null ? 'normal' : 'neutral', status: latest.Battery_Voltage != null ? 'Measured' : 'Unavailable' },
                  note: 'Pack terminal voltage',
                },
                {
                  label: 'Battery Current',
                  value: fmt(latest.Battery_Current, 1),
                  unit: 'A',
                  status: { tone: latest.Battery_Current != null ? 'normal' : 'neutral', status: latest.Battery_Current != null ? 'Measured' : 'Unavailable' },
                  note: `Charging status: ${latest.Charging_Status || 'Unavailable'}`,
                },
                {
                  label: 'Internal Resistance',
                  value:
                    latest.Battery_Internal_Resistance != null
                      ? (Number(latest.Battery_Internal_Resistance) * 1000).toFixed(1)
                      : null,
                  unit: 'mΩ',
                  status: {
                    tone:
                      latest.Battery_Internal_Resistance != null
                        ? Number(latest.Battery_Internal_Resistance) > 0.08
                          ? 'warning'
                          : 'normal'
                        : 'neutral',
                    status:
                      latest.Battery_Internal_Resistance != null
                        ? Number(latest.Battery_Internal_Resistance) > 0.08
                          ? 'Elevated'
                          : 'Normal'
                        : 'Unavailable',
                  },
                  note:
                    latest.Battery_Internal_Resistance != null
                      ? `${Number(latest.Battery_Internal_Resistance).toFixed(4)} Ω`
                      : 'Unavailable',
                },
                {
                  label: 'Cell Voltage Spread',
                  value: cellImbNum !== null ? (cellImbNum * 1000).toFixed(1) : null,
                  unit: 'mV',
                  status: cellImbInfo,
                  note: 'Warning above 30 mV (0.030 V)',
                },
                {
                  label: 'Estimated vs Reference Capacity',
                  value:
                    latest.Battery_Current_Capacity_Wh != null
                      ? (Number(latest.Battery_Current_Capacity_Wh) / 1000).toFixed(2)
                      : null,
                  unit: 'kWh',
                  status: {
                    tone: latest.Battery_Current_Capacity_Wh != null ? 'normal' : 'neutral',
                    status: latest.Battery_Current_Capacity_Wh != null ? 'Estimated' : 'Unavailable',
                  },
                  note:
                    latest.Battery_Design_Capacity_Wh != null
                      ? `Reference: ${(Number(latest.Battery_Design_Capacity_Wh) / 1000).toFixed(2)} kWh`
                      : 'Reference unavailable',
                },
              ].map((tile) => {
                const st = STATUS_STYLES[tile.status.tone];
                return (
                  <div
                    key={tile.label}
                    className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#68776D]">
                        {tile.label}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${st.badge}`}
                      >
                        {tile.status.status}
                      </span>
                    </div>
                    <p className="text-xl font-bold text-[#193326] mt-2 tabular-nums">
                      {tile.value ?? 'Unavailable'}{' '}
                      {tile.value !== null && (
                        <span className="text-xs font-semibold text-[#68776D]">
                          {tile.unit}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#68776D] mt-1">{tile.note}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Section 5: Vehicle Performance (Motor & Driving Telemetry) ── */}
          <section
            aria-labelledby="vehicle-performance-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <Gauge className="w-5 h-5 text-[#16834A]" />
              <div>
                <h2
                  id="vehicle-performance-heading"
                  className="text-lg font-bold text-[#193326]"
                >
                  Vehicle Performance
                </h2>
                <p className="text-sm text-[#68776D]">
                  Latest recorded traction motor, motion, and energy efficiency readings.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                { label: 'Vehicle Speed', val: fmt(speedNum, 1), unit: 'km/h', tone: 'normal' },
                {
                  label: 'Motor Temperature',
                  val: fmt(motorTempNum, 1),
                  unit: '°C',
                  tone: motorTempInfo.tone,
                  statusText: motorTempInfo.status,
                },
                {
                  label: 'Motor Efficiency',
                  val: fmt(motorEffNum, 1),
                  unit: '%',
                  tone: motorEffNum !== null && motorEffNum < 85 ? 'warning' : 'normal',
                },
                { label: 'Motor RPM', val: fmt(latest.Motor_RPM, 0), unit: 'rpm', tone: 'normal' },
                { label: 'Motor Torque', val: fmt(latest.Motor_Torque_Nm, 1), unit: 'Nm', tone: 'normal' },
                { label: 'Acceleration', val: fmt(latest.Acceleration, 2), unit: 'm/s²', tone: 'normal' },
                { label: 'Energy Consumption', val: fmt(energyNum, 1), unit: 'Wh/km', tone: 'normal' },
                { label: 'Estimated Range', val: fmt(rangeNum, 1), unit: 'km', tone: 'normal' },
              ].map((item) => {
                const st = STATUS_STYLES[item.val === null ? 'neutral' : item.tone];
                return (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#68776D]">
                        {item.label}
                      </span>
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${st.dot}`} />
                    </div>
                    <p className="text-xl font-bold text-[#193326] mt-2 tabular-nums">
                      {item.val ?? 'Unavailable'}{' '}
                      {item.val !== null && (
                        <span className="text-xs font-semibold text-[#68776D]">
                          {item.unit}
                        </span>
                      )}
                    </p>
                    {item.statusText && (
                      <p className="text-xs text-[#68776D] mt-1">Status: {item.statusText}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Section 6: Live Telemetry Trends (Single-Axis Historical Chart) ── */}
          <section
            aria-labelledby="telemetry-trends-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
              <div>
                <h2
                  id="telemetry-trends-heading"
                  className="text-lg font-bold text-[#193326]"
                >
                  Live Telemetry Trends
                </h2>
                <p className="text-sm text-[#68776D] mt-0.5">
                  Recorded historical readings from the backend vehicle history API (not a continuous live sensor stream).
                </p>
              </div>

              {/* Reading Window Filter */}
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#EDF4EE] p-1 self-start">
                {[
                  { id: '10', label: 'Last 10 readings' },
                  { id: '25', label: 'Last 25 readings' },
                  { id: 'all', label: 'All available' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRangeFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      rangeFilter === opt.id
                        ? 'bg-[#16834A] text-white'
                        : 'text-[#193326] hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Metric Selector Tabs */}
            <div className="flex flex-wrap gap-2 mb-5">
              {TREND_METRICS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMetricId(m.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedMetricId === m.id
                      ? 'bg-[#DCEFE1] border-[#16834A]/40 text-[#193326]'
                      : 'bg-[#EDF4EE] border-[#D6E3D8] text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {chartData.length > 0 ? (
              <div>
                <p className="text-xs text-[#68776D] mb-3">
                  {activeTrendMetric.description} Showing <strong>{chartData.length}</strong> recorded entries.
                </p>
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
                      <XAxis
                        dataKey="label"
                        stroke={CHART_AXIS_COLOR}
                        tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }}
                        minTickGap={20}
                      />
                      <YAxis
                        stroke={CHART_AXIS_COLOR}
                        tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }}
                        tickFormatter={(v) => `${v}${activeTrendMetric.unit}`}
                        width={64}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        formatter={(value) => [
                          `${value} ${activeTrendMetric.unit}`,
                          activeTrendMetric.label,
                        ]}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullTimestamp || ''
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name={activeTrendMetric.label}
                        stroke="#16834A"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#16834A', strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: '#16834A' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-6 text-center">
                <p className="text-sm font-medium text-[#193326]">
                  Historical telemetry for {activeTrendMetric.label} is unavailable for {vehicleTitle}.
                </p>
              </div>
            )}
          </section>

          {/* ── Section 7 & 8: Vehicle Alerts + Recent Monitoring Activity ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Vehicle Alerts */}
            <section
              aria-labelledby="vehicle-alerts-heading"
              className="lg:col-span-7 rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-[#16834A]" />
                  <div>
                    <h2
                      id="vehicle-alerts-heading"
                      className="text-lg font-bold text-[#193326]"
                    >
                      Vehicle Alerts
                    </h2>
                    <p className="text-xs text-[#68776D]">
                      Threshold warnings indicate monitoring observations, not confirmed mechanical faults.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EDF4EE] text-[#193326]">
                  {activeAlerts.length} active
                </span>
              </div>

              {/* Active Alerts */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#68776D]">
                  Active Alerts
                </h3>
                {activeAlerts.length > 0 ? (
                  activeAlerts.map((alert) => {
                    const st = STATUS_STYLES[alert.severity] || STATUS_STYLES.warning;
                    return (
                      <div
                        key={alert.id}
                        className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[#193326]">{alert.title}</p>
                            <p className="text-xs text-[#68776D] mt-0.5">
                              Parameter: <strong className="text-[#193326]">{alert.parameter}</strong> • Measured:{' '}
                              <strong className="text-[#193326]">{alert.value}</strong>
                            </p>
                          </div>
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${st.badge}`}>
                            {st.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#68776D]">
                          Condition: {alert.condition} • Timestamp: {alert.timestamp}
                        </p>
                        <p className="text-xs text-[#193326] bg-white/80 rounded-lg px-3 py-2 border border-[#D6E3D8]">
                          <strong>Suggested action:</strong> {alert.action}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-xl bg-[#DCEFE1]/70 border border-[#C6E0CC] p-4 flex items-center gap-2.5 text-sm text-[#193326]">
                    <CheckCircle2 className="w-4 h-4 text-[#16834A] shrink-0" />
                    <span>No active threshold warnings or fault flags for {vehicleTitle}.</span>
                  </div>
                )}
              </div>

              {/* Historical / Resolved & System Observations */}
              {historicalAlerts.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#68776D]">
                    Resolved &amp; System Observations
                  </h3>
                  {historicalAlerts.map((obs) => (
                    <div
                      key={obs.id}
                      className="rounded-xl bg-[#F8FBF8] border border-[#D6E3D8] p-3.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#193326]">{obs.title}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#DCEFE1] text-[#16834A] font-semibold">
                          Normal
                        </span>
                      </div>
                      <p className="text-[#68776D]">
                        {obs.parameter}: {obs.value} • {obs.timestamp}
                      </p>
                      <p className="text-[#193326]/80">{obs.action}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Monitoring Activity */}
            <section
              aria-labelledby="recent-activity-heading"
              className="lg:col-span-5 rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#16834A]" />
                <div>
                  <h2
                    id="recent-activity-heading"
                    className="text-lg font-bold text-[#193326]"
                  >
                    Recent Monitoring Activity
                  </h2>
                  <p className="text-xs text-[#68776D]">
                    Notable changes derived from consecutive timestamped records.
                  </p>
                </div>
              </div>

              {recentActivity.length > 0 ? (
                <ul className="space-y-2.5">
                  {recentActivity.map((act) => {
                    const st = STATUS_STYLES[act.tone] || STATUS_STYLES.normal;
                    return (
                      <li
                        key={act.id}
                        className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5 flex items-start gap-3"
                      >
                        <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${st.dot}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#193326] leading-snug">
                            {act.text}
                          </p>
                          <p className="text-[11px] text-[#68776D] mt-1">
                            {act.parameter} • {act.timestamp}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-6 text-center">
                  <p className="text-sm font-medium text-[#193326]">
                    No recent activity changes available
                  </p>
                  <p className="text-xs text-[#68776D] mt-1">
                    At least two timestamped history records are required to compute parameter changes.
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export default RealTimeMonitoringView;
