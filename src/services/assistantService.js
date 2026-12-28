/**
 * EV Guardian - Rule-Based Vehicle-Aware Assistant Service
 *
 * Modular conversational engine designed so a backend/LLM provider can later
 * replace `generateAssistantResponse` behind the same interface without
 * modifying any React chat UI components.
 *
 * IMPORTANT: No external LLM calls or API keys are used here. Every vehicle
 * figure cited comes strictly from the active VehicleContext payload.
 */

export const ASSISTANT_SUGGESTED_QUESTIONS = [
  'Check my battery health',
  "Explain my vehicle's failure risk",
  'How can I improve my driving range?',
  'Are my battery temperatures normal?',
  'What maintenance does my EV need?',
];

export const ASSISTANT_CATEGORIES = [
  {
    id: 'battery',
    label: 'Battery',
    questions: [
      'What is my battery health (SOH) and charge (SOC)?',
      'What is the difference between SOH and SOC?',
      'Is my battery temperature normal?',
      'How can I improve my battery life?',
    ],
  },
  {
    id: 'performance',
    label: 'Performance',
    questions: [
      'How much driving range is remaining?',
      'Why is my energy consumption changing?',
      'Is my motor temperature and efficiency normal?',
      'What is my overall vehicle health score?',
    ],
  },
  {
    id: 'prediction',
    label: 'Fault Prediction',
    questions: [
      'Is my vehicle at risk of failure?',
      'Why has my vehicle been assigned this failure risk?',
      'What does my predicted fault status mean?',
    ],
  },
  {
    id: 'maintenance',
    label: 'Maintenance & EV Tips',
    questions: [
      'What maintenance should I check right now?',
      'What should I check before a long trip?',
      'How does regenerative braking work?',
      'What is battery thermal management?',
    ],
  },
];

function fmt(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Number(value).toFixed(decimals);
}

function classifyBatteryTemp(tempC) {
  if (tempC === null) return { status: 'Unavailable', note: '' };
  if (tempC > 50) {
    return {
      status: 'High / Overheating (> 50 °C)',
      note: 'This exceeds the 50 °C high-temperature threshold.',
    };
  }
  if (tempC > 40) {
    return {
      status: 'Above Normal (40–50 °C)',
      note: 'This is above the 40 °C normal operating reference.',
    };
  }
  return {
    status: 'Normal (≤ 40 °C)',
    note: 'This is within the normal operating range.',
  };
}

function classifyMotorTemp(tempC) {
  if (tempC === null) return { status: 'Unavailable' };
  if (tempC > 80) return { status: 'High (> 80 °C)' };
  if (tempC > 65) return { status: 'Elevated (65–80 °C)' };
  return { status: 'Normal (≤ 65 °C)' };
}

function classifySoh(soh) {
  if (soh === null) return 'Unavailable';
  if (soh >= 85) return 'Healthy (≥ 85%)';
  if (soh >= 75) return 'Fair (75–85%)';
  return 'Needs Attention (< 75%)';
}

function classifyHealthScore(score) {
  if (score === null) return 'Unavailable';
  if (score >= 85) return 'Healthy';
  if (score >= 70) return 'Needs Attention';
  return 'Critical';
}

function computeHistoricalDelta(history, field) {
  if (!Array.isArray(history) || history.length < 2) return null;
  const firstVal = history[0]?.[field];
  const lastVal = history[history.length - 1]?.[field];
  if (firstVal == null || lastVal == null) return null;
  const diff = Number(lastVal) - Number(firstVal);
  if (Number.isNaN(diff)) return null;
  return {
    first: Number(firstVal),
    last: Number(lastVal),
    diff,
    count: history.length,
  };
}

function getVehicleIdentity(selectedVehicleId, vehicleData) {
  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const id = summary?.id || latest?.Vehicle_ID || selectedVehicleId || 'your vehicle';
  const type = summary?.type || latest?.Vehicle_Type || 'Electric Vehicle';
  return { id, type, latest, summary };
}

