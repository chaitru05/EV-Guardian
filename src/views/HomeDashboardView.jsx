import React, { useMemo } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { DashboardKpiCard } from '../components/dashboard/DashboardKpiCard';
import { HealthTrendChart } from '../components/dashboard/HealthTrendChart';
import { EV_THEME } from '../theme/tokens';
import {
  Battery,
  BatteryCharging,
  Navigation,
  Thermometer,
  Gauge,
  Zap,
  MapPin,
  TrendingUp,
  Cpu,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Car,
  Clock,
  Wifi,
  WifiOff,
  Lightbulb
} from 'lucide-react';

function formatNumber(val, decimals = 1) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return null;
  }
  return Number(val).toFixed(decimals);
}

function getHealthStatusInfo(healthScore) {
  if (healthScore === null || healthScore === undefined || Number.isNaN(Number(healthScore))) {
    return {
      label: 'Unavailable',
      tone: 'neutral',
      stroke: EV_THEME.textSecondary,
      badge: 'bg-white text-[#68776D]'
    };
  }
  const score = Number(healthScore);
  if (score < 60) {
    return {
      label: 'Critical',
      tone: 'critical',
      stroke: EV_THEME.critical,
      badge: 'bg-[#FEE2E2] text-[#991B1B]'
    };
  }
  if (score < 85) {
    return {
      label: 'Needs Attention',
      tone: 'warning',
      stroke: EV_THEME.warning,
      badge: 'bg-[#FEF3C7] text-[#8A5800]'
    };
  }
  return {
    label: 'Healthy',
    tone: 'healthy',
    stroke: EV_THEME.primaryGreen,
    badge: 'bg-white text-[#193326]'
  };
}

function getRiskStyle(riskLevel) {
  const normalized = (riskLevel || '').toLowerCase();
  if (normalized === 'high') {
    return {
      label: 'High Risk',
      badge: 'bg-[#FEE2E2] text-[#991B1B]',
      icon: AlertOctagon,
      iconColor: 'text-[#DC4545]'
    };
  }
  if (normalized === 'medium') {
    return {
      label: 'Medium Risk',
      badge: 'bg-[#FEF3C7] text-[#8A5800]',
      icon: AlertTriangle,
      iconColor: 'text-[#E9A11B]'
    };
  }
  return {
    label: 'Low Risk',
    badge: 'bg-[#E4F0E6] text-[#193326]',
    icon: CheckCircle2,
    iconColor: 'text-[#16834A]'
  };
}

function buildHealthExplanation(healthScore, healthLabel, failureRisk, predictedFailure, preventiveMeasure) {
  const scoreText = healthScore !== null ? `${healthScore.toFixed(1)}/100` : 'unavailable';
  const riskLower = (failureRisk || 'Low').toLowerCase();
  const hasSpecificIssue = predictedFailure && predictedFailure !== 'No Failure';

  if (healthLabel === 'Healthy' && (riskLower === 'high' || riskLower === 'medium')) {
    return `Current vehicle health is good (${scoreText}), while predictive monitoring indicates a ${riskLower} failure risk${hasSpecificIssue ? ` (${predictedFailure})` : ''}. ${preventiveMeasure || 'A preventive check is recommended.'}`;
  }
  if (healthLabel === 'Needs Attention' && riskLower === 'high') {
    return `Overall health score is ${scoreText} (Needs Attention), and predictive diagnostics flag a high failure risk${hasSpecificIssue ? ` (${predictedFailure})` : ''}. ${preventiveMeasure || 'Schedule a diagnostic inspection soon.'}`;
  }
  if (healthLabel === 'Critical') {
    return `Overall vehicle health is critical (${scoreText})${hasSpecificIssue ? ` with ${predictedFailure} flagged` : ''}. ${preventiveMeasure || 'Immediate service inspection is recommended.'}`;
  }
  if (riskLower === 'medium') {
    return `Vehicle health is ${scoreText} (${healthLabel}) with a moderate predicted risk. ${preventiveMeasure || 'Schedule routine inspection.'}`;
  }
  return `Your vehicle is operating normally (${scoreText}) with low predicted failure risk. ${preventiveMeasure || 'Routine monitoring is sufficient.'}`;
}

