import React, { useMemo, useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { EV_THEME, CHART_GRID_COLOR, CHART_AXIS_COLOR, CHART_TOOLTIP_STYLE } from '../theme/tokens';
import {
  Car,
  Clock,
  Wifi,
  WifiOff,
  BatteryCharging,
  Thermometer,
  Gauge,
  TrendingUp,
  Zap,
  Navigation,
  Cpu,
  MapPin,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  RefreshCw,
  Activity
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

function formatNum(val, decimals = 1) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return null;
  return Number(val).toFixed(decimals);
}

function formatDateLabel(ts) {
  if (!ts) return '';
  const d = new Date(ts.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return ts.slice(5, 16);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getHealthInfo(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return {
      label: 'Unavailable',
      stroke: EV_THEME.textSecondary,
      badge: 'bg-white text-[#68776D]'
    };
  }
  const n = Number(score);
  if (n < 60) {
    return {
      label: 'Critical',
      stroke: EV_THEME.critical,
      badge: 'bg-[#FEE2E2] text-[#991B1B]'
    };
  }
  if (n < 85) {
    return {
      label: 'Needs Attention',
      stroke: EV_THEME.warning,
      badge: 'bg-[#FEF3C7] text-[#8A5800]'
    };
  }
  return {
    label: 'Healthy',
    stroke: EV_THEME.primaryGreen,
    badge: 'bg-white text-[#193326]'
  };
}

function getRiskBadge(risk) {
  const norm = (risk || 'Low').toLowerCase();
  if (norm === 'high') {
    return { label: 'High Risk', badge: 'bg-[#FEE2E2] text-[#991B1B]', icon: AlertOctagon, color: 'text-[#DC4545]' };
  }
  if (norm === 'medium') {
    return { label: 'Medium Risk', badge: 'bg-[#FEF3C7] text-[#8A5800]', icon: AlertTriangle, color: 'text-[#E9A11B]' };
  }
  return { label: 'Low Risk', badge: 'bg-[#E4F0E6] text-[#193326]', icon: CheckCircle2, color: 'text-[#16834A]' };
}

const STATUS_BADGE = {
  normal: 'bg-white text-[#193326]',
  warning: 'bg-[#FEF3C7] text-[#8A5800]',
  critical: 'bg-[#FEE2E2] text-[#991B1B]',
  neutral: 'bg-white text-[#68776D]'
};

const STATUS_DOT = {
  normal: 'bg-[#16834A]',
  warning: 'bg-[#E9A11B]',
  critical: 'bg-[#DC4545]',
  neutral: 'bg-[#68776D]'
};

const TREND_TABS = [
  { id: 'health', label: 'Vehicle Health', unit: '%', desc: 'Overall vehicle health score across recorded sessions.' },
  { id: 'battery', label: 'Battery Health', unit: '%', desc: 'Battery capacity health percentage over time.' },
  { id: 'temperature', label: 'Temperatures', unit: '°C', desc: 'Battery and motor operating temperatures over time.' },
  { id: 'energy', label: 'Energy Used', unit: ' Wh/km', desc: 'Energy used per kilometre across recorded sessions.' }
];

export const VehicleHealthView = () => {
  const {
    selectedVehicleId,
    vehicleData,
    isLoading,
    apiError,
    searchError,
    fetchVehicleDetails
  } = useVehicle();

  const [historyFilter, setHistoryFilter] = useState('All'); // '10' | '25' | 'All'
  const [activeTrendTab, setActiveTrendTab] = useState('health');

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const ml = vehicleData?.ml_predictions || null;
  const history = vehicleData?.history || [];

  const filteredHistory = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    if (historyFilter === '10') return history.slice(-10);
    if (historyFilter === '25') return history.slice(-25);
    return history;
  }, [history, historyFilter]);

  const trendData = useMemo(() => {
    return filteredHistory.map((r, idx) => ({
      dateLabel: formatDateLabel(r.Timestamp) || `#${idx + 1}`,
      fullTimestamp: r.Timestamp || `Record ${idx + 1}`,
      healthScore: r.Vehicle_Health_Score != null ? Number(Number(r.Vehicle_Health_Score).toFixed(1)) : null,
      batterySoh: r.Battery_SOH != null ? Number(Number(r.Battery_SOH).toFixed(1)) : null,
      batteryTemp: r.Battery_Temperature != null ? Number(Number(r.Battery_Temperature).toFixed(1)) : null,
      motorTemp: r.Motor_Temperature != null ? Number(Number(r.Motor_Temperature).toFixed(1)) : null,
      energyRate: r.Energy_Consumption_Wh_per_km != null ? Number(Number(r.Energy_Consumption_Wh_per_km).toFixed(1)) : null
    }));
  }, [filteredHistory]);

  // Build individual health parameter cards strictly from real available data
  const parameters = useMemo(() => {
    if (!latest) return [];
    const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
    const batTemp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    const motorEff = latest.Motor_Efficiency != null ? Number(latest.Motor_Efficiency) : null;
    const motorTemp = latest.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;
    const speed = latest.Vehicle_Speed != null ? Number(latest.Vehicle_Speed) : null;
    const accel = latest.Acceleration != null ? Number(latest.Acceleration) : null;
    const energyRate = latest.Energy_Consumption_Wh_per_km != null ? Number(latest.Energy_Consumption_Wh_per_km) : null;
    const range = latest.Estimated_Range != null ? Number(latest.Estimated_Range) : null;

    return [
      {
        id: 'battery-condition',
        name: 'Battery Condition',
        value: soh !== null ? `${soh.toFixed(1)}` : 'Unavailable',
        unit: soh !== null ? '%' : '',
        status: soh === null ? 'neutral' : soh >= 85 ? 'normal' : soh >= 75 ? 'warning' : 'critical',
        statusText: soh === null ? 'Unavailable' : soh >= 85 ? 'Healthy' : soh >= 75 ? 'Fair' : 'Low',
        explanation:
          soh === null
            ? 'Battery health reading is not available.'
            : soh >= 85
            ? 'Battery retains strong usable capacity.'
            : soh >= 75
            ? 'Moderate wear compared to original capacity.'
            : 'Noticeable capacity loss; battery check advised.',
        icon: BatteryCharging
      },
      {
        id: 'battery-temp',
        name: 'Battery Temperature',
        value: batTemp !== null ? `${batTemp.toFixed(1)}` : 'Unavailable',
        unit: batTemp !== null ? '°C' : '',
        status: batTemp === null ? 'neutral' : batTemp > 50 ? 'critical' : batTemp > 40 ? 'warning' : 'normal',
        statusText: batTemp === null ? 'Unavailable' : batTemp > 50 ? 'Critical' : batTemp > 40 ? 'Elevated' : 'Normal',
        explanation:
          batTemp === null
            ? 'Temperature reading unavailable.'
            : batTemp > 50
            ? 'Pack temperature is dangerously high.'
            : batTemp > 40
            ? 'Above the normal 40°C operating range.'
            : 'Operating within a safe thermal range.',
        icon: Thermometer
      },
      {
        id: 'motor-efficiency',
        name: 'Motor Efficiency',
        value: motorEff !== null ? `${motorEff.toFixed(1)}` : 'Unavailable',
        unit: motorEff !== null ? '%' : '',
        status: motorEff === null ? 'neutral' : motorEff >= 90 ? 'normal' : motorEff >= 85 ? 'warning' : 'critical',
        statusText: motorEff === null ? 'Unavailable' : motorEff >= 90 ? 'Normal' : motorEff >= 85 ? 'Moderate' : 'Low',
        explanation:
          motorEff === null
            ? 'Motor efficiency data unavailable.'
            : motorEff >= 90
            ? 'Drive motor is converting power efficiently.'
            : 'Efficiency is lower than optimal range.',
        icon: Cpu
      },
      {
        id: 'motor-temp',
        name: 'Motor Temperature',
        value: motorTemp !== null ? `${motorTemp.toFixed(1)}` : 'Unavailable',
        unit: motorTemp !== null ? '°C' : '',
        status: motorTemp === null ? 'neutral' : motorTemp > 50 ? 'critical' : motorTemp > 45 ? 'warning' : 'normal',
        statusText: motorTemp === null ? 'Unavailable' : motorTemp > 50 ? 'High' : motorTemp > 45 ? 'Warm' : 'Normal',
        explanation:
          motorTemp === null
            ? 'Motor temperature unavailable.'
            : motorTemp > 45
            ? 'Motor temperature is elevated from load.'
            : 'Motor thermal state is steady.',
        icon: Thermometer
      },
      {
        id: 'vehicle-speed',
        name: 'Vehicle Speed',
        value: speed !== null ? `${speed.toFixed(1)}` : 'Unavailable',
        unit: speed !== null ? 'km/h' : '',
        status: speed === null ? 'neutral' : 'normal',
        statusText: speed === null ? 'Unavailable' : 'Recorded',
        explanation: `Logged on ${latest.Road_Type || 'City'} roads with ${latest.Traffic_Level || 'Medium'} traffic.`,
        icon: Gauge
      },
      {
        id: 'acceleration',
        name: 'Acceleration',
        value: accel !== null ? `${accel.toFixed(2)}` : 'Unavailable',
        unit: accel !== null ? 'm/s²' : '',
        status: accel === null ? 'neutral' : Math.abs(accel) > 2.5 ? 'warning' : 'normal',
        statusText: accel === null ? 'Unavailable' : Math.abs(accel) > 2.5 ? 'Sharp' : 'Smooth',
        explanation:
          accel === null
            ? 'Acceleration reading unavailable.'
            : Math.abs(accel) > 2.5
            ? 'Sharp acceleration or braking burst recorded.'
            : 'Smooth throttle and braking profile.',
        icon: TrendingUp
      },
      {
        id: 'energy-used-rate',
        name: 'Energy Used Rate',
        value: energyRate !== null ? `${Math.round(energyRate)}` : 'Unavailable',
        unit: energyRate !== null ? 'Wh/km' : '',
        status: energyRate === null ? 'neutral' : energyRate > 200 ? 'critical' : energyRate > 175 ? 'warning' : 'normal',
        statusText: energyRate === null ? 'Unavailable' : energyRate > 200 ? 'High' : energyRate > 175 ? 'Elevated' : 'Efficient',
        explanation:
          energyRate === null
            ? 'Energy usage data unavailable.'
            : energyRate > 175
            ? 'Higher energy draw than typical cruising.'
            : 'Energy use per kilometre is well controlled.',
        icon: Zap
      },
      {
        id: 'driving-range',
        name: 'Remaining Driving Range',
        value: range !== null ? `${range.toFixed(1)}` : 'Unavailable',
        unit: range !== null ? 'km' : '',
        status: range === null ? 'neutral' : range < 20 ? 'warning' : 'normal',
        statusText: range === null ? 'Unavailable' : range < 20 ? 'Low' : 'Available',
        explanation:
          range === null
            ? 'Range estimate unavailable.'
            : range < 20
            ? 'Remaining range is low; recharge soon.'
            : 'Estimated distance before next charge.',
        icon: Navigation
      }
    ];
  }, [latest]);

  // Build deduplicated, plain-English observations from real vehicle state
  const observations = useMemo(() => {
    if (!latest) return [];
    const list = [];
    const usedActions = new Set();

    const addObservation = (obs) => {
      const actionKey = (obs.action || '').trim().toLowerCase();
      const dedupedAction = actionKey && usedActions.has(actionKey) ? null : obs.action;
      if (actionKey) usedActions.add(actionKey);
      list.push({ ...obs, action: dedupedAction });
    };

    const risk = (latest.Failure_Risk || 'Low').toLowerCase();
    const predFailure = latest.Predicted_Failure || 'No Failure';
    if (risk === 'high' || risk === 'medium') {
      addObservation({
        id: 'obs-risk',
        severity: risk === 'high' ? 'Critical' : 'Warning',
        tone: risk === 'high' ? 'critical' : 'warning',
        parameter: predFailure !== 'No Failure' ? predFailure : 'Overall Failure Risk',
        explanation:
          predFailure !== 'No Failure'
            ? `Predictive checks flagged a ${risk} risk of ${predFailure}.`
            : `Predictive checks indicate a ${risk} failure risk based on current operating patterns.`,
        action: latest.Preventive_Measure || 'Schedule a vehicle diagnostic inspection.'
      });
    }

    if (latest.Battery_Temperature != null && Number(latest.Battery_Temperature) > 40) {
      const t = Number(latest.Battery_Temperature).toFixed(1);
      const isCrit = Number(latest.Battery_Temperature) > 50;
      addObservation({
        id: 'obs-bat-temp',
        severity: isCrit ? 'Critical' : 'Warning',
        tone: isCrit ? 'critical' : 'warning',
        parameter: 'Battery Temperature',
        explanation: `Battery temperature is ${t}°C, which is above the normal 40°C operating limit.`,
        action: 'Allow the vehicle to cool in shade and avoid DC fast charging while warm.'
      });
    }

    if (latest.Battery_SOH != null && Number(latest.Battery_SOH) < 85) {
      const soh = Number(latest.Battery_SOH).toFixed(1);
      const isCrit = Number(latest.Battery_SOH) < 75;
      addObservation({
        id: 'obs-soh',
        severity: isCrit ? 'Critical' : 'Warning',
        tone: isCrit ? 'critical' : 'warning',
        parameter: 'Battery Condition',
        explanation: `Battery health is at ${soh}% (${Math.round(Number(latest.Charge_Cycles || 0))} charge cycles recorded).`,
        action: 'Use slower AC charging when possible to reduce long-term battery wear.'
      });
    }

    if (latest.Motor_Temperature != null && Number(latest.Motor_Temperature) > 45) {
      addObservation({
        id: 'obs-motor-temp',
        severity: 'Warning',
        tone: 'warning',
        parameter: 'Motor Temperature',
        explanation: `Motor temperature reached ${Number(latest.Motor_Temperature).toFixed(1)}°C during recent operation.`,
        action: 'Avoid sustained high-load climbs until motor temperature settles.'
      });
    }

    const aggressive = Number(latest.Aggressive_Events || 0);
    if (aggressive > 3) {
      addObservation({
        id: 'obs-driving',
        severity: 'Warning',
        tone: 'warning',
        parameter: 'Driving Behaviour',
        explanation: `${aggressive} sharp acceleration or hard braking events were logged in recent driving.`,
        action: 'Smoother acceleration helps protect the battery and improves driving range.'
      });
    }

    if (list.length === 0) {
      addObservation({
        id: 'obs-normal',
        severity: 'Normal',
        tone: 'normal',
        parameter: 'All Subsystems',
        explanation: 'Vehicle health, battery temperature, and powertrain performance are within expected ranges.',
        action: latest.Preventive_Measure || 'Continue routine periodic checks.'
      });
    }

    return list;
  }, [latest]);

  if (isLoading && !vehicleData) {
    return (
      <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-12 flex flex-col items-center justify-center text-center min-h-[50vh]">
        <RefreshCw className="w-8 h-8 text-[#16834A] animate-spin mb-3" />
        <h2 className="text-base font-semibold text-[#193326]">Loading vehicle health report...</h2>
        <p className="text-sm text-[#68776D] mt-1">
          Retrieving health parameters and history for {selectedVehicleId}.
        </p>
      </div>
    );
  }

  if (apiError && !vehicleData) {
    return (
      <div className="rounded-2xl bg-white shadow-ev-card border border-[#EFC0C0] p-8 sm:p-10 flex flex-col items-center justify-center text-center min-h-[45vh]">
        <div className="p-3 rounded-xl bg-[#FEE2E2] text-[#DC4545] mb-3">
          <WifiOff className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-semibold text-[#193326]">Unable to load vehicle health data</h2>
        <p className="text-sm text-[#68776D] mt-1 max-w-md">{apiError}</p>
        <button
          type="button"
          onClick={() => fetchVehicleDetails(selectedVehicleId)}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16834A] hover:bg-[#126A3C] text-white text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      </div>
    );
  }

  if (!latest && !isLoading) {
    return (
      <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-8 sm:p-10 flex flex-col items-center justify-center text-center min-h-[45vh]">
        <div className="p-3 rounded-xl bg-[#E4F0E6] text-[#16834A] mb-3">
          <Car className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-semibold text-[#193326]">No vehicle data available</h2>
        <p className="text-sm text-[#68776D] mt-1 max-w-md">
          {searchError || 'Select a vehicle from the Home Dashboard to view its health report.'}
        </p>
      </div>
    );
  }

  const healthScore = latest.Vehicle_Health_Score != null ? Number(latest.Vehicle_Health_Score) : null;
  const healthInfo = getHealthInfo(healthScore);
  const failureRisk = latest.Failure_Risk || 'Low';
  const riskInfo = getRiskBadge(failureRisk);
  const RiskIcon = riskInfo.icon;

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    healthScore !== null
      ? ringCircumference - (Math.min(100, Math.max(0, healthScore)) / 100) * ringCircumference
      : ringCircumference;

  const vehicleId = summary?.id || latest.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest.Vehicle_Type || 'Electric Vehicle';
  const lastUpdated = latest.Timestamp || summary?.latest_timestamp || 'Unavailable';

  const speedVal = formatNum(latest.Vehicle_Speed, 1);
  const distanceVal = formatNum(latest.Distance_Travelled, 1);
  const energyRateVal = latest.Energy_Consumption_Wh_per_km != null ? Number(latest.Energy_Consumption_Wh_per_km) : null;
  const sessionEnergyVal =
    energyRateVal !== null && latest.Distance_Travelled != null
      ? ((energyRateVal * Number(latest.Distance_Travelled)) / 1000).toFixed(2)
      : null;
  const motorEffVal = formatNum(latest.Motor_Efficiency, 1);
  const drivingScoreVal = latest.Driving_Score != null ? Math.round(Number(latest.Driving_Score)) : null;

  const activeTabInfo = TREND_TABS.find((t) => t.id === activeTrendTab) || TREND_TABS[0];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header: Vehicle Health Overview ── */}
      <section className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#193326] tracking-tight">
              Vehicle Health
            </h1>
            <p className="text-sm text-[#68776D] mt-1">
              Detailed insights into your vehicle's condition and performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#E4F0E6] text-[#193326] font-semibold">
              <Car className="w-4 h-4 text-[#16834A]" />
              {vehicleId} • {vehicleType}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                apiError
                  ? 'bg-[#FEE2E2] text-[#991B1B]'
                  : isLoading
                  ? 'bg-[#FEF3C7] text-[#8A5800]'
                  : 'bg-[#E4F0E6] text-[#193326]'
              }`}
            >
              {apiError ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-[#16834A]" />}
              {apiError ? 'Connection Issue' : isLoading ? 'Updating...' : 'Connected'}
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs text-[#68776D]">
              <Clock className="w-3.5 h-3.5" />
              Updated: {lastUpdated}
            </span>
          </div>
        </div>
      </section>

      {/* ── 2. Overall Vehicle Health Section (Highlighted #DCEFE1 Card) ── */}
      <section
        aria-labelledby="vh-overall-heading"
        className="rounded-2xl bg-[#DCEFE1] border border-[#C6DEC9] shadow-ev-card p-6 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="12"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke={healthInfo.stroke}
                  strokeWidth="12"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-[#193326] tabular-nums">
                  {healthScore !== null ? healthScore.toFixed(1) : '—'}
                </span>
                <span className="text-xs font-medium text-[#68776D]">out of 100</span>
              </div>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 id="vh-overall-heading" className="text-xl font-bold text-[#193326]">
                  Overall Vehicle Health
                </h2>
                <span className={`px-3 py-0.5 rounded-full text-xs font-semibold ${healthInfo.badge}`}>
                  {healthInfo.label}
                </span>
              </div>

              <p className="text-sm text-[#193326]/85 leading-relaxed">
                {healthInfo.label === 'Healthy'
                  ? 'Your vehicle is in healthy overall condition based on recorded battery, motor, and driving data.'
                  : healthInfo.label === 'Needs Attention'
                  ? 'Your overall health score is moderate, indicating some wear or elevated operating readings that benefit from attention.'
                  : healthInfo.label === 'Critical'
                  ? 'Overall vehicle health is below safe thresholds. Service inspection is recommended.'
                  : 'Health score is currently unavailable.'}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#193326]/75">
                {latest.Odometer_km != null && (
                  <span>
                    Odometer: <strong className="text-[#193326]">{Math.round(Number(latest.Odometer_km)).toLocaleString()} km</strong>
                  </span>
                )}
                {latest.Vehicle_Age_Years != null && (
                  <span>
                    Vehicle Age: <strong className="text-[#193326]">{Number(latest.Vehicle_Age_Years).toFixed(1)} years</strong>
                  </span>
                )}
                {latest.Remaining_Useful_Life_Days != null && (
                  <span>
                    Estimated Service Life: <strong className="text-[#193326]">{Math.round(Number(latest.Remaining_Useful_Life_Days))} days</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Distinct Predicted Failure Risk Box */}
          <div className="lg:w-72 shrink-0 rounded-xl bg-white shadow-sm p-4 sm:p-5 space-y-2.5">
            <span className="text-xs font-medium text-[#68776D] block">
              Predicted Failure Risk (Separate Check)
            </span>
            <div className="flex items-center gap-2">
              <RiskIcon className={`w-5 h-5 shrink-0 ${riskInfo.color}`} />
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${riskInfo.badge}`}>
                {riskInfo.label}
              </span>
            </div>
            <p className="text-xs text-[#68776D] leading-relaxed">
              {latest.Predicted_Failure && latest.Predicted_Failure !== 'No Failure'
                ? `Flagged condition: ${latest.Predicted_Failure}.`
                : 'No specific component failure flagged in current records.'}
            </p>
            {ml?.models_loaded && ml.failure_risk && (
              <div className="pt-2 border-t border-[#D6E3D8] text-xs text-[#68776D]">
                Live model check: <strong className="text-[#193326]">{ml.failure_risk} Risk</strong>
                {ml.is_anomaly ? ' • Unusual reading noticed' : ''}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 3. Vehicle Health Parameters (Pale Green Cards #E4F0E6) ── */}
      <section aria-labelledby="vh-params-heading" className="space-y-4">
        <div>
          <h2 id="vh-params-heading" className="text-lg font-semibold text-[#193326]">
            Vehicle Health Parameters
          </h2>
          <p className="text-sm text-[#68776D]">
            Individual subsystem readings from the latest recorded vehicle data.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {parameters.map((param) => {
            const Icon = param.icon;
            return (
              <div
                key={param.id}
                className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] shadow-ev-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-[#193326]/85">
                      {param.name}
                    </span>
                    <div className="p-2 rounded-xl bg-white text-[#16834A] shrink-0 shadow-sm">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-bold text-[#193326] tabular-nums">
                      {param.value}
                    </span>
                    {param.unit && (
                      <span className="text-sm font-medium text-[#68776D]">{param.unit}</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#D6E3D8] space-y-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[param.status]}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[param.status]}`} />
                    {param.statusText}
                  </span>
                  <p className="text-xs text-[#68776D] leading-relaxed">
                    {param.explanation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 4. Health Trends (White Chart Card with Single-Axis Tabs & Record Filter) ── */}
      <section
        aria-labelledby="vh-trends-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#D6E3D8]">
          <div>
            <h2 id="vh-trends-heading" className="text-lg font-semibold text-[#193326]">
              Health Trends
            </h2>
            <p className="text-sm text-[#68776D] mt-0.5">
              {activeTabInfo.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Switcher */}
            <div className="inline-flex flex-wrap gap-1 bg-[#EDF4EE] p-1 rounded-xl">
              {TREND_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTrendTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTrendTab === tab.id
                      ? 'bg-white text-[#193326] font-semibold shadow-sm'
                      : 'text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Session Window Filter */}
            <div className="inline-flex gap-1 bg-[#EDF4EE] p-1 rounded-xl">
              {[
                { id: '10', label: 'Last 10' },
                { id: '25', label: 'Last 25' },
                { id: 'All', label: 'All' }
              ].map((win) => (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => setHistoryFilter(win.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    historyFilter === win.id
                      ? 'bg-[#16834A] text-white font-semibold'
                      : 'text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {win.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {trendData.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="p-3 rounded-xl bg-[#E4F0E6] text-[#16834A] mb-3">
              <Activity className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-[#193326]">No historical data available</p>
            <p className="text-xs text-[#68776D] mt-1 max-w-sm">
              Historical trends will appear here once driving sessions are recorded for this vehicle.
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap items-center gap-5 mb-3 text-xs font-medium text-[#193326]">
              {activeTrendTab === 'health' && (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                  Vehicle Health Score (/100)
                </span>
              )}
              {activeTrendTab === 'battery' && (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                  Battery Health (%)
                </span>
              )}
              {activeTrendTab === 'temperature' && (
                <>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                    Battery Temperature (°C)
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.warning }} />
                    Motor Temperature (°C)
                  </span>
                </>
              )}
              {activeTrendTab === 'energy' && (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                  Energy Used Rate (Wh/km)
                </span>
              )}
              <span className="text-[#68776D] font-normal sm:ml-auto">
                Showing {trendData.length} records
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    stroke={CHART_AXIS_COLOR}
                    tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }}
                    tickLine={false}
                    axisLine={{ stroke: CHART_GRID_COLOR }}
                    minTickGap={24}
                  />
                  <YAxis
                    stroke={CHART_AXIS_COLOR}
                    tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }}
                    tickLine={false}
                    axisLine={false}
                    domain={['auto', 'auto']}
                    unit={activeTabInfo.unit}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTimestamp || ''}
                  />
                  {activeTrendTab === 'health' && (
                    <Line
                      type="monotone"
                      dataKey="healthScore"
                      name="Vehicle Health Score"
                      stroke={EV_THEME.primaryGreen}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                      connectNulls={false}
                    />
                  )}
                  {activeTrendTab === 'battery' && (
                    <Line
                      type="monotone"
                      dataKey="batterySoh"
                      name="Battery Health (%)"
                      stroke={EV_THEME.primaryGreen}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                      connectNulls={false}
                    />
                  )}
                  {activeTrendTab === 'temperature' && (
                    <>
                      <Line
                        type="monotone"
                        dataKey="batteryTemp"
                        name="Battery Temperature (°C)"
                        stroke={EV_THEME.primaryGreen}
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                        connectNulls={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="motorTemp"
                        name="Motor Temperature (°C)"
                        stroke={EV_THEME.warning}
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                        activeDot={{ r: 4, fill: EV_THEME.warning }}
                        connectNulls={false}
                      />
                    </>
                  )}
                  {activeTrendTab === 'energy' && (
                    <Line
                      type="monotone"
                      dataKey="energyRate"
                      name="Energy Used (Wh/km)"
                      stroke={EV_THEME.primaryGreen}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                      connectNulls={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* ── 5. Vehicle Performance & Efficiency (White Card with Soft Green Tiles) ── */}
      <section
        aria-labelledby="vh-performance-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="pb-4 border-b border-[#D6E3D8]">
          <h2 id="vh-performance-heading" className="text-lg font-semibold text-[#193326]">
            Vehicle Performance and Efficiency
          </h2>
          <p className="text-sm text-[#68776D] mt-0.5">
            Driving and energy figures recorded in the latest session.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <Zap className="w-4 h-4 text-[#16834A]" />
              <span>Energy Used</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {sessionEnergyVal !== null ? `${sessionEnergyVal} kWh` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <Activity className="w-4 h-4 text-[#16834A]" />
              <span>Energy Rate</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {energyRateVal !== null ? `${Math.round(energyRateVal)} Wh/km` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <MapPin className="w-4 h-4 text-[#16834A]" />
              <span>Distance Travelled</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {distanceVal !== null ? `${distanceVal} km` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <Gauge className="w-4 h-4 text-[#16834A]" />
              <span>Recorded Speed</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {speedVal !== null ? `${speedVal} km/h` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <Cpu className="w-4 h-4 text-[#16834A]" />
              <span>Motor Efficiency</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {motorEffVal !== null ? `${motorEffVal}%` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#68776D]">
              <TrendingUp className="w-4 h-4 text-[#16834A]" />
              <span>Driving Score</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {drivingScoreVal !== null ? `${drivingScoreVal} / 100` : 'Unavailable'}
            </div>
            {latest.Driving_Style && (
              <div className="text-xs text-[#68776D] mt-1">{latest.Driving_Style}</div>
            )}
          </div>
        </div>
      </section>

      {/* ── 6. Health Observations (White Card with Plain-Language Advisories) ── */}
      <section
        aria-labelledby="vh-observations-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="pb-4 border-b border-[#D6E3D8]">
          <h2 id="vh-observations-heading" className="text-lg font-semibold text-[#193326]">
            Health Observations
          </h2>
          <p className="text-sm text-[#68776D] mt-0.5">
            Plain-language summary of what needs attention and suggested next steps.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {observations.map((obs) => {
            const isCrit = obs.tone === 'critical';
            const isWarn = obs.tone === 'warning';
            return (
              <div
                key={obs.id}
                className={`p-4 rounded-xl bg-[#EDF4EE] border-l-4 ${
                  isCrit
                    ? 'border-l-[#DC4545]'
                    : isWarn
                    ? 'border-l-[#E9A11B]'
                    : 'border-l-[#16834A]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isCrit ? (
                      <AlertOctagon className="w-4 h-4 text-[#DC4545] shrink-0" />
                    ) : isWarn ? (
                      <AlertTriangle className="w-4 h-4 text-[#E9A11B] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#16834A] shrink-0" />
                    )}
                    <span className="text-sm font-semibold text-[#193326]">
                      {obs.parameter}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      isCrit
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : isWarn
                        ? 'bg-[#FEF3C7] text-[#8A5800]'
                        : 'bg-[#E4F0E6] text-[#193326]'
                    }`}
                  >
                    {obs.severity}
                  </span>
                </div>

                <p className="text-sm text-[#193326]/90 mt-1.5 leading-relaxed">
                  {obs.explanation}
                </p>

                {obs.action && (
                  <p className="text-xs font-medium text-[#16834A] mt-2">
                    Next step: {obs.action}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