function buildSafetyWarningIfNeeded(queryLower, latest) {
  const hasEmergencyKeyword =
    /\b(smoke|fire|burning|smell|odor|odour|sparks|overheating|melting)\b/i.test(queryLower);
  const battTemp =
    latest?.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
  const motorTemp =
    latest?.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;

  if (
    hasEmergencyKeyword ||
    (battTemp !== null && battTemp > 50) ||
    (motorTemp !== null && motorTemp > 85)
  ) {
    return (
      '\n\nSafety notice: If you notice battery overheating, smoke, unusual odors, or warning alerts while driving, stop using the vehicle as soon as it is safe to do so, move to a safe area, and contact qualified EV service support or emergency services as appropriate.'
    );
  }
  return '';
}

function buildMissingVehicleNotice(id, apiError) {
  if (apiError) {
    return `Telemetry data for vehicle ${id} is currently unavailable (${apiError}). Once the backend connection recovers, I can answer using live measurements. Meanwhile, feel free to ask general EV questions such as how regenerative braking works or what SOH means.`;
  }
  return `No telemetry records are currently loaded for vehicle ${id}. Please check that the vehicle exists in the dataset or select another vehicle from the dropdown. You can still ask general EV questions in the meantime.`;
}

function handleGeneralKnowledge(q) {
  if (/\b(difference|compare|vs)\b/.test(q) && /\bsoh\b/.test(q) && /\bsoc\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — SOH vs SOC',
      reply:
        'Battery State of Charge (SOC) and State of Health (SOH) measure two different things:\n\n' +
        '• Battery Charge (SOC) tells you how much energy is currently stored in the battery right now (0% to 100%), similar to a fuel gauge.\n' +
        '• Battery Health (SOH) estimates the battery’s long-term condition and remaining usable capacity compared with its reference rated capacity.\n\n' +
        'A battery can have 100% SOC (fully charged today) even if its SOH has gradually declined over years of use.',
    };
  }

  if (/\bwhat\s+(is|does)\b/.test(q) && /\bsoh\b|\bstate of health\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — Battery SOH',
      reply:
        'Battery State of Health (SOH) is an estimated percentage comparing a battery’s current maximum energy capacity against its original reference capacity. Higher SOH means the battery can hold closer to its original full energy per charge.',
    };
  }

  if (/\bwhat\s+(is|does)\b/.test(q) && /\bsoc\b|\bstate of charge\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — Battery SOC',
      reply:
        'Battery State of Charge (SOC) shows the current charge level remaining in the battery pack as a percentage of its currently available capacity.',
    };
  }

  if (/\bregenerative\s+braking\b|\bregen\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — Regenerative Braking',
      reply:
        'Regenerative braking slows the electric vehicle by running the traction motor in reverse as a generator. Instead of wasting all kinetic energy as heat in friction brakes, it converts part of that motion back into electrical energy and sends it into the battery, helping extend driving range and reduce brake pad wear.',
    };
  }

  if (/\bthermal\s+management\b/.test(q) && !/\bmy\b|\bis\s+my\b|\bvehicle\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — Thermal Management',
      reply:
        'Battery thermal management keeps the battery pack within an efficient and safe operating temperature range. Extreme heat accelerates battery wear, while very cold temperatures temporarily reduce available power and driving range.',
    };
  }

  if (/\bwhat\s+is\s+battery\s+degradation\b|\bdefine\s+battery\s+degradation\b/.test(q)) {
    return {
      topic: 'General EV Knowledge — Battery Degradation',
      reply:
        'Battery degradation is the gradual reduction in a battery’s ability to store energy (measured as lower SOH) and deliver power over time and charge cycles. Driving style, temperature exposure, and charging habits influence how fast capacity declines.',
    };
  }

  return null;
}

/**
 * Generates a structured, rule-based response strictly grounded in VehicleContext data.
 */