export const HomeDashboardView = ({ onNavigate }) => {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    vehiclesList,
    vehicleData,
    notifications,
    recommendationsList,
    isLoading,
    apiError,
    searchError,
    fetchVehicleDetails
  } = useVehicle();

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const mlPredictions = vehicleData?.ml_predictions || null;
  const history = vehicleData?.history || [];

  const activeAlerts = useMemo(() => {
    if (!latest) return [];
    const items = [];

    if (latest.Predicted_Failure && latest.Predicted_Failure !== 'No Failure') {
      items.push({
        id: 'alert-predicted-failure',
        severity: latest.Failure_Risk === 'High' ? 'Critical' : 'Warning',
        tone: latest.Failure_Risk === 'High' ? 'critical' : 'warning',
        title: `Possible issue detected: ${latest.Predicted_Failure}`,
        description: latest.Preventive_Measure || 'Schedule a service inspection to verify affected components.',
        targetTab: 'prediction'
      });
    }

    if (latest.Failure_Risk === 'High' || latest.Failure_Risk === 'Medium') {
      items.push({
        id: 'alert-failure-risk',
        severity: latest.Failure_Risk === 'High' ? 'Critical' : 'Warning',
        tone: latest.Failure_Risk === 'High' ? 'critical' : 'warning',
        title: latest.Failure_Risk === 'High' ? 'High failure risk detected' : 'Elevated failure risk detected',
        description: latest.Preventive_Measure || 'Battery and powertrain inspection is recommended.',
        targetTab: 'prediction'
      });
    }

    if (latest.Battery_Temperature != null && Number(latest.Battery_Temperature) > 40) {
      const tempVal = Number(latest.Battery_Temperature).toFixed(1);
      const isSevere = Number(latest.Battery_Temperature) > 50;
      items.push({
        id: 'alert-temp',
        severity: isSevere ? 'Critical' : 'Warning',
        tone: isSevere ? 'critical' : 'warning',
        title: 'Battery temperature is above its normal operating range',
        description: `Current pack temperature is ${tempVal}°C. Check battery cooling conditions and avoid fast charging while hot.`,
        targetTab: 'battery'
      });
    }

    if (latest.Battery_SOC != null && Number(latest.Battery_SOC) < 25) {
      items.push({
        id: 'alert-low-soc',
        severity: 'Warning',
        tone: 'warning',
        title: 'Battery charge is running low',
        description: `Current battery charge is ${Number(latest.Battery_SOC).toFixed(1)}%. Plan a charging stop soon.`,
        targetTab: 'battery'
      });
    }

    if (latest.Battery_Cell_Imbalance != null && Number(latest.Battery_Cell_Imbalance) > 0.03) {
      const mv = (Number(latest.Battery_Cell_Imbalance) * 1000).toFixed(1);
      items.push({
        id: 'alert-cell-imbalance',
        severity: 'Warning',
        tone: 'warning',
        title: 'Uneven battery cell balance noticed',
        description: `Cell voltage difference is ${mv} mV. A full slow charge cycle can help balance the pack.`,
        targetTab: 'battery'
      });
    }

    return items.slice(0, 3);
  }, [latest]);

  if (isLoading && !vehicleData) {
    return (
      <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-12 flex flex-col items-center justify-center text-center min-h-[50vh]">
        <RefreshCw className="w-8 h-8 text-[#16834A] animate-spin mb-3" />
        <h2 className="text-base font-semibold text-[#193326]">Loading vehicle overview...</h2>
        <p className="text-sm text-[#68776D] mt-1">
          Retrieving the latest health and battery status for {selectedVehicleId}.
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
        <h2 className="text-lg font-semibold text-[#193326]">Unable to load vehicle data</h2>
        <p className="text-sm text-[#68776D] mt-1 max-w-md">
          {apiError}
        </p>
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
        <h2 className="text-lg font-semibold text-[#193326]">No vehicle selected</h2>
        <p className="text-sm text-[#68776D] mt-1 max-w-md">
          {searchError || 'Choose a vehicle from the list below to view its health summary.'}
        </p>
        {vehiclesList.length > 0 && (
          <div className="mt-5 w-full max-w-xs relative">
            <label htmlFor="empty-vehicle-select" className="block text-xs font-semibold text-[#193326] mb-1.5 text-left">
              Selected Vehicle
            </label>
            <div className="relative">
              <select
                id="empty-vehicle-select"
                value=""
                onChange={(e) => {
                  if (e.target.value) setSelectedVehicleId(e.target.value);
                }}
                className="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white border-2 border-[#16834A]/50 text-[#193326] text-sm font-medium focus:outline-none focus:border-[#16834A]"
              >
                <option value="" disabled>
                  Select a vehicle...
                </option>
                {vehiclesList.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} — {v.type}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#193326] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}
      </div>
    );
  }

  const healthScore = latest.Vehicle_Health_Score != null ? Number(latest.Vehicle_Health_Score) : null;
  const healthInfo = getHealthStatusInfo(healthScore);
  const failureRisk = latest.Failure_Risk || 'Low';
  const riskStyle = getRiskStyle(failureRisk);
  const RiskIcon = riskStyle.icon;
  const predictedFailure = latest.Predicted_Failure || 'No Failure';
  const preventiveMeasure = latest.Preventive_Measure || '';

  const healthExplanation = buildHealthExplanation(
    healthScore,
    healthInfo.label,
    failureRisk,
    predictedFailure,
    preventiveMeasure
  );

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    healthScore !== null
      ? ringCircumference - (Math.min(100, Math.max(0, healthScore)) / 100) * ringCircumference
      : ringCircumference;

  const socNum = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;
  const socTone =
    socNum === null ? 'neutral' : socNum < 25 ? 'critical' : socNum < 45 ? 'warning' : 'healthy';
  const socStatus =
    socNum === null ? 'Unavailable' : socNum < 25 ? 'Low Charge' : socNum < 45 ? 'Moderate' : 'Good';

  const rangeNum = latest.Estimated_Range != null ? Number(latest.Estimated_Range) : null;
  const usableKwh =
    latest.Battery_Current_Capacity_Wh != null
      ? (Number(latest.Battery_Current_Capacity_Wh) / 1000).toFixed(1)
      : null;

  const sohNum = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
  const sohTone =
    sohNum === null ? 'neutral' : sohNum >= 85 ? 'healthy' : sohNum >= 75 ? 'warning' : 'critical';
  const sohStatus =
    sohNum === null ? 'Unavailable' : sohNum >= 85 ? 'Healthy' : sohNum >= 75 ? 'Fair' : 'Needs Service';

  const tempNum = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
  const tempTone =
    tempNum === null ? 'neutral' : tempNum > 50 ? 'critical' : tempNum > 40 ? 'warning' : 'healthy';
  const tempStatus =
    tempNum === null ? 'Unavailable' : tempNum > 50 ? 'Overheating' : tempNum > 40 ? 'Above Normal' : 'Normal';

  const speedStr = formatNumber(latest.Vehicle_Speed, 1);
  const distanceStr = formatNumber(latest.Distance_Travelled, 1);
  const accelStr = formatNumber(latest.Acceleration, 2);
  const motorEffStr = formatNumber(latest.Motor_Efficiency, 1);
  const energyRateNum =
    latest.Energy_Consumption_Wh_per_km != null ? Number(latest.Energy_Consumption_Wh_per_km) : null;
  const sessionEnergyKwh =
    energyRateNum !== null && latest.Distance_Travelled != null
      ? ((energyRateNum * Number(latest.Distance_Travelled)) / 1000).toFixed(2)
      : null;

  const vehicleTitle = summary?.id || latest.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest.Vehicle_Type || 'Electric Vehicle';
  const odometerStr =
    latest.Odometer_km != null ? `${Math.round(Number(latest.Odometer_km)).toLocaleString()} km` : null;
  const lastUpdated = latest.Timestamp || summary?.latest_timestamp || 'Unavailable';

  const topRecommendations = (recommendationsList || []).slice(0, 2);
  const unreadAlertsCount = (notifications || []).filter(
    (n) => n.unread && n.category !== 'System'
  ).length;

  return (
    <div className="space-y-6">
      {/* ── Section A: Vehicle Overview (White Feature Card + Soft Green Vehicle Selector) ── */}
      <section
        aria-labelledby="vehicle-overview-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 id="vehicle-overview-heading" className="text-2xl font-bold text-[#193326] tracking-tight">
                Vehicle Overview
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  apiError
                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                    : isLoading
                    ? 'bg-[#FEF3C7] text-[#8A5800]'
                    : 'bg-[#E4F0E6] text-[#193326]'
                }`}
              >
                {apiError ? (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    Connection Issue
                  </>
                ) : (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-[#16834A]" />
                    {isLoading ? 'Updating...' : 'Connected'}
                  </>
                )}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#68776D]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#193326]">
                <Car className="w-4 h-4 text-[#16834A]" />
                {vehicleTitle}
                <span className="font-normal text-[#68776D]">• {vehicleType}</span>
              </span>
              {odometerStr && (
                <span>Odometer: <strong className="font-medium text-[#193326]">{odometerStr}</strong></span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#68776D]" />
                Last updated: {lastUpdated}
              </span>
            </div>
          </div>

          {/* High-visibility Selected Vehicle Dropdown */}
          <div className="w-full lg:w-auto lg:min-w-[290px] shrink-0 rounded-xl bg-[#EDF4EE] p-3">
            <label
              htmlFor="home-vehicle-selector"
              className="block text-xs font-semibold text-[#193326] mb-1.5"
            >
              Selected Vehicle
            </label>
            {vehiclesList.length > 0 ? (
              <div className="relative">
                <select
                  id="home-vehicle-selector"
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

        {apiError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FEE2E2] text-xs text-[#991B1B]">
            <span>Unable to refresh latest telemetry: {apiError}</span>
            <button
              type="button"
              onClick={() => fetchVehicleDetails(selectedVehicleId)}
              className="px-3 py-1.5 rounded-lg bg-[#DC4545] hover:bg-red-600 text-white font-medium"
            >
              Retry
            </button>
          </div>
        )}
      </section>

      {/* ── Section B: Overall Vehicle Health (Light Green Highlighted Feature Card #DCEFE1) ── */}
      <section
        aria-labelledby="overall-health-heading"
        className="rounded-2xl bg-[#DCEFE1] border border-[#C6DEC9] shadow-ev-card p-6 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="11"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke={healthInfo.stroke}
                  strokeWidth="11"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-[#193326] tabular-nums">
                  {healthScore !== null ? healthScore.toFixed(0) : '—'}
                </span>
                <span className="text-xs font-medium text-[#68776D]">out of 100</span>
              </div>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 id="overall-health-heading" className="text-xl font-bold text-[#193326]">
                  Overall Vehicle Health
                </h2>
                <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold ${healthInfo.badge}`}>
                  {healthInfo.label}
                </span>
              </div>

              <p className="text-sm text-[#193326]/85 leading-relaxed">
                {healthExplanation}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-[#193326]/75">
                {latest.Remaining_Useful_Life_Days != null && (
                  <span>
                    Estimated service life remaining:{' '}
                    <strong className="text-[#193326] font-semibold">
                      {Math.round(Number(latest.Remaining_Useful_Life_Days))} days
                    </strong>
                  </span>
                )}
                {mlPredictions?.models_loaded && mlPredictions.vehicle_health_score != null && (
                  <span>
                    Model estimate:{' '}
                    <strong className="text-[#193326] font-semibold">
                      {Number(mlPredictions.vehicle_health_score).toFixed(1)}/100
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* White contrast sub-card for Predicted Failure Risk */}
          <div className="lg:w-72 shrink-0 rounded-xl bg-white shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#68776D] block">
                Predicted Failure Risk
              </span>
              <div className="mt-2 flex items-center gap-2">
                <RiskIcon className={`w-5 h-5 shrink-0 ${riskStyle.iconColor}`} />
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${riskStyle.badge}`}>
                  {riskStyle.label}
                </span>
              </div>
              {predictedFailure !== 'No Failure' && (
                <p className="text-xs text-[#68776D] mt-2">
                  Flagged issue: <strong className="text-[#193326]">{predictedFailure}</strong>
                </p>
              )}
              {mlPredictions?.models_loaded && mlPredictions.failure_risk && (
                <p className="text-xs text-[#68776D] mt-1.5">
                  Live prediction: {mlPredictions.failure_risk} Risk
                  {mlPredictions.is_anomaly ? ' • Unusual behaviour detected' : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('prediction')}
              className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#16834A] hover:bg-[#126A3C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View Risk Details</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Section C: Four Main KPI Cards (Pale Green Cards #E4F0E6) ── */}
      <section aria-labelledby="key-metrics-heading">
        <h2 id="key-metrics-heading" className="sr-only">
          Key Battery and Range Metrics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <DashboardKpiCard
            title="Battery Charge"
            value={socNum !== null ? `${socNum.toFixed(1)}%` : 'Unavailable'}
            statusLabel={socStatus}
            subtitle={latest.Charging_Status || undefined}
            tone={socTone}
            icon={Battery}
            progressPercent={socNum !== null ? socNum : undefined}
            onClick={() => onNavigate('battery')}
          />

          <DashboardKpiCard
            title="Estimated Driving Range"
            value={rangeNum !== null ? `${rangeNum.toFixed(1)}` : 'Unavailable'}
            unit={rangeNum !== null ? 'km' : ''}
            statusLabel={rangeNum !== null && rangeNum < 20 ? 'Low Range' : 'Available'}
            subtitle={usableKwh ? `${usableKwh} kWh usable` : undefined}
            tone={rangeNum !== null && rangeNum < 20 ? 'warning' : 'neutral'}
            icon={Navigation}
            onClick={() => onNavigate('analytics')}
          />

          <DashboardKpiCard
            title="Battery Health"
            value={sohNum !== null ? `${sohNum.toFixed(1)}%` : 'Unavailable'}
            statusLabel={sohStatus}
            subtitle={
              latest.Charge_Cycles != null
                ? `${Math.round(Number(latest.Charge_Cycles))} charge cycles`
                : undefined
            }
            tone={sohTone}
            icon={BatteryCharging}
            progressPercent={sohNum !== null ? sohNum : undefined}
            onClick={() => onNavigate('battery')}
          />

          <DashboardKpiCard
            title="Battery Temperature"
            value={tempNum !== null ? `${tempNum.toFixed(1)}` : 'Unavailable'}
            unit={tempNum !== null ? '°C' : ''}
            statusLabel={tempStatus}
            subtitle={
              tempNum === null
                ? undefined
                : tempNum > 40
                ? 'Above normal range'
                : 'Within normal range'
            }
            tone={tempTone}
            icon={Thermometer}
            onClick={() => onNavigate('battery')}
          />
        </div>
      </section>

      {/* ── Section D: Vehicle Performance (White Section with Pale Green Internal Tiles) ── */}
      <section
        aria-labelledby="vehicle-performance-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#D6E3D8]">
          <div>
            <h2 id="vehicle-performance-heading" className="text-lg font-semibold text-[#193326]">
              Vehicle Performance
            </h2>
            <p className="text-sm text-[#68776D] mt-0.5">
              Key driving and efficiency readings from the latest recorded session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vehicle')}
            className="text-xs font-semibold text-[#16834A] hover:text-[#193326] inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>More Vehicle Data</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#68776D]">
              <Gauge className="w-4 h-4 text-[#16834A]" />
              <span>Vehicle Speed</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {speedStr !== null ? `${speedStr} km/h` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#68776D]">
              <Zap className="w-4 h-4 text-[#16834A]" />
              <span>Energy Used</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {sessionEnergyKwh !== null ? `${sessionEnergyKwh} kWh` : 'Unavailable'}
            </div>
            {energyRateNum !== null && (
              <div className="text-xs text-[#68776D] mt-1">
                {Math.round(energyRateNum)} Wh/km average
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#68776D]">
              <MapPin className="w-4 h-4 text-[#16834A]" />
              <span>Distance Travelled</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {distanceStr !== null ? `${distanceStr} km` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#68776D]">
              <TrendingUp className="w-4 h-4 text-[#16834A]" />
              <span>Acceleration</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {accelStr !== null ? `${accelStr} m/s²` : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-xl bg-[#EDF4EE] p-4 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#68776D]">
              <Cpu className="w-4 h-4 text-[#16834A]" />
              <span>Motor Efficiency</span>
            </div>
            <div className="mt-2 text-xl font-bold text-[#193326] tabular-nums">
              {motorEffStr !== null ? `${motorEffStr}%` : 'Unavailable'}
            </div>
          </div>
        </div>
      </section>

      {/* ── Section E: Vehicle Health Trends (White Card) ── */}
      <HealthTrendChart history={history} />

      {/* ── Section F: Recent Alerts & Recommendations (White Cards) ── */}
      <section
        aria-labelledby="alerts-recommendations-heading"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <h2 id="alerts-recommendations-heading" className="sr-only">
          Recent Alerts and Recommended Actions
        </h2>

        <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#D6E3D8]">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-[#193326]">Recent Alerts</h3>
                {unreadAlertsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#E4F0E6] text-[#193326]">
                    {unreadAlertsCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-[#16834A] hover:text-[#193326] inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <CheckCircle2 className="w-7 h-7 text-[#16834A] mb-2" />
                <p className="text-sm font-medium text-[#193326]">No active vehicle alerts</p>
                <p className="text-xs text-[#68776D] mt-1">
                  All monitored battery and powertrain readings are within normal ranges.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {activeAlerts.map((alert) => {
                  const isCrit = alert.tone === 'critical';
                  return (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => onNavigate(alert.targetTab)}
                      className={`w-full text-left p-3.5 rounded-xl bg-[#EDF4EE] hover:bg-[#E4F0E6] transition-colors flex items-start gap-3 border-l-4 ${
                        isCrit ? 'border-l-[#DC4545]' : 'border-l-[#E9A11B]'
                      }`}
                    >
                      {isCrit ? (
                        <AlertOctagon className="w-5 h-5 text-[#DC4545] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-[#E9A11B] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#193326]">
                            {alert.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              isCrit
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#FEF3C7] text-[#8A5800]'
                            }`}
                          >
                            {alert.severity}
                          </span>
                        </div>
                        <p className="text-xs text-[#68776D] mt-1 leading-relaxed">
                          {alert.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#D6E3D8]">
              <h3 className="text-base font-semibold text-[#193326]">Recommended Actions</h3>
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="text-xs font-semibold text-[#16834A] hover:text-[#193326] inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {topRecommendations.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <Lightbulb className="w-7 h-7 text-[#68776D] mb-2" />
                <p className="text-sm font-medium text-[#193326]">No recommendations available</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {topRecommendations.map((rec) => {
                  const isHigh = rec.priority === 'High Priority';
                  const isMed = rec.priority === 'Medium Priority';
                  return (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl bg-[#EDF4EE]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#193326]">
                          {rec.title}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isHigh
                              ? 'bg-[#FEE2E2] text-[#991B1B]'
                              : isMed
                              ? 'bg-[#FEF3C7] text-[#8A5800]'
                              : 'bg-[#E4F0E6] text-[#193326]'
                          }`}
                        >
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-xs text-[#68776D] mt-1.5 leading-relaxed">
                        {rec.diagnosis}
                      </p>
                      {rec.estimatedImpact && (
                        <p className="text-xs font-semibold text-[#16834A] mt-2">
                          {rec.estimatedImpact}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
