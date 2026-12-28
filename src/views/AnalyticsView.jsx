import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Calendar,
  Car,
  CheckCircle2,
  ChevronDown,
  Flame,
  Gauge,
  GitCompare,
  Info,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useVehicle } from '../context/VehicleContext';
import { evGuardianApi } from '../services/api';
import {
  CHART_AXIS_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
} from '../theme/tokens';
import {
  computeRiskAndFaultAnalytics,
  computeStats,
  computeThermalMetrics,
  filterHistoryRecords,
  fmt,
  formatShortLabel,
  generateAnalyticsInsights,
  toNumber,
} from '../utils/analyticsHelpers';

const BATTERY_TABS = [
  {
    id: 'soh',
    label: 'Battery Health (SOH)',
    field: 'Battery_SOH',
    unit: '%',
    decimals: 1,
    description: 'Estimated battery capacity health over time relative to reference capacity.',
  },
  {
    id: 'soc',
    label: 'Battery Charge (SOC)',
    field: 'Battery_SOC',
    unit: '%',
    decimals: 1,
    description: 'Recorded battery charge percentage across selected timestamps.',
  },
  {
    id: 'temp',
    label: 'Battery Temperature',
    field: 'Battery_Temperature',
    unit: '°C',
    decimals: 1,
    refLine: 40,
    refLabel: '40 °C normal limit',
    description: 'Recorded battery pack temperature with the 40 °C normal reference limit.',
  },
  {
    id: 'capacity',
    label: 'Battery Capacity (Wh)',
    field: 'Battery_Current_Capacity_Wh',
    unit: ' Wh',
    decimals: 0,
    description: 'Recorded current estimated capacity compared with design reference capacity.',
  },
];

const DRIVING_TABS = [
  {
    id: 'speed',
    label: 'Vehicle Speed',
    field: 'Vehicle_Speed',
    unit: ' km/h',
    decimals: 1,
    description: 'Recorded driving speed across selected timestamps.',
  },
  {
    id: 'accel',
    label: 'Acceleration',
    field: 'Acceleration',
    unit: ' m/s²',
    decimals: 2,
    description: 'Recorded longitudinal acceleration and deceleration readings.',
  },
  {
    id: 'distance',
    label: 'Distance Travelled',
    field: 'Distance_Travelled',
    unit: ' km',
    decimals: 1,
    description: 'Recorded trip segment distance per entry.',
  },
  {
    id: 'range',
    label: 'Estimated Range',
    field: 'Estimated_Range',
    unit: ' km',
    decimals: 1,
    description: 'Estimated remaining driving range recorded at each timestamp.',
  },
];

const RISK_NUMERIC_LABELS = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

const INSIGHT_STYLES = {
  positive: {
    surface: 'bg-[#DCEFE1]/70 border-[#C6E0CC]',
    badge: 'bg-white text-[#16834A]',
  },
  warning: {
    surface: 'bg-[#FEF7E6] border-[#E9A11B]/35',
    badge: 'bg-[#FEF3C7] text-[#8A5800]',
  },
  critical: {
    surface: 'bg-[#FDECEC] border-[#DC4545]/35',
    badge: 'bg-[#FEE2E2] text-[#991B1B]',
  },
  neutral: {
    surface: 'bg-[#EDF4EE] border-[#D6E3D8]',
    badge: 'bg-white text-[#193326]',
  },
};