export async function generateAssistantResponse({
  message,
  selectedVehicleId,
  vehicleData,
  recommendationsList = [],
  notifications = [],
  apiError = null,
}) {
  const raw = String(message || '').trim();
  const q = raw.toLowerCase();

  if (!raw) {
    return {
      reply: 'Please enter a question about your electric vehicle or general EV operation.',
      vehicleIdUsed: selectedVehicleId || null,
      category: 'prompt',
    };
  }

  const { id, type, latest } = getVehicleIdentity(selectedVehicleId, vehicleData);
  const ml = vehicleData?.ml_predictions || null;
  const history = Array.isArray(vehicleData?.history) ? vehicleData.history : [];
  const safetyNote = buildSafetyWarningIfNeeded(q, latest);

  // 1. Greetings / Help
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|help|what can you do)\b/.test(q)) {
    return {
      reply:
        `Hello! I am EV Guardian Assistant. Currently selected vehicle: ${id} (${type}).\n\n` +
        'I can answer questions using your active vehicle’s latest readings, historical logs, and ML risk predictions — including:\n' +
        '• Battery Health (SOH), Charge (SOC), Temperature, and Capacity\n' +
        '• Vehicle Health Score, Estimated Range, Speed, and Energy Consumption\n' +
        '• AI Failure Risk predictions and recorded fault flags\n' +
        '• Preventive actions, pre-trip checks, and general EV knowledge\n\n' +
        'Note: I use EV Guardian telemetry rules rather than a live external AI model, and my answers do not replace a certified mechanic inspection.',
      vehicleIdUsed: id,
      category: 'greeting',
    };
  }

  // 2. Pure general EV definition / educational queries (check first when user doesn't ask specifically about "my")
  const wantsVehicleSpecific =
    /\b(my|this|current|selected|check|explain my|for ev_|status|right now|latest)\b/.test(q);
  const generalMatch = handleGeneralKnowledge(q);
  if (generalMatch && !wantsVehicleSpecific) {
    return {
      reply: generalMatch.reply + safetyNote,
      vehicleIdUsed: null,
      category: generalMatch.topic,
    };
  }

  // 3. If user asks SOH vs SOC + wants vehicle context
  if (/\bsoh\b/.test(q) && /\bsoc\b/.test(q)) {
    if (!latest) {
      return {
        reply: (generalMatch?.reply || '') + '\n\n' + buildMissingVehicleNotice(id, apiError),
        vehicleIdUsed: id,
        category: 'battery',
      };
    }
    const sohStr = fmt(latest.Battery_SOH, 1);
    const socStr = fmt(latest.Battery_SOC, 1);
    return {
      reply:
        `For ${id} (${type}):\n` +
        `• Battery Charge (SOC — current charge level): ${socStr !== null ? `${socStr}%` : 'Unavailable'}\n` +
        `• Battery Health (SOH — estimated condition vs reference capacity): ${sohStr !== null ? `${sohStr}%` : 'Unavailable'}\n\n` +
        'SOC tells you how much charge you have left for driving right now, while SOH estimates long-term battery capacity health relative to when the pack was new.',
      vehicleIdUsed: id,
      category: 'battery',
    };
  }

  // Check missing vehicle data before answering telemetry-dependent questions
  const isTelemetryIntent =
    /\b(batter(y|ies)|soh|soc|charg(e|ing)|temps?|temperatures?|range|energy|consumption|efficien\w*|motor|speed|health|risks?|fail\w*|faults?|predict\w*|anomal\w*|maint\w*|inspect\w*|trips?|alerts?|warn\w*|status|summary|overview|resis\w*|imbalance|voltages?|currents?|capacity|degrad\w*|life|odometer|distance)\b/.test(
      q
    );

  if (!latest && isTelemetryIntent) {
    return {
      reply: buildMissingVehicleNotice(id, apiError) + safetyNote,
      vehicleIdUsed: id,
      category: 'unavailable',
    };
  }

  // 4. Battery Temperature / Thermal questions
  if (
    /\b(temps?|temperatures?|hot|heat|overheat\w*|warm|cool\w*|thermal|smoke|burning|odors?|odours?)\b/.test(q) &&
    !/\bmotor\b/.test(q)
  ) {
    const battTemp =
      latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    const ambientTemp =
      latest.Ambient_Temperature != null ? Number(latest.Ambient_Temperature) : null;
    const motorTemp =
      latest.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;
    const tempInfo = classifyBatteryTemp(battTemp);
    const trend = computeHistoricalDelta(history, 'Battery_Temperature');

    if (battTemp === null) {
      return {
        reply: `Battery temperature is currently unavailable in the latest record for ${id}.` + safetyNote,
        vehicleIdUsed: id,
        category: 'temperature',
      };
    }

    let text = `Vehicle ${id} (${type}) currently reports a battery temperature of ${battTemp.toFixed(1)} °C, which is classified as ${tempInfo.status}. ${tempInfo.note}`;
    if (ambientTemp !== null) {
      text += ` Ambient temperature in this reading is ${ambientTemp.toFixed(1)} °C.`;
    }
    if (motorTemp !== null) {
      text += ` Motor temperature is ${motorTemp.toFixed(1)} °C (${classifyMotorTemp(motorTemp).status}).`;
    }
    if (trend) {
      const sign = trend.diff >= 0 ? '+' : '';
      text += `\n\nHistorical trend (${trend.count} recent records): battery temperature moved from ${trend.first.toFixed(1)} °C to ${trend.last.toFixed(1)} °C (${sign}${trend.diff.toFixed(1)} °C).`;
    }
    if (battTemp > 40) {
      text +=
        '\n\nSuggested step: Monitor cooling conditions, avoid demanding fast charging while hot, and arrange an inspection if high temperatures persist.';
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'temperature',
    };
  }

  // 5. Motor Temperature / Efficiency / Motor status
  if (/\bmotor\b/.test(q)) {
    const motorTemp =
      latest.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;
    const motorEff = fmt(latest.Motor_Efficiency, 1);
    const motorRpm = fmt(latest.Motor_RPM, 0);
    const motorTorque = fmt(latest.Motor_Torque_Nm, 1);

    let text = `Latest motor telemetry for ${id} (${type}):\n`;
    text += `• Motor Temperature: ${motorTemp !== null ? `${motorTemp.toFixed(1)} °C (${classifyMotorTemp(motorTemp).status})` : 'Unavailable'}\n`;
    text += `• Motor Efficiency: ${motorEff !== null ? `${motorEff}%` : 'Unavailable'}\n`;
    text += `• Motor Speed / Torque: ${motorRpm !== null ? `${motorRpm} RPM` : 'Unavailable'} / ${motorTorque !== null ? `${motorTorque} Nm` : 'Unavailable'}`;

    if (motorTemp !== null && motorTemp > 65) {
      text +=
        '\n\nNote: Motor temperature is elevated above 65 °C. Ease sustained heavy acceleration and inspect cooling if readings stay high.';
    }
    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'performance',
    };
  }

  // 6. Failure Risk & AI Fault Prediction
  if (/\b(fail\w*|risks?|faults?|predict\w*|anomal\w*|classified|ml)\b/.test(q)) {
    const risk = ml?.failure_risk || latest.Failure_Risk || null;
    const predictedFault = latest.Predicted_Failure || null;
    const probs = ml?.failure_probabilities || null;
    const preventive = ml?.preventive_measure || latest.Preventive_Measure || null;
    const isAnomaly = ml?.is_anomaly;

    if (!risk && !predictedFault) {
      return {
        reply: `Prediction outputs are currently unavailable for ${id}. Please check the AI Fault Prediction page or verify the backend prediction service.`,
        vehicleIdUsed: id,
        category: 'prediction',
      };
    }

    let text = `For ${id} (${type}), the latest ML prediction classifies failure risk as ${risk || 'Unavailable'}. This is an estimate generated from telemetry patterns, not confirmation that a breakdown has occurred.\n`;

    if (probs) {
      text += `\n• Classifier risk breakdown: Low ${Number(probs.Low || 0).toFixed(1)}%, Medium ${Number(probs.Medium || 0).toFixed(1)}%, High ${Number(probs.High || 0).toFixed(1)}%`;
    }
    if (predictedFault) {
      text += `\n• Latest dataset fault label: ${predictedFault}`;
    }
    if (isAnomaly !== undefined && isAnomaly !== null) {
      text += `\n• Anomaly check (Isolation Forest): ${
        isAnomaly
          ? `Unusual pattern flagged (score ${fmt(ml?.anomaly_score, 3)})`
          : `Within normal pattern baseline (score ${fmt(ml?.anomaly_score, 3)})`
      }`;
    }

    // Add factual telemetry context explaining elevated risk when applicable
    const contributors = [];
    if (latest.Battery_Temperature != null && Number(latest.Battery_Temperature) > 40) {
      contributors.push(`elevated battery temperature (${Number(latest.Battery_Temperature).toFixed(1)} °C)`);
    }
    if (latest.Battery_SOH != null && Number(latest.Battery_SOH) < 80) {
      contributors.push(`reduced Battery Health SOH (${Number(latest.Battery_SOH).toFixed(1)}%)`);
    }
    if (latest.Battery_Cell_Imbalance != null && Number(latest.Battery_Cell_Imbalance) >= 0.05) {
      contributors.push(`cell voltage imbalance (${Number(latest.Battery_Cell_Imbalance).toFixed(3)} V)`);
    }
    if (latest.Battery_SOC != null && Number(latest.Battery_SOC) < 25) {
      contributors.push(`low Battery Charge SOC (${Number(latest.Battery_SOC).toFixed(1)}%)`);
    }

    if (contributors.length > 0) {
      text += `\n\nKey current readings worth noting: ${contributors.join(', ')}.`;
    }

    if (preventive) {
      text += `\n\nRecommended action: ${preventive}.`;
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'prediction',
    };
  }

  // 7. Battery Health / Degradation / Capacity / Life
  if (/\b(battery\s*health|soh|degrad\w*|capacity|cycles?|imbalance|resistance|battery\s*life)\b/.test(q)) {
    const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
    const soc = fmt(latest.Battery_SOC, 1);
    const battTemp = fmt(latest.Battery_Temperature, 1);
    const designWh = latest.Battery_Design_Capacity_Wh != null ? Number(latest.Battery_Design_Capacity_Wh) : null;
    const currentWh = latest.Battery_Current_Capacity_Wh != null ? Number(latest.Battery_Current_Capacity_Wh) : null;
    const cycles = fmt(latest.Charge_Cycles, 0);
    const resistance = fmt(latest.Battery_Internal_Resistance, 4);
    const imbalance = fmt(latest.Battery_Cell_Imbalance, 3);
    const sohTrend = computeHistoricalDelta(history, 'Battery_SOH');

    let text = `Battery condition summary for ${id} (${type}):\n`;
    text += `• Battery Health (SOH — estimated): ${soh !== null ? `${soh.toFixed(1)}% (${classifySoh(soh)})` : 'Unavailable'}\n`;
    text += `• Current Battery Charge (SOC — measured): ${soc !== null ? `${soc}%` : 'Unavailable'}\n`;
    text += `• Battery Temperature: ${battTemp !== null ? `${battTemp} °C (${classifyBatteryTemp(Number(battTemp)).status})` : 'Unavailable'}\n`;

    if (designWh !== null && currentWh !== null) {
      text += `• Estimated / Reference Capacity: ${(currentWh / 1000).toFixed(2)} kWh current vs ${(designWh / 1000).toFixed(2)} kWh reference\n`;
    }
    if (cycles !== null) {
      text += `• Charge Cycles Recorded: ${cycles}\n`;
    }
    if (imbalance !== null || resistance !== null) {
      text += `• Cell Imbalance / Internal Resistance: ${imbalance ?? 'N/A'} V / ${resistance ?? 'N/A'} Ω\n`;
    }

    if (sohTrend) {
      const sign = sohTrend.diff >= 0 ? '+' : '';
      text += `\nHistorical trend (${sohTrend.count} records): SOH changed from ${sohTrend.first.toFixed(1)}% to ${sohTrend.last.toFixed(1)}% (${sign}${sohTrend.diff.toFixed(2)}%).`;
    }

    if (/\b(why|decreas|lower|drop|improve|extend|life)\b/.test(q)) {
      text +=
        '\n\nWhat affects battery health: Over time, repeated charge cycles, sustained high temperatures, deep discharges, and cell imbalance gradually reduce usable battery capacity. Keeping battery temperatures within normal bounds, avoiding frequent full depletion, and following smooth driving habits help preserve battery longevity.';
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'battery',
    };
  }

  // 8. Battery Charge (SOC) / Charging status / Voltage / Current
  if (/\b(soc|charge|charging|voltage|current|plug)\b/.test(q)) {
    const soc = fmt(latest.Battery_SOC, 1);
    const range = fmt(latest.Estimated_Range, 1);
    const volt = fmt(latest.Battery_Voltage, 1);
    const curr = fmt(latest.Battery_Current, 1);
    const status = latest.Charging_Status || 'Unavailable';
    const typeCharge = latest.Charging_Type || null;

    let text = `Charging & Battery Charge status for ${id} (${type}):\n`;
    text += `• Battery Charge (SOC): ${soc !== null ? `${soc}%` : 'Unavailable'}\n`;
    text += `• Estimated Driving Range: ${range !== null ? `${range} km` : 'Unavailable'}\n`;
    text += `• Charging Status: ${status}${typeCharge ? ` (${typeCharge})` : ''}\n`;
    text += `• Pack Voltage / Current: ${volt !== null ? `${volt} V` : 'Unavailable'} / ${curr !== null ? `${curr} A` : 'Unavailable'}`;

    if (latest.Battery_SOC != null && Number(latest.Battery_SOC) < 25) {
      text += '\n\nBattery charge is below 25%. Consider charging soon before longer travel.';
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'battery',
    };
  }

  // 9. Driving Range & Energy Consumption / Efficiency / Improve Range
  if (/\b(range|consum|efficien|km|energy|miles|far|improve\s+ev|improve.*range|driving)\b/.test(q)) {
    const range = fmt(latest.Estimated_Range, 1);
    const soc = fmt(latest.Battery_SOC, 1);
    const whPerKm = fmt(latest.Energy_Consumption_Wh_per_km, 1);
    const speed = fmt(latest.Vehicle_Speed, 1);
    const drivingStyle = latest.Driving_Style || 'Unavailable';
    const drivingScore = fmt(latest.Driving_Score, 1);
    const harshAccel = latest.Harsh_Acceleration_Count;
    const hardBrake = latest.Hard_Braking_Count;

    let text = `Range & energy performance for ${id} (${type}):\n`;
    text += `• Estimated Driving Range: ${range !== null ? `${range} km` : 'Unavailable'} (at ${soc !== null ? `${soc}%` : 'current'} charge)\n`;
    text += `• Energy Consumption: ${whPerKm !== null ? `${whPerKm} Wh/km` : 'Unavailable'}\n`;
    text += `• Speed / Driving Style: ${speed !== null ? `${speed} km/h` : 'Unavailable'} / ${drivingStyle}${drivingScore ? ` (Driving Score ${drivingScore}/100)` : ''}\n`;
    if (harshAccel != null || hardBrake != null) {
      text += `• Recorded Events: ${harshAccel ?? 0} harsh accelerations, ${hardBrake ?? 0} hard braking events\n`;
    }

    text +=
      '\nHow to improve range and efficiency: Smooth acceleration, anticipating stops so regenerative braking can recover energy, moderating highway speeds, and keeping battery temperature in its normal range all help lower Wh/km energy consumption.';

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'performance',
    };
  }

  // 10. Maintenance, Pre-Trip Checks & Inspection
  if (/\b(maint\w*|service|inspect\w*|checks?|trips?|long\s*trip|before|should\s+i\s+do|recommend\w*)\b/.test(q)) {
    const healthScore = latest.Vehicle_Health_Score != null ? Number(latest.Vehicle_Health_Score) : null;
    const risk = ml?.failure_risk || latest.Failure_Risk || 'Unavailable';
    const preventive = ml?.preventive_measure || latest.Preventive_Measure || null;
    const soc = fmt(latest.Battery_SOC, 1);
    const range = fmt(latest.Estimated_Range, 1);
    const soh = fmt(latest.Battery_SOH, 1);
    const battTemp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;

    let text = `Current condition & check guidance for ${id} (${type}):\n`;
    text += `• Overall Vehicle Health Score: ${healthScore !== null ? `${healthScore.toFixed(1)}/100 (${classifyHealthScore(healthScore)})` : 'Unavailable'}\n`;
    text += `• Predicted Failure Risk: ${risk}\n`;
    text += `• Battery Charge (SOC) / Estimated Range: ${soc ?? 'N/A'}% / ${range ?? 'N/A'} km\n`;
    text += `• Battery Health (SOH) / Temperature: ${soh ?? 'N/A'}% / ${battTemp !== null ? `${battTemp.toFixed(1)} °C (${classifyBatteryTemp(battTemp).status})` : 'Unavailable'}\n`;

    if (preventive) {
      text += `\nPrimary EV Guardian preventive action: ${preventive}.`;
    }

    if (Array.isArray(recommendationsList) && recommendationsList.length > 0) {
      const topTitles = recommendationsList
        .slice(0, 3)
        .map((r) => `• ${r.title}${r.description ? ` — ${r.description}` : ''}`)
        .join('\n');
      text += `\n\nActive vehicle observations:\n${topTitles}`;
    }

    if (/\btrip\b/.test(q)) {
      text +=
        '\n\nBefore a long trip: Verify your current SOC and estimated range cover your route with comfortable margin, ensure battery and motor temperatures are normal, and resolve any High failure risk or active fault alerts before departing.';
    } else {
      text +=
        '\n\nNote: EV Guardian does not track manufacturer-specific OEM service intervals; arrange a qualified workshop inspection whenever High failure risk, active fault flags, or persistent high temperatures appear.';
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'maintenance',
    };
  }

  // 11. Overall Health / Alerts / Status / Summary
  if (/\b(health|overall|status|summary|alerts?|notifications?|condition|how\s+is|check\s+my\s+vehicle)\b/.test(q)) {
    const healthScore = latest.Vehicle_Health_Score != null ? Number(latest.Vehicle_Health_Score) : null;
    const soh = fmt(latest.Battery_SOH, 1);
    const soc = fmt(latest.Battery_SOC, 1);
    const range = fmt(latest.Estimated_Range, 1);
    const battTemp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    const risk = ml?.failure_risk || latest.Failure_Risk || 'Unavailable';
    const fault = latest.Predicted_Failure || 'Unavailable';
    const activeAlerts = (notifications || []).filter(
      (n) => n.severity === 'critical' || n.severity === 'warning'
    );

    let text = `Vehicle Health Summary for ${id} (${type}) [Last record: ${latest.Timestamp || 'Unavailable'}]:\n`;
    text += `• Overall Vehicle Health: ${healthScore !== null ? `${healthScore.toFixed(1)} / 100 (${classifyHealthScore(healthScore)})` : 'Unavailable'}\n`;
    text += `• Battery Health (SOH) / Charge (SOC): ${soh ?? 'N/A'}% / ${soc ?? 'N/A'}%\n`;
    text += `• Estimated Driving Range: ${range ?? 'N/A'} km\n`;
    text += `• Battery Temperature: ${battTemp !== null ? `${battTemp.toFixed(1)} °C (${classifyBatteryTemp(battTemp).status})` : 'Unavailable'}\n`;
    text += `• AI Predicted Failure Risk: ${risk} (Latest fault label: ${fault})`;

    if (activeAlerts.length > 0) {
      text += `\n\nActive alerts (${activeAlerts.length}): ${activeAlerts
        .slice(0, 2)
        .map((a) => a.title || a.message)
        .join('; ')}.`;
    }

    return {
      reply: text + safetyNote,
      vehicleIdUsed: id,
      category: 'overview',
    };
  }

  // 12. Fallback to general knowledge if matched earlier alongside "my"
  if (generalMatch) {
    return {
      reply: generalMatch.reply + safetyNote,
      vehicleIdUsed: null,
      category: generalMatch.topic,
    };
  }

  // 13. Unsupported / out-of-scope questions fallback
  return {
    reply:
      `I could not match that request to a supported EV Guardian topic or available telemetry field for ${id} (${type}).\n\n` +
      'I can help you check:\n' +
      '• Battery SOH, SOC, temperature, capacity, cell imbalance, and charge cycles\n' +
      '• Driving range, energy consumption, speed, and motor temperature/efficiency\n' +
      '• AI failure risk predictions, recorded faults, and preventive recommendations\n' +
      '• General EV concepts like regenerative braking, degradation, and thermal management\n\n' +
      'Try selecting one of the suggested questions or rephrasing your question around those topics.' +
      safetyNote,
    vehicleIdUsed: id,
    category: 'unsupported',
  };
}
