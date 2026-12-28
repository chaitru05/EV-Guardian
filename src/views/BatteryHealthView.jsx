import React, { useMemo, useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { EV_THEME, CHART_GRID_COLOR, CHART_AXIS_COLOR, CHART_TOOLTIP_STYLE } from '../theme/tokens';
import {
  Battery,
  BatteryCharging,
  Thermometer,
  Zap,
  Activity,
  Gauge,
  Clock,
  Wifi,
  WifiOff,
  Car,
  RefreshCw,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Info,
  TrendingDown,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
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

function getSohStatus(soh) {
  if (soh === null || soh === undefined || Number.isNaN(Number(soh))) {
    return { label: 'Unavailable', tone: 'neutral', stroke: EV_THEME.textSecondary, badge: 'bg-white text-[#68776D]' };
  }
  const n = Number(soh);
  if (n < 75) {
    return { label: 'Needs Attention', tone: 'critical', stroke: EV_THEME.critical, badge: 'bg-[#FEE2E2] text-[#991B1B]' };
  }
  if (n < 85) {
    return { label: 'Fair Condition', tone: 'warning', stroke: EV_THEME.warning, badge: 'bg-[#FEF3C7] text-[#8A5800]' };
  }
  return { label: 'Healthy', tone: 'normal', stroke: EV_THEME.primaryGreen, badge: 'bg-white text-[#193326]' };
}

function getTempStatus(temp) {
  if (temp === null || temp === undefined || Number.isNaN(Number(temp))) {
    return { label: 'Unavailable', tone: 'neutral', badge: 'bg-white text-[#68776D]' };
  }
  const t = Number(temp);
  if (t > 50) {
    return { label: 'Critical', tone: 'critical', badge: 'bg-[#FEE2E2] text-[#991B1B]' };
  }
  if (t > 40) {
    return { label: 'Elevated', tone: 'warning', badge: 'bg-[#FEF3C7] text-[#8A5800]' };
  }
  return { label: 'Normal', tone: 'normal', badge: 'bg-[#E4F0E6] text-[#193326]' };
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
  { id: 'soh', label: 'Battery Health (SOH)', unit: '%', desc: 'Estimated battery condition relative to reference capacity over recorded sessions.' },
  { id: 'soc', label: 'Battery Charge (SOC)', unit: '%', desc: 'Recorded remaining battery charge percentage across sessions.' },
  { id: 'temp', label: 'Battery Temperature', unit: '°C', desc: 'Pack temperature over time with the 45°C warning limit.' },
  { id: 'capacity', label: 'Estimated Capacity', unit: ' kWh', desc: 'Estimated usable pack capacity (kWh) across recorded sessions.' }
];

export const BatteryHealthView = () => {
  const {
    selectedVehicleId,
    vehicleData,
    isLoading,
    apiError,
    searchError,
    fetchVehicleDetails
  } = useVehicle();

  const [activeTrendTab, setActiveTrendTab] = useState('soh');
  const [historyWindow, setHistoryWindow] = useState('All');

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const ml = vehicleData?.ml_predictions || null;
  const history = vehicleData?.history || [];

  const filteredHistory = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    if (historyWindow === '10') return history.slice(-10);
    if (historyWindow === '25') return history.slice(-25);
    return history;
  }, [history, historyWindow]);

  const trendSeries = useMemo(() => {
    return filteredHistory.map((r, idx) => ({
      dateLabel: formatDateLabel(r.Timestamp) || `#${idx + 1}`,
      fullTimestamp: r.Timestamp || `Record ${idx + 1}`,
      soh: r.Battery_SOH != null ? Number(Number(r.Battery_SOH).toFixed(1)) : null,
      soc: r.Battery_SOC != null ? Number(Number(r.Battery_SOC).toFixed(1)) : null,
      temp: r.Battery_Temperature != null ? Number(Number(r.Battery_Temperature).toFixed(1)) : null,
      usableKwh: r.Battery_Current_Capacity_Wh != null ? Number((Number(r.Battery_Current_Capacity_Wh) / 1000).toFixed(2)) : null,
      designKwh: r.Battery_Design_Capacity_Wh != null ? Number((Number(r.Battery_Design_Capacity_Wh) / 1000).toFixed(2)) : null
    }));
  }, [filteredHistory]);

  const fullTempSeries = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    return history.map((r, idx) => ({
      dateLabel: formatDateLabel(r.Timestamp) || `#${idx + 1}`,
      fullTimestamp: r.Timestamp || `Record ${idx + 1}`,
      temp: r.Battery_Temperature != null ? Number(Number(r.Battery_Temperature).toFixed(1)) : null
    }));
  }, [history]);

  // Real performance metrics strictly from vehicleData.latest
  const batteryMetrics = useMemo(() => {
    if (!latest) return [];
    const items = [];

    const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
    if (soh !== null) {
      items.push({
        id: 'soh',
        name: 'Battery Health (SOH)',
        value: soh.toFixed(1),
        unit: '%',
        status: soh >= 85 ? 'normal' : soh >= 75 ? 'warning' : 'critical',
        statusText: soh >= 85 ? 'Healthy' : soh >= 75 ? 'Fair' : 'Low',
        explanation: 'Estimated health compared with reference pack capacity.',
        icon: BatteryCharging
      });
    }

    const soc = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
    if (soc !== null) {
      items.push({
        id: 'soc',
        name: 'Battery Charge (SOC)',
        value: soc.toFixed(1),
        unit: '%',
        status: soc < 25 ? 'critical' : soc < 45 ? 'warning' : 'normal',
        statusText: soc < 25 ? 'Low' : soc < 45 ? 'Moderate' : 'Good',
        explanation: `Current remaining charge (${latest.Charging_Status || 'Status unknown'}).`,
        icon: Battery
      });
    }

    const temp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    if (temp !== null) {
      items.push({
        id: 'temp',
        name: 'Battery Temperature',
        value: temp.toFixed(1),
        unit: '°C',
        status: temp > 50 ? 'critical' : temp > 40 ? 'warning' : 'normal',
        statusText: temp > 50 ? 'Critical' : temp > 40 ? 'Elevated' : 'Normal',
        explanation: temp > 40 ? 'Above the 40°C normal operating threshold.' : 'Within the normal operating range.',
        icon: Thermometer
      });
    }

    if (latest.Battery_Current_Capacity_Wh != null) {
      const kwh = Number(latest.Battery_Current_Capacity_Wh) / 1000;
      items.push({
        id: 'capacity',
        name: 'Estimated Usable Capacity',
        value: kwh.toFixed(2),
        unit: 'kWh',
        status: 'normal',
        statusText: 'Estimated',
        explanation: 'Estimated pack capacity based on current battery health.',
        icon: Layers
      });
    }

    if (latest.Battery_Voltage != null) {
      items.push({
        id: 'voltage',
        name: 'Pack Voltage',
        value: Number(latest.Battery_Voltage).toFixed(1),
        unit: 'V',
        status: 'normal',
        statusText: 'Measured',
        explanation: 'Recorded battery pack DC bus voltage.',
        icon: Zap
      });
    }

    if (latest.Battery_Current != null) {
      items.push({
        id: 'current',
        name: 'Pack Current',
        value: Number(latest.Battery_Current).toFixed(1),
        unit: 'A',
        status: 'normal',
        statusText: Number(latest.Battery_Current) < 0 ? 'Regen / Charge' : 'Discharge',
        explanation: 'Instantaneous battery pack current flow.',
        icon: Activity
      });
    }

    if (latest.Energy_Consumption_Wh_per_km != null) {
      const rate = Number(latest.Energy_Consumption_Wh_per_km);
      items.push({
        id: 'energy-rate',
        name: 'Energy Used Rate',
        value: Math.round(rate).toString(),
        unit: 'Wh/km',
        status: rate > 200 ? 'critical' : rate > 175 ? 'warning' : 'normal',
        statusText: rate > 200 ? 'High' : rate > 175 ? 'Elevated' : 'Normal',
        explanation: 'Average battery energy used per kilometre driven.',
        icon: Gauge
      });
    }

    if (latest.Battery_Cell_Imbalance != null) {
      const mv = Number(latest.Battery_Cell_Imbalance) * 1000;
      items.push({
        id: 'imbalance',
        name: 'Pack Cell Voltage Spread',
        value: mv.toFixed(1),
        unit: 'mV',
        status: mv > 60 ? 'critical' : mv > 30 ? 'warning' : 'normal',
        statusText: mv > 60 ? 'High Spread' : mv > 30 ? 'Noticeable' : 'Balanced',
        explanation: 'Pack-level voltage difference across cell groups.',
        icon: Activity
      });
    }

    if (latest.Battery_Internal_Resistance != null) {
      const mohm = Number(latest.Battery_Internal_Resistance) * 1000;
      items.push({
        id: 'resistance',
        name: 'Internal Resistance',
        value: mohm.toFixed(1),
        unit: 'mΩ',
        status: mohm > 70 ? 'warning' : 'normal',
        statusText: mohm > 70 ? 'Elevated' : 'Normal',
        explanation: 'Electrical resistance across battery terminals.',
        icon: Zap
      });
    }

    return items;
  }, [latest]);

  // Real battery insights derived from actual readings & history
  const batteryInsights = useMemo(() => {
    if (!latest) return [];
    const insights = [];

    const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
    if (soh !== null && soh < 85) {
      insights.push({
        id: 'insight-soh',
        severity: soh < 75 ? 'Critical' : 'Warning',
        tone: soh < 75 ? 'critical' : 'warning',
        parameter: 'Battery Health (SOH)',
        explanation: `Battery health is at ${soh.toFixed(1)}%, which is below the 85% optimal operating condition.`,
        action: 'Prefer moderate AC charging when convenient and avoid repeatedly draining the pack very low.'
      });
    }

    // Historical SOH trend insight
    if (history.length >= 2) {
      const firstSoh = history[0]?.Battery_SOH != null ? Number(history[0].Battery_SOH) : null;
      const lastSoh = history[history.length - 1]?.Battery_SOH != null ? Number(history[history.length - 1].Battery_SOH) : null;
      if (firstSoh !== null && lastSoh !== null) {
        const diff = lastSoh - firstSoh;
        if (diff <= -1.5) {
          insights.push({
            id: 'insight-soh-trend',
            severity: 'Notice',
            tone: 'warning',
            parameter: 'Battery Health Over Time',
            explanation: `Estimated battery health shifted from ${firstSoh.toFixed(1)}% to ${lastSoh.toFixed(1)}% across ${history.length} recorded sessions.`,
            action: 'Continue monitoring capacity trends and schedule a battery health check during your next service.'
          });
        } else {
          insights.push({
            id: 'insight-soh-stable',
            severity: 'Normal',
            tone: 'normal',
            parameter: 'Battery Health Over Time',
            explanation: `Battery health trend is steady (${firstSoh.toFixed(1)}% to ${lastSoh.toFixed(1)}% across ${history.length} sessions).`,
            action: null
          });
        }
      }
    }

    const temp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
    if (temp !== null && temp > 40) {
      insights.push({
        id: 'insight-temp',
        severity: temp > 50 ? 'Critical' : 'Warning',
        tone: temp > 50 ? 'critical' : 'warning',
        parameter: 'Battery Temperature',
        explanation: `Battery temperature is ${temp.toFixed(1)}°C, exceeding the 40°C normal threshold${temp > 45 ? ' and the 45°C warning limit' : ''}.`,
        action: 'Allow the pack to cool down before charging and avoid rapid acceleration while hot.'
      });
    }

    const soc = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
    if (soc !== null && soc < 25) {
      insights.push({
        id: 'insight-soc',
        severity: 'Warning',
        tone: 'warning',
        parameter: 'Battery Charge (SOC)',
        explanation: `Battery charge is currently low at ${soc.toFixed(1)}%.`,
        action: 'Plan a charging stop soon to avoid deep discharge.'
      });
    }

    const mv = latest.Battery_Cell_Imbalance != null ? Number(latest.Battery_Cell_Imbalance) * 1000 : null;
    if (mv !== null && mv > 30) {
      insights.push({
        id: 'insight-imbalance',
        severity: mv > 60 ? 'Critical' : 'Warning',
        tone: mv > 60 ? 'critical' : 'warning',
        parameter: 'Pack Cell Balance',
        explanation: `Pack cell voltage spread is ${mv.toFixed(1)} mV (above the 30 mV baseline).`,
        action: 'A complete slow AC charge to 100% can help the battery management system rebalance cell groups.'
      });
    }

    const mohm = latest.Battery_Internal_Resistance != null ? Number(latest.Battery_Internal_Resistance) * 1000 : null;
    if (mohm !== null && mohm > 70) {
      insights.push({
        id: 'insight-resistance',
        severity: 'Warning',
        tone: 'warning',
        parameter: 'Internal Resistance',
        explanation: `Internal resistance is ${mohm.toFixed(1)} mΩ (above the 70 mΩ reference), which can cause extra heat under load.`,
        action: 'Avoid sustained high-power discharge or frequent fast charging.'
      });
    }

    if (insights.length === 0) {
      insights.push({
        id: 'insight-all-good',
        severity: 'Normal',
        tone: 'normal',
        parameter: 'Overall Battery Pack',
        explanation: 'Battery health, charge level, and temperature are all within normal operating ranges.',
        action: 'Maintain regular charging habits.'
      });
    }

    return insights;
  }, [latest, history]);

  if (isLoading && !vehicleData) {
    return (
      <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-12 flex flex-col items-center justify-center text-center min-h-[50vh]">
        <RefreshCw className="w-8 h-8 text-[#16834A] animate-spin mb-3" />
        <h2 className="text-base font-semibold text-[#193326]">Loading battery diagnostics...</h2>
        <p className="text-sm text-[#68776D] mt-1">
          Retrieving battery health, temperature, and historical capacity records for {selectedVehicleId}.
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
        <h2 className="text-lg font-semibold text-[#193326]">Unable to load battery data</h2>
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
          <BatteryCharging className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-semibold text-[#193326]">No battery data available</h2>
        <p className="text-sm text-[#68776D] mt-1 max-w-md">
          {searchError || 'Select a vehicle on the Home Dashboard to view battery diagnostics.'}
        </p>
      </div>
    );
  }

  const sohNum = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
  const socNum = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
  const tempNum = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
  const ambientNum = latest.Ambient_Temperature != null ? Number(latest.Ambient_Temperature) : null;
  const designKwh = latest.Battery_Design_Capacity_Wh != null ? Number(latest.Battery_Design_Capacity_Wh) / 1000 : null;
  const usableKwh = latest.Battery_Current_Capacity_Wh != null ? Number(latest.Battery_Current_Capacity_Wh) / 1000 : null;
  const capLossKwh = latest.Capacity_Loss_Wh != null ? Number(latest.Capacity_Loss_Wh) / 1000 : null;
  const cyclesNum = latest.Charge_Cycles != null ? Math.round(Number(latest.Charge_Cycles)) : null;

  const sohInfo = getSohStatus(sohNum);
  const tempInfo = getTempStatus(tempNum);

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    sohNum !== null
      ? ringCircumference - (Math.min(100, Math.max(0, sohNum)) / 100) * ringCircumference
      : ringCircumference;

  const vehicleId = summary?.id || latest.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest.Vehicle_Type || 'Electric Vehicle';
  const lastUpdated = latest.Timestamp || summary?.latest_timestamp || 'Unavailable';
  const activeTrendInfo = TREND_TABS.find((t) => t.id === activeTrendTab) || TREND_TABS[0];

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <section className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#193326] tracking-tight">
              Battery Health
            </h1>
            <p className="text-sm text-[#68776D] mt-1">
              Monitor battery condition, capacity and temperature to understand long-term battery performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#E4F0E6] text-[#193326] font-semibold">
              <Car className="w-4 h-4 text-[#16834A]" />
              {vehicleId} • {vehicleType}
            </span>

            {designKwh !== null && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EDF4EE] text-[#193326] text-xs font-medium">
                <BatteryCharging className="w-3.5 h-3.5 text-[#16834A]" />
                {designKwh.toFixed(1)} kWh Pack ({latest.Charging_Status || 'Unknown'})
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 text-xs text-[#68776D]">
              <Clock className="w-3.5 h-3.5" />
              Updated: {lastUpdated}
            </span>
          </div>
        </div>
      </section>

      {/* ── 1. Battery Health Overview (Main Feature #DCEFE1) ── */}
      <section
        aria-labelledby="bh-overview-heading"
        className="rounded-2xl bg-[#DCEFE1] border border-[#C6DEC9] shadow-ev-card p-6 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
                <circle cx="70" cy="70" r={ringRadius} fill="none" stroke="#FFFFFF" strokeWidth="12" />
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke={sohInfo.stroke}
                  strokeWidth="12"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-[#193326] tabular-nums">
                  {sohNum !== null ? `${sohNum.toFixed(1)}%` : '—'}
                </span>
                <span className="text-xs font-medium text-[#68776D]">Battery SOH</span>
              </div>
            </div>

            <div className="space-y-2.5 max-w-xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 id="bh-overview-heading" className="text-xl font-bold text-[#193326]">
                  Battery Health Overview
                </h2>
                <span className={`px-3 py-0.5 rounded-full text-xs font-semibold ${sohInfo.badge}`}>
                  {sohInfo.label}
                </span>
              </div>

              <p className="text-sm text-[#193326] font-medium leading-relaxed">
                {sohNum !== null
                  ? `Your battery currently has ${sohNum.toFixed(1)}% estimated health relative to its reference capacity.`
                  : 'Estimated battery health is currently unavailable.'}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#193326]/80">
                {tempNum !== null && (
                  <span>
                    Pack temperature: <strong className="text-[#193326]">{tempNum.toFixed(1)}°C</strong> ({tempInfo.label})
                  </span>
                )}
                {usableKwh !== null && (
                  <span>
                    Estimated usable capacity: <strong className="text-[#193326]">{usableKwh.toFixed(2)} kWh</strong>
                  </span>
                )}
                {ml?.models_loaded && ml.battery_soh != null && (
                  <span>
                    ML estimate: <strong className="text-[#193326]">{Number(ml.battery_soh).toFixed(1)}%</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Clear SOH vs SOC Distinction Box */}
          <div className="lg:w-80 shrink-0 rounded-xl bg-white shadow-sm p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#D6E3D8]">
              <div>
                <span className="text-xs font-medium text-[#68776D] block">Battery Charge (SOC)</span>
                <span className="text-2xl font-bold text-[#193326] tabular-nums">
                  {socNum !== null ? `${socNum.toFixed(1)}%` : 'Unavailable'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E4F0E6] text-[#193326]">
                {latest.Charging_Status || 'Unknown'}
              </span>
            </div>

            {socNum !== null && (
              <div className="w-full h-2 rounded-full bg-[#EDF4EE] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    socNum < 25 ? 'bg-[#DC4545]' : socNum < 45 ? 'bg-[#E9A11B]' : 'bg-[#16834A]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, socNum))}%` }}
                />
              </div>
            )}

            <p className="text-xs text-[#68776D] leading-relaxed">
              <strong className="text-[#193326]">SOH</strong> reflects long-term battery condition compared to new.{' '}
              <strong className="text-[#193326]">SOC</strong> shows your current charge remaining for driving.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. Battery Performance Metrics (#E4F0E6 Pale Green Cards) ── */}
      <section aria-labelledby="bh-metrics-heading" className="space-y-4">
        <div>
          <h2 id="bh-metrics-heading" className="text-lg font-semibold text-[#193326]">
            Battery Performance
          </h2>
          <p className="text-sm text-[#68776D]">
            Measured and estimated pack parameters from the latest vehicle record.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {batteryMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.id}
                className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] shadow-ev-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-[#193326]/85">
                      {metric.name}
                    </span>
                    <div className="p-2 rounded-xl bg-white text-[#16834A] shrink-0 shadow-sm">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-bold text-[#193326] tabular-nums">
                      {metric.value}
                    </span>
                    <span className="text-sm font-medium text-[#68776D]">{metric.unit}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#D6E3D8] space-y-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[metric.status]}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[metric.status]}`} />
                    {metric.statusText}
                  </span>
                  <p className="text-xs text-[#68776D] leading-relaxed">
                    {metric.explanation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 3. Battery Health Trends (White Chart Card, Single-Axis Tabs) ── */}
      <section
        aria-labelledby="bh-trends-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#D6E3D8]">
          <div>
            <h2 id="bh-trends-heading" className="text-lg font-semibold text-[#193326]">
              Battery Health Trends
            </h2>
            <p className="text-sm text-[#68776D] mt-0.5">
              {activeTrendInfo.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

            <div className="inline-flex gap-1 bg-[#EDF4EE] p-1 rounded-xl">
              {[
                { id: '10', label: 'Last 10' },
                { id: '25', label: 'Last 25' },
                { id: 'All', label: 'All' }
              ].map((win) => (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => setHistoryWindow(win.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    historyWindow === win.id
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

        {trendSeries.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="p-3 rounded-xl bg-[#E4F0E6] text-[#16834A] mb-3">
              <TrendingDown className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-[#193326]">No historical battery records available</p>
            <p className="text-xs text-[#68776D] mt-1 max-w-sm">
              Battery trends will appear once historical sessions are available for this vehicle.
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-[#193326]">
                <span className="w-3 h-0.5 rounded-full bg-[#16834A]" />
                {activeTrendInfo.label}
              </span>
              <span className="text-[#68776D]">{trendSeries.length} recorded entries</span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendSeries} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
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
                    domain={activeTrendTab === 'temp' ? [15, 60] : ['auto', 'auto']}
                    unit={activeTrendInfo.unit}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTimestamp || ''}
                  />
                  {activeTrendTab === 'soh' && (
                    <Line type="monotone" dataKey="soh" name="Battery Health (%)" stroke={EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                  )}
                  {activeTrendTab === 'soc' && (
                    <Line type="monotone" dataKey="soc" name="Battery Charge (%)" stroke={EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                  )}
                  {activeTrendTab === 'temp' && (
                    <>
                      <ReferenceLine y={45} stroke={EV_THEME.warning} strokeDasharray="4 4" label={{ value: 'Warning Limit 45°C', fill: '#8A5800', fontSize: 11 }} />
                      <Line type="monotone" dataKey="temp" name="Battery Temperature (°C)" stroke={EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                    </>
                  )}
                  {activeTrendTab === 'capacity' && (
                    <Line type="monotone" dataKey="usableKwh" name="Estimated Usable Capacity (kWh)" stroke={EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* ── 4. Battery Temperature Monitoring (White Card) ── */}
      <section
        aria-labelledby="bh-temp-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D6E3D8]">
          <div>
            <h2 id="bh-temp-heading" className="text-lg font-semibold text-[#193326]">
              Battery Temperature Monitoring
            </h2>
            <p className="text-sm text-[#68776D] mt-0.5">
              Pack temperature compared against existing operating thresholds (Normal ≤ 40°C, Elevated 40–50°C, Critical &gt; 50°C; chart warning limit 45°C).
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold self-start sm:self-auto ${tempInfo.badge}`}>
            {tempInfo.label}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 space-y-3">
            <div className="p-4 rounded-xl bg-[#EDF4EE]">
              <span className="text-xs font-medium text-[#68776D] block">Current Pack Temperature</span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-[#193326] tabular-nums">
                  {tempNum !== null ? tempNum.toFixed(1) : 'Unavailable'}
                </span>
                {tempNum !== null && <span className="text-sm font-medium text-[#68776D]">°C</span>}
              </div>
              <p className="text-xs text-[#68776D] mt-2 leading-relaxed">
                {tempNum === null
                  ? 'Temperature measurement is unavailable.'
                  : tempNum > 50
                  ? 'Battery pack temperature is critically high. Stop heavy loading and allow cooling.'
                  : tempNum > 40
                  ? 'Battery temperature is elevated above 40°C. Avoid fast charging until it cools.'
                  : 'Battery pack is operating within a normal temperature range.'}
              </p>
            </div>

            {ambientNum !== null && (
              <div className="p-4 rounded-xl bg-[#EDF4EE] flex items-center justify-between text-xs">
                <span className="text-[#68776D] font-medium">Ambient Air Temperature</span>
                <span className="font-bold text-[#193326] tabular-nums">{ambientNum.toFixed(1)}°C</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {fullTempSeries.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#EDF4EE] text-center text-xs text-[#68776D]">
                No historical temperature readings available for this vehicle.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={fullTempSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
                    <XAxis dataKey="dateLabel" stroke={CHART_AXIS_COLOR} tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} tickLine={false} minTickGap={24} />
                    <YAxis stroke={CHART_AXIS_COLOR} tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} tickLine={false} axisLine={false} domain={[15, 60]} unit="°C" width={48} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTimestamp || ''} />
                    <ReferenceLine y={45} stroke={EV_THEME.warning} strokeDasharray="4 4" label={{ value: '45°C Warning', fill: '#8A5800', fontSize: 11 }} />
                    <Line type="monotone" dataKey="temp" name="Pack Temperature (°C)" stroke={tempNum > 45 ? EV_THEME.warning : EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 5. Battery Capacity and Degradation (White Card + Honest Pack-Level Note) ── */}
      <section
        aria-labelledby="bh-capacity-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6 space-y-5"
      >
        <div className="pb-4 border-b border-[#D6E3D8]">
          <h2 id="bh-capacity-heading" className="text-lg font-semibold text-[#193326]">
            Battery Capacity and Health Over Time
          </h2>
          <p className="text-sm text-[#68776D] mt-0.5">
            Comparison between reference pack capacity and current estimated usable capacity.
          </p>
        </div>

        {designKwh === null || usableKwh === null ? (
          <div className="p-6 rounded-xl bg-[#EDF4EE] text-sm text-[#68776D]">
            The current dataset does not contain sufficient capacity measurements for this vehicle.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-xl bg-[#EDF4EE]">
                <span className="text-xs text-[#68776D] block">Reference Capacity</span>
                <span className="text-xl font-bold text-[#193326] mt-1 block tabular-nums">
                  {designKwh.toFixed(2)} kWh
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#E4F0E6]">
                <span className="text-xs text-[#193326]/80 block">Current Estimated Capacity</span>
                <span className="text-xl font-bold text-[#16834A] mt-1 block tabular-nums">
                  {usableKwh.toFixed(2)} kWh
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#EDF4EE]">
                <span className="text-xs text-[#68776D] block">Estimated Capacity Reduction</span>
                <span className="text-xl font-bold text-[#193326] mt-1 block tabular-nums">
                  {capLossKwh !== null ? `${capLossKwh.toFixed(2)} kWh` : 'Unavailable'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#EDF4EE]">
                <span className="text-xs text-[#68776D] block">Recorded Charge Cycles</span>
                <span className="text-xl font-bold text-[#193326] mt-1 block tabular-nums">
                  {cyclesNum !== null ? `${cyclesNum} cycles` : 'Unavailable'}
                </span>
              </div>
            </div>

            {trendSeries.length >= 2 ? (
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-[#193326]">Estimated Usable Capacity vs Reference Capacity</span>
                  <span className="text-[#68776D]">Pack-level estimates across {trendSeries.length} sessions</span>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
                      <XAxis dataKey="dateLabel" stroke={CHART_AXIS_COLOR} tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} tickLine={false} minTickGap={24} />
                      <YAxis stroke={CHART_AXIS_COLOR} tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} tickLine={false} axisLine={false} domain={['auto', 'auto']} unit=" kWh" width={64} />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTimestamp || ''} />
                      <Line type="monotone" dataKey="usableKwh" name="Estimated Usable Capacity (kWh)" stroke={EV_THEME.primaryGreen} strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="designKwh" name="Reference Capacity (kWh)" stroke={EV_THEME.darkGreen} strokeWidth={1.75} strokeDasharray="5 5" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#EDF4EE] text-xs text-[#68776D]">
                Not enough historical capacity points to display a capacity change chart.
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#EDF4EE] flex items-start gap-2.5 text-xs text-[#68776D]">
              <Info className="w-4 h-4 text-[#16834A] shrink-0 mt-0.5" />
              <span>
                Note: The dataset provides pack-level readings (including pack cell voltage spread of{' '}
                <strong className="text-[#193326]">
                  {latest.Battery_Cell_Imbalance != null ? `${(Number(latest.Battery_Cell_Imbalance) * 1000).toFixed(1)} mV` : 'N/A'}
                </strong>
                ) rather than individual cell sensor measurements, so synthetic per-cell matrices are not shown.
              </span>
            </div>
          </>
        )}
      </section>

      {/* ── 6. Battery Insights (White Card) ── */}
      <section
        aria-labelledby="bh-insights-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="pb-4 border-b border-[#D6E3D8]">
          <h2 id="bh-insights-heading" className="text-lg font-semibold text-[#193326]">
            Battery Insights
          </h2>
          <p className="text-sm text-[#68776D] mt-0.5">
            Key findings and practical steps derived from your vehicle's battery readings.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {batteryInsights.map((item) => {
            const isCrit = item.tone === 'critical';
            const isWarn = item.tone === 'warning';
            return (
              <div
                key={item.id}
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
                      {item.parameter}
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
                    {item.severity}
                  </span>
                </div>

                <p className="text-sm text-[#193326]/90 mt-1.5 leading-relaxed">
                  {item.explanation}
                </p>

                {item.action && (
                  <p className="text-xs font-medium text-[#16834A] mt-2">
                    Suggested action: {item.action}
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