export const AnalyticsView = () => {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    vehiclesList,
    vehicleData,
    isLoading,
    apiError,
    fetchVehicleDetails,
  } = useVehicle();

  // Historical filters preserved across chart tab changes
  const [recordFilter, setRecordFilter] = useState('all'); // '10' | '25' | 'all'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Section-level single-axis chart tabs
  const [batteryTab, setBatteryTab] = useState('soh');
  const [drivingTab, setDrivingTab] = useState('speed');
  const [thermalTab, setThermalTab] = useState('battery'); // 'battery' | 'motor'

  // Optional vehicle comparison state
  const [compareVehicleId, setCompareVehicleId] = useState('');
  const [compareVehicleData, setCompareVehicleData] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState(null);

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const history = Array.isArray(vehicleData?.history) ? vehicleData.history : [];
  const mlPredictions = vehicleData?.ml_predictions || null;

  const vehicleTitle = summary?.id || latest?.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest?.Vehicle_Type || 'Electric Vehicle';

  // Reset date range filters when switching selected vehicle
  useEffect(() => {
    setStartDate('');
    setEndDate('');
    if (compareVehicleId === selectedVehicleId) {
      setCompareVehicleId('');
      setCompareVehicleData(null);
    }
  }, [selectedVehicleId, compareVehicleId]);

  // Fetch comparison vehicle only when selected
  useEffect(() => {
    let active = true;
    if (!compareVehicleId) {
      setCompareVehicleData(null);
      setCompareError(null);
      return;
    }
    setCompareLoading(true);
    setCompareError(null);
    evGuardianApi
      .getVehicle(compareVehicleId)
      .then((res) => {
        if (!active) return;
        if (res?.success) {
          setCompareVehicleData(res);
        } else {
          setCompareError(res?.error || 'Unable to load comparison vehicle.');
          setCompareVehicleData(null);
        }
      })
      .catch((err) => {
        if (active) {
          setCompareError(err?.message || 'Comparison request failed.');
          setCompareVehicleData(null);
        }
      })
      .finally(() => {
        if (active) setCompareLoading(false);
      });

    return () => {
      active = false;
    };
  }, [compareVehicleId]);

  const dateBounds = useMemo(() => {
    if (!history.length) return { min: '', max: '' };
    const dates = history
      .map((r) => (r?.Timestamp ? String(r.Timestamp).slice(0, 10) : ''))
      .filter(Boolean)
      .sort();
    return {
      min: dates[0] || '',
      max: dates[dates.length - 1] || '',
    };
  }, [history]);

  const filteredRecords = useMemo(
    () => filterHistoryRecords(history, recordFilter, startDate, endDate),
    [history, recordFilter, startDate, endDate]
  );

  // Core statistics across filtered records
  const sohStats = useMemo(() => computeStats(filteredRecords, 'Battery_SOH'), [filteredRecords]);
  const energyStats = useMemo(
    () => computeStats(filteredRecords, 'Energy_Consumption_Wh_per_km'),
    [filteredRecords]
  );
  const speedStats = useMemo(() => computeStats(filteredRecords, 'Vehicle_Speed'), [filteredRecords]);
  const accelStats = useMemo(() => computeStats(filteredRecords, 'Acceleration'), [filteredRecords]);
  const distanceStats = useMemo(
    () => computeStats(filteredRecords, 'Distance_Travelled'),
    [filteredRecords]
  );
  const rangeStats = useMemo(() => computeStats(filteredRecords, 'Estimated_Range'), [filteredRecords]);
  const capacityStats = useMemo(
    () => computeStats(filteredRecords, 'Battery_Current_Capacity_Wh'),
    [filteredRecords]
  );
  const designCapacityNum = toNumber(latest?.Battery_Design_Capacity_Wh);

  const thermal = useMemo(() => computeThermalMetrics(filteredRecords), [filteredRecords]);
  const riskAnalytics = useMemo(
    () => computeRiskAndFaultAnalytics(filteredRecords),
    [filteredRecords]
  );
  const insights = useMemo(
    () => generateAnalyticsInsights(filteredRecords),
    [filteredRecords]
  );

  // Chart series builders
  const activeBatteryTab =
    BATTERY_TABS.find((t) => t.id === batteryTab) || BATTERY_TABS[0];
  const batteryChartData = useMemo(() => {
    return filteredRecords
      .map((row, idx) => {
        const v = toNumber(row?.[activeBatteryTab.field]);
        if (v === null) return null;
        return {
          label: formatShortLabel(row?.Timestamp, idx),
          fullTimestamp: row?.Timestamp || `Record #${idx + 1}`,
          value: Number(v.toFixed(activeBatteryTab.decimals)),
        };
      })
      .filter(Boolean);
  }, [filteredRecords, activeBatteryTab]);

  const energyChartData = useMemo(() => {
    return filteredRecords
      .map((row, idx) => {
        const v = toNumber(row?.Energy_Consumption_Wh_per_km);
        if (v === null) return null;
        return {
          label: formatShortLabel(row?.Timestamp, idx),
          fullTimestamp: row?.Timestamp || `Record #${idx + 1}`,
          value: Number(v.toFixed(1)),
        };
      })
      .filter(Boolean);
  }, [filteredRecords]);

  const activeDrivingTab =
    DRIVING_TABS.find((t) => t.id === drivingTab) || DRIVING_TABS[0];
  const drivingChartData = useMemo(() => {
    return filteredRecords
      .map((row, idx) => {
        const v = toNumber(row?.[activeDrivingTab.field]);
        if (v === null) return null;
        return {
          label: formatShortLabel(row?.Timestamp, idx),
          fullTimestamp: row?.Timestamp || `Record #${idx + 1}`,
          value: Number(v.toFixed(activeDrivingTab.decimals)),
        };
      })
      .filter(Boolean);
  }, [filteredRecords, activeDrivingTab]);

  const thermalChartData = useMemo(() => {
    const field = thermalTab === 'motor' ? 'Motor_Temperature' : 'Battery_Temperature';
    return filteredRecords
      .map((row, idx) => {
        const v = toNumber(row?.[field]);
        if (v === null) return null;
        return {
          label: formatShortLabel(row?.Timestamp, idx),
          fullTimestamp: row?.Timestamp || `Record #${idx + 1}`,
          value: Number(v.toFixed(1)),
        };
      })
      .filter(Boolean);
  }, [filteredRecords, thermalTab]);

  // Comparison vehicle aligned metrics
  const comparisonSummary = useMemo(() => {
    if (!compareVehicleData?.latest) return null;
    const compHistory = Array.isArray(compareVehicleData.history)
      ? compareVehicleData.history
      : [];
    const compFiltered = filterHistoryRecords(compHistory, recordFilter, startDate, endDate);
    const compEnergy = computeStats(compFiltered, 'Energy_Consumption_Wh_per_km');
    const compLatest = compareVehicleData.latest;
    const compType = compLatest.Vehicle_Type || compareVehicleData.summary?.type || 'Electric Vehicle';

    return {
      id: compareVehicleData.vehicle_id || compLatest.Vehicle_ID,
      type: compType,
      recordCount: compFiltered.length,
      soh: toNumber(compLatest.Battery_SOH),
      avgEnergy: compEnergy.mean,
      healthScore: toNumber(compLatest.Vehicle_Health_Score),
      range: toNumber(compLatest.Estimated_Range),
      typeMismatch: compType !== vehicleType,
      countMismatch: Math.abs(compFiltered.length - filteredRecords.length) > 5,
    };
  }, [compareVehicleData, recordFilter, startDate, endDate, vehicleType, filteredRecords.length]);

  const overviewCards = [
    {
      label: 'Latest Vehicle Health Score',
      value: fmt(latest?.Vehicle_Health_Score, 1),
      unit: '/ 100',
      tag: 'Latest Record',
    },
    {
      label: 'Latest Battery Health (SOH)',
      value: fmt(latest?.Battery_SOH, 1),
      unit: '%',
      tag: 'Latest Record',
    },
    {
      label: 'Average Energy Consumption',
      value: fmt(energyStats.mean, 1),
      unit: 'Wh/km',
      tag: energyStats.count > 0 ? `Avg (${energyStats.count} records)` : 'Unavailable',
    },
    {
      label: 'Average Vehicle Speed',
      value: fmt(speedStats.mean, 1),
      unit: 'km/h',
      tag: speedStats.count > 0 ? `Avg (${speedStats.count} records)` : 'Unavailable',
    },
    {
      label: 'Average Battery Temperature',
      value: fmt(thermal.battStats.mean, 1),
      unit: '°C',
      tag: thermal.battStats.count > 0 ? `Avg (${thermal.battStats.count} records)` : 'Unavailable',
    },
    {
      label: 'Latest Estimated Range',
      value: fmt(latest?.Estimated_Range, 1),
      unit: 'km',
      tag: 'Latest Record',
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Section 1: Page Header, Vehicle Selection & Historical Filters ── */}
      <section
        aria-labelledby="vehicle-analytics-heading"
        className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                id="vehicle-analytics-heading"
                className="text-2xl font-bold text-[#193326] tracking-tight"
              >
                Vehicle Analytics
              </h1>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#DCEFE1] text-[#16834A]">
                <TrendingUp className="w-3.5 h-3.5" />
                {history.length > 0
                  ? `${history.length} Historical Records`
                  : 'No Historical Records'}
              </span>
            </div>

            <p className="text-sm text-[#68776D] mt-1">
              Understand your vehicle&apos;s historical performance, battery health, and driving efficiency.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#68776D]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#193326]">
                <Car className="w-4 h-4 text-[#16834A]" />
                {vehicleTitle}
                <span className="font-normal text-[#68776D]">• {vehicleType}</span>
              </span>
              {dateBounds.min && dateBounds.max && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#68776D]" />
                  Data span: {dateBounds.min} to {dateBounds.max}
                </span>
              )}
            </div>
          </div>

          {/* Shared Vehicle Selector */}
          <div className="w-full lg:w-auto lg:min-w-[290px] shrink-0 rounded-xl bg-[#EDF4EE] p-3">
            <label
              htmlFor="analytics-vehicle-selector"
              className="block text-xs font-semibold text-[#193326] mb-1.5"
            >
              Selected Vehicle
            </label>
            {vehiclesList.length > 0 ? (
              <div className="relative">
                <select
                  id="analytics-vehicle-selector"
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  disabled={isLoading}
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
        </div>

        {/* Historical Filters Bar */}
        <div className="pt-4 border-t border-[#D6E3D8] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#193326] mr-1">
              Record Window:
            </span>
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#EDF4EE] p-1">
              {[
                { id: '10', label: 'Last 10 records' },
                { id: '25', label: 'Last 25 records' },
                { id: 'all', label: 'All available records' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRecordFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    recordFilter === opt.id
                      ? 'bg-[#16834A] text-white'
                      : 'text-[#193326] hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#68776D] ml-1">
              Showing <strong className="text-[#193326]">{filteredRecords.length}</strong> of {history.length} records
            </span>
          </div>

          {dateBounds.min && dateBounds.max && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="text-[#68776D] font-medium flex items-center gap-1.5">
                From
                <input
                  type="date"
                  value={startDate}
                  min={dateBounds.min}
                  max={endDate || dateBounds.max}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#EDF4EE] border border-[#D6E3D8] text-[#193326] font-medium"
                />
              </label>
              <label className="text-[#68776D] font-medium flex items-center gap-1.5">
                To
                <input
                  type="date"
                  value={endDate}
                  min={startDate || dateBounds.min}
                  max={dateBounds.max}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#EDF4EE] border border-[#D6E3D8] text-[#193326] font-medium"
                />
              </label>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#DCEFE1] text-[#193326] font-semibold cursor-pointer hover:bg-[#C6E0CC]"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Error / Loading / Empty states */}
      {apiError && !latest ? (
        <section className="rounded-2xl bg-[#FDECEC] border border-[#DC4545]/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DC4545] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#991B1B]">
                Unable to load vehicle analytics
              </h2>
              <p className="text-sm text-[#991B1B]/90 mt-0.5">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchVehicleDetails(selectedVehicleId)}
            className="px-4 py-2 rounded-xl bg-[#DC4545] text-white text-sm font-semibold hover:bg-[#B91C1C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </section>
      ) : isLoading && !latest ? (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <RefreshCw className="w-6 h-6 text-[#16834A] animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-[#193326]">
            Loading historical vehicle analytics for {vehicleTitle}...
          </p>
        </section>
      ) : history.length === 0 ? (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <Info className="w-6 h-6 text-[#68776D] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#193326]">
            Historical analytics unavailable
          </h2>
          <p className="text-sm text-[#68776D] mt-1">
            No historical records are available for {vehicleTitle}. Try selecting another vehicle above.
          </p>
        </section>
      ) : filteredRecords.length === 0 ? (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <Info className="w-6 h-6 text-[#68776D] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#193326]">
            No records match the selected date filter
          </h2>
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setRecordFilter('all');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-[#16834A] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <>
          {/* ── Section 2: Analytics Overview (Latest vs Historical Averages) ── */}
          <section aria-labelledby="analytics-overview-heading" className="space-y-3">
            <div>
              <h2 id="analytics-overview-heading" className="text-lg font-bold text-[#193326]">
                Analytics Overview
              </h2>
              <p className="text-sm text-[#68776D]">
                Latest readings paired with historical averages across the selected record window.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {overviewCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#68776D]">
                      {card.label}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#193326] shrink-0">
                      {card.tag}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-[#193326] tabular-nums">
                      {card.value ?? 'Unavailable'}
                    </span>
                    {card.value !== null && (
                      <span className="text-sm font-semibold text-[#68776D]">
                        {card.unit}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Section 3: Battery Health Trends ── */}
          <section
            aria-labelledby="battery-trends-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BatteryCharging className="w-5 h-5 text-[#16834A]" />
                <div>
                  <h2 id="battery-trends-heading" className="text-lg font-bold text-[#193326]">
                    Battery Health Trends
                  </h2>
                  <p className="text-sm text-[#68776D]">
                    Historical SOH, SOC, battery temperature, and estimated capacity across {filteredRecords.length} records.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] px-3.5 py-2 text-xs text-[#193326]">
                <strong>SOC</strong> = current battery charge &nbsp;|&nbsp; <strong>SOH</strong> = estimated battery health
              </div>
            </div>

            {/* Historical SOH & Capacity summary strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Observed SOH Change ({sohStats.count} records)
                </p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {sohStats.delta !== null
                    ? `${sohStats.delta >= 0 ? '+' : ''}${sohStats.delta.toFixed(2)} percentage points`
                    : 'Insufficient history'}
                </p>
                {sohStats.first !== null && sohStats.last !== null && (
                  <p className="text-xs text-[#68776D] mt-0.5">
                    {sohStats.first.toFixed(1)}% start → {sohStats.last.toFixed(1)}% latest
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Observed Estimated Capacity Change
                </p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {capacityStats.delta !== null
                    ? `${capacityStats.delta >= 0 ? '+' : ''}${Math.round(capacityStats.delta)} Wh`
                    : 'Unavailable'}
                </p>
                {capacityStats.first !== null && capacityStats.last !== null && (
                  <p className="text-xs text-[#68776D] mt-0.5">
                    {(capacityStats.first / 1000).toFixed(2)} kWh → {(capacityStats.last / 1000).toFixed(2)} kWh
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Reference Design Capacity
                </p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {designCapacityNum !== null
                    ? `${(designCapacityNum / 1000).toFixed(2)} kWh (${Math.round(designCapacityNum)} Wh)`
                    : 'Unavailable'}
                </p>
                <p className="text-xs text-[#68776D] mt-0.5">
                  Nominal pack rating from dataset
                </p>
              </div>
            </div>

            {/* Battery chart selector */}
            <div className="flex flex-wrap gap-2">
              {BATTERY_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBatteryTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    batteryTab === t.id
                      ? 'bg-[#DCEFE1] border-[#16834A]/40 text-[#193326]'
                      : 'bg-[#EDF4EE] border-[#D6E3D8] text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {batteryChartData.length > 0 ? (
              <div>
                <p className="text-xs text-[#68776D] mb-3">{activeBatteryTab.description}</p>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={batteryChartData}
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
                        tickFormatter={(v) => `${v}${activeBatteryTab.unit}`}
                        width={68}
                        domain={['auto', 'auto']}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        formatter={(value) => [
                          `${value}${activeBatteryTab.unit}`,
                          activeBatteryTab.label,
                        ]}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullTimestamp || ''
                        }
                      />
                      {activeBatteryTab.refLine && (
                        <ReferenceLine
                          y={activeBatteryTab.refLine}
                          stroke="#E9A11B"
                          strokeDasharray="4 4"
                          label={{
                            value: activeBatteryTab.refLabel,
                            fill: '#8A5800',
                            fontSize: 11,
                            position: 'insideTopRight',
                          }}
                        />
                      )}
                      {batteryTab === 'capacity' && designCapacityNum !== null && (
                        <ReferenceLine
                          y={Math.round(designCapacityNum)}
                          stroke="#68776D"
                          strokeDasharray="4 4"
                          label={{
                            value: `Design (${Math.round(designCapacityNum)} Wh)`,
                            fill: '#68776D',
                            fontSize: 11,
                            position: 'insideTopRight',
                          }}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="value"
                        isAnimationActive={false}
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
              <div className="rounded-xl bg-[#EDF4EE] p-6 text-center text-sm text-[#68776D]">
                Historical data for {activeBatteryTab.label} is unavailable.
              </div>
            )}
          </section>

          {/* ── Section 4: Energy Consumption Analysis ── */}
          <section
            aria-labelledby="energy-analysis-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Zap className="w-5 h-5 text-[#16834A]" />
                <div>
                  <h2 id="energy-analysis-heading" className="text-lg font-bold text-[#193326]">
                    Energy Consumption Analysis
                  </h2>
                  <p className="text-sm text-[#68776D]">
                    Lower Wh/km generally indicates better efficiency under comparable speed, load, and road conditions.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Average Consumption</p>
                <p className="text-xl font-bold text-[#193326] mt-1 tabular-nums">
                  {energyStats.mean !== null ? `${energyStats.mean.toFixed(1)} Wh/km` : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Minimum Observed (Most Efficient)</p>
                <p className="text-xl font-bold text-[#16834A] mt-1 tabular-nums">
                  {energyStats.min !== null ? `${energyStats.min.toFixed(1)} Wh/km` : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Maximum Observed</p>
                <p className="text-xl font-bold text-[#193326] mt-1 tabular-nums">
                  {energyStats.max !== null ? `${energyStats.max.toFixed(1)} Wh/km` : 'Unavailable'}
                </p>
              </div>
            </div>

            {energyChartData.length > 0 ? (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={energyChartData}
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
                      tickFormatter={(v) => `${v} Wh/km`}
                      width={76}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [`${value} Wh/km`, 'Energy Consumption']}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.fullTimestamp || ''
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      isAnimationActive={false}
                      stroke="#16834A"
                      strokeWidth={2.5}
                      dot={{ r: 2.5, fill: '#16834A', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EDF4EE] p-6 text-center text-sm text-[#68776D]">
                Energy consumption records are unavailable.
              </div>
            )}
          </section>

          {/* ── Section 5: Driving Performance ── */}
          <section
            aria-labelledby="driving-performance-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <Gauge className="w-5 h-5 text-[#16834A]" />
              <div>
                <h2 id="driving-performance-heading" className="text-lg font-bold text-[#193326]">
                  Driving Performance
                </h2>
                <p className="text-sm text-[#68776D]">
                  Historical speed, acceleration, trip distance, and estimated driving range.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Average Speed</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {speedStats.mean !== null ? `${speedStats.mean.toFixed(1)} km/h` : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Avg Recorded Trip Distance</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {distanceStats.mean !== null
                    ? `${distanceStats.mean.toFixed(1)} km`
                    : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Average Acceleration</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {accelStats.mean !== null ? `${accelStats.mean.toFixed(2)} m/s²` : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Average Estimated Range</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {rangeStats.mean !== null ? `${rangeStats.mean.toFixed(1)} km` : 'Unavailable'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {DRIVING_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrivingTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    drivingTab === t.id
                      ? 'bg-[#DCEFE1] border-[#16834A]/40 text-[#193326]'
                      : 'bg-[#EDF4EE] border-[#D6E3D8] text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drivingChartData.length > 0 ? (
              <div>
                <p className="text-xs text-[#68776D] mb-3">{activeDrivingTab.description}</p>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={drivingChartData}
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
                        tickFormatter={(v) => `${v}${activeDrivingTab.unit}`}
                        width={70}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        formatter={(value) => [
                          `${value}${activeDrivingTab.unit}`,
                          activeDrivingTab.label,
                        ]}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullTimestamp || ''
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        isAnimationActive={false}
                        stroke="#16834A"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#16834A', strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EDF4EE] p-6 text-center text-sm text-[#68776D]">
                Historical data for {activeDrivingTab.label} is unavailable.
              </div>
            )}
          </section>

          {/* ── Section 6: Thermal Performance ── */}
          <section
            aria-labelledby="thermal-performance-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Flame className="w-5 h-5 text-[#16834A]" />
                <div>
                  <h2 id="thermal-performance-heading" className="text-lg font-bold text-[#193326]">
                    Thermal Performance
                  </h2>
                  <p className="text-sm text-[#68776D]">
                    Elevated temperature readings highlight thermal workload and do not automatically indicate a mechanical fault.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Avg Battery Temp</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {thermal.battStats.mean !== null
                    ? `${thermal.battStats.mean.toFixed(1)} °C`
                    : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Peak Battery Temp</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {thermal.battStats.max !== null
                    ? `${thermal.battStats.max.toFixed(1)} °C`
                    : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Battery Exceedances (&gt; 40 °C)</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {thermal.battAbove40} of {thermal.battStats.count} records
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5">
                <p className="text-xs font-semibold text-[#68776D]">Avg / Peak Motor Temp</p>
                <p className="text-lg font-bold text-[#193326] mt-1 tabular-nums">
                  {thermal.motorStats.mean !== null
                    ? `${thermal.motorStats.mean.toFixed(1)} / ${thermal.motorStats.max.toFixed(1)} °C`
                    : 'Unavailable'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'battery', label: 'Battery Temperature (°C)' },
                { id: 'motor', label: 'Motor Temperature (°C)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setThermalTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    thermalTab === tab.id
                      ? 'bg-[#DCEFE1] border-[#16834A]/40 text-[#193326]'
                      : 'bg-[#EDF4EE] border-[#D6E3D8] text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {thermalChartData.length > 0 ? (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={thermalChartData}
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
                      tickFormatter={(v) => `${v} °C`}
                      width={62}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [
                        `${value} °C`,
                        thermalTab === 'motor' ? 'Motor Temp' : 'Battery Temp',
                      ]}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.fullTimestamp || ''
                      }
                    />
                    <ReferenceLine
                      y={thermalTab === 'motor' ? 65 : 40}
                      stroke="#E9A11B"
                      strokeDasharray="4 4"
                      label={{
                        value: thermalTab === 'motor' ? '65 °C elevated limit' : '40 °C normal limit',
                        fill: '#8A5800',
                        fontSize: 11,
                        position: 'insideTopRight',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      isAnimationActive={false}
                      stroke="#16834A"
                      strokeWidth={2.5}
                      dot={{ r: 2.5, fill: '#16834A', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-xl bg-[#EDF4EE] p-6 text-center text-sm text-[#68776D]">
                Temperature records are unavailable.
              </div>
            )}
          </section>

          {/* ── Section 7: Historical Failure Risk ── */}
          <section
            aria-labelledby="historical-risk-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#16834A]" />
              <div>
                <h2 id="historical-risk-heading" className="text-lg font-bold text-[#193326]">
                  Historical Failure Risk
                </h2>
                <p className="text-sm text-[#68776D]">
                  Clearly separates recorded 3-tier risk history, dataset fault labels, and the latest Isolation Forest anomaly check.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 1. Recorded 3-tier Risk Distribution */}
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4 space-y-3">
                <p className="text-xs font-bold text-[#193326]">
                  1. Historical Failure Risk Tiers (Dataset)
                </p>
                <div className="space-y-2">
                  {[
                    { key: 'Low', color: 'bg-[#16834A]', badge: 'bg-[#DCEFE1] text-[#16834A]' },
                    { key: 'Medium', color: 'bg-[#E9A11B]', badge: 'bg-[#FEF3C7] text-[#8A5800]' },
                    { key: 'High', color: 'bg-[#DC4545]', badge: 'bg-[#FEE2E2] text-[#991B1B]' },
                  ].map((tier) => {
                    const count = riskAnalytics.riskCounts[tier.key];
                    const pct =
                      riskAnalytics.validRiskTotal > 0
                        ? (count / riskAnalytics.validRiskTotal) * 100
                        : 0;
                    return (
                      <div key={tier.key}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className={`px-2 py-0.5 rounded-full font-semibold ${tier.badge}`}>
                            {tier.key} Risk
                          </span>
                          <span className="font-semibold text-[#193326] tabular-nums">
                            {count} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white overflow-hidden">
                          <div className={`h-full ${tier.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Recorded Dataset Fault Labels */}
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4 space-y-2.5">
                <p className="text-xs font-bold text-[#193326]">
                  2. Recorded Fault Category Labels (Dataset)
                </p>
                <p className="text-[11px] text-[#68776D]">
                  Historical dataset labels only; the live XGBoost classifier predicts Low / Medium / High risk rather than individual fault types.
                </p>
                <div className="space-y-1.5 pt-1">
                  {riskAnalytics.faultDistribution.map((f) => (
                    <div
                      key={f.name}
                      className="flex items-center justify-between text-xs bg-white rounded-lg px-3 py-1.5 border border-[#D6E3D8]"
                    >
                      <span className="font-semibold text-[#193326]">{f.name}</span>
                      <span className="text-[#68776D] tabular-nums">
                        {f.count} ({f.percentage.toFixed(1)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Live ML & Isolation Forest Anomaly Check */}
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4 space-y-2.5">
                <p className="text-xs font-bold text-[#193326]">
                  3. Latest ML Risk &amp; Anomaly Snapshot
                </p>
                <div className="rounded-lg bg-white border border-[#D6E3D8] p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#68776D]">XGBoost Failure Risk:</span>
                    <strong className="text-[#193326]">
                      {mlPredictions?.failure_risk || 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#68776D]">Isolation Forest Anomaly:</span>
                    <strong className="text-[#193326]">
                      {mlPredictions?.is_anomaly === true
                        ? 'Unusual Pattern Detected'
                        : mlPredictions?.is_anomaly === false
                        ? 'Normal Pattern'
                        : 'Unavailable'}
                    </strong>
                  </div>
                  {mlPredictions?.anomaly_score != null && (
                    <div className="flex justify-between">
                      <span className="text-[#68776D]">Anomaly Score:</span>
                      <strong className="text-[#193326]">
                        {Number(mlPredictions.anomaly_score).toFixed(4)}
                      </strong>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-[#68776D] leading-relaxed">
                  Note: Isolation Forest runs on the latest reading via the backend API; per-row historical anomaly scores are not stored in the CSV history.
                </p>
              </div>
            </div>

            {/* Risk Changes Over Time Chart */}
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={riskAnalytics.timeline}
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
                    domain={[1, 3]}
                    ticks={[1, 2, 3]}
                    tickFormatter={(v) => RISK_NUMERIC_LABELS[v] || ''}
                    stroke={CHART_AXIS_COLOR}
                    tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }}
                    width={62}
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value) => [
                      `${RISK_NUMERIC_LABELS[value] || value} Risk`,
                      'Recorded Risk Tier',
                    ]}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload;
                      return row ? `${row.timestamp} • Label: ${row.faultLabel}` : '';
                    }}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="riskLevel"
                    isAnimationActive={false}
                    stroke="#16834A"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#16834A', strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* ── Section 8: Optional Vehicle Comparison ── */}
          {vehiclesList.length > 1 && (
            <section
              aria-labelledby="vehicle-comparison-heading"
              className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <GitCompare className="w-5 h-5 text-[#16834A]" />
                  <div>
                    <h2 id="vehicle-comparison-heading" className="text-lg font-bold text-[#193326]">
                      Optional Vehicle Comparison
                    </h2>
                    <p className="text-sm text-[#68776D]">
                      Compare {vehicleTitle} against another vehicle over the same selected record window.
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-[270px]">
                  <select
                    aria-label="Select vehicle to compare"
                    value={compareVehicleId}
                    onChange={(e) => setCompareVehicleId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] text-xs font-semibold text-[#193326] focus:outline-none focus:border-[#16834A]"
                  >
                    <option value="">None (Select vehicle to compare)</option>
                    {vehiclesList
                      .filter((v) => v.id !== vehicleTitle)
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.id} — {v.type}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {compareLoading && (
                <p className="text-xs text-[#68776D] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#16834A]" />
                  Loading comparison vehicle data...
                </p>
              )}

              {compareError && (
                <p className="text-xs text-[#991B1B] bg-[#FDECEC] px-3 py-2 rounded-lg">
                  {compareError}
                </p>
              )}

              {comparisonSummary && (
                <div className="space-y-3">
                  {(comparisonSummary.typeMismatch || comparisonSummary.countMismatch) && (
                    <div className="rounded-xl bg-[#FEF7E6] border border-[#E9A11B]/35 px-3.5 py-2.5 text-xs text-[#8A5800]">
                      Comparison note:{' '}
                      {comparisonSummary.typeMismatch
                        ? `Comparing a ${vehicleType} (${vehicleTitle}) with a ${comparisonSummary.type} (${comparisonSummary.id}); typical energy consumption and range differ by vehicle class.`
                        : `Available record counts differ (${filteredRecords.length} vs ${comparisonSummary.recordCount}).`}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#D6E3D8] text-left text-xs text-[#68776D]">
                          <th className="py-2.5 pr-4 font-semibold">Metric</th>
                          <th className="py-2.5 px-4 font-semibold text-[#193326]">
                            {vehicleTitle} ({vehicleType})
                          </th>
                          <th className="py-2.5 pl-4 font-semibold text-[#193326]">
                            {comparisonSummary.id} ({comparisonSummary.type})
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5EFE7]">
                        <tr>
                          <td className="py-2.5 pr-4 text-xs text-[#68776D]">Latest Battery SOH</td>
                          <td className="py-2.5 px-4 font-semibold text-[#193326]">
                            {fmt(latest?.Battery_SOH, 1) ?? 'Unavailable'}%
                          </td>
                          <td className="py-2.5 pl-4 font-semibold text-[#193326]">
                            {fmt(comparisonSummary.soh, 1) ?? 'Unavailable'}%
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 text-xs text-[#68776D]">
                            Avg Energy Consumption ({recordFilter === 'all' ? 'All' : `Last ${recordFilter}`})
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-[#193326]">
                            {fmt(energyStats.mean, 1) ?? 'Unavailable'} Wh/km
                          </td>
                          <td className="py-2.5 pl-4 font-semibold text-[#193326]">
                            {fmt(comparisonSummary.avgEnergy, 1) ?? 'Unavailable'} Wh/km
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 text-xs text-[#68776D]">Latest Vehicle Health Score</td>
                          <td className="py-2.5 px-4 font-semibold text-[#193326]">
                            {fmt(latest?.Vehicle_Health_Score, 1) ?? 'Unavailable'} / 100
                          </td>
                          <td className="py-2.5 pl-4 font-semibold text-[#193326]">
                            {fmt(comparisonSummary.healthScore, 1) ?? 'Unavailable'} / 100
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-4 text-xs text-[#68776D]">Latest Estimated Range</td>
                          <td className="py-2.5 px-4 font-semibold text-[#193326]">
                            {fmt(latest?.Estimated_Range, 1) ?? 'Unavailable'} km
                          </td>
                          <td className="py-2.5 pl-4 font-semibold text-[#193326]">
                            {fmt(comparisonSummary.range, 1) ?? 'Unavailable'} km
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ── Section 9: Vehicle Performance Insights ── */}
          <section
            aria-labelledby="vehicle-insights-heading"
            className="rounded-2xl bg-[#DCEFE1]/65 border border-[#C6E0CC] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-[#16834A]" />
              <div>
                <h2 id="vehicle-insights-heading" className="text-lg font-bold text-[#193326]">
                  Vehicle Performance Insights
                </h2>
                <p className="text-sm text-[#68776D]">
                  Deterministic observations computed directly from {vehicleTitle}&apos;s {filteredRecords.length} selected records.
                </p>
              </div>
            </div>

            {insights.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {insights.map((ins) => {
                  const st = INSIGHT_STYLES[ins.tone] || INSIGHT_STYLES.neutral;
                  return (
                    <div
                      key={ins.id}
                      className={`rounded-xl border p-4 space-y-2 ${st.surface}`}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${st.badge}`}
                      >
                        {ins.tone === 'positive' && <CheckCircle2 className="w-3 h-3" />}
                        {ins.category}
                      </span>
                      <p className="text-sm text-[#193326] leading-relaxed">{ins.text}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#68776D]">
                Insufficient historical data to compute insights for the selected filter.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default AnalyticsView;
