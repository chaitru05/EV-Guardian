import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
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
import { evGuardianApi } from '../services/api';
import {
  CHART_AXIS_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
} from '../theme/tokens';

const RISK_LEVEL_NUMERIC = {
  Low: 1,
  Medium: 2,
  High: 3,
};

const NUMERIC_TO_RISK = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
};

const RISK_BADGE_STYLES = {
  Low: {
    pill: 'bg-[#DCEFE1] text-[#16834A] border-[#16834A]/25',
    bar: 'bg-[#16834A]',
    text: 'text-[#16834A]',
    surface: 'bg-[#DCEFE1]',
    label: 'Low Failure Risk',
  },
  Medium: {
    pill: 'bg-[#FEF3C7] text-[#8A5800] border-[#E9A11B]/35',
    bar: 'bg-[#E9A11B]',
    text: 'text-[#B7791F]',
    surface: 'bg-[#FEF7E6]',
    label: 'Moderate Failure Risk',
  },
  High: {
    pill: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC4545]/35',
    bar: 'bg-[#DC4545]',
    text: 'text-[#DC4545]',
    textDark: 'text-[#991B1B]',
    surface: 'bg-[#FDECEC]',
    label: 'High Failure Risk',
  },
};

const FAULT_DESCRIPTIONS = {
  'No Failure': {
    component: 'Overall Vehicle Systems',
    explanation:
      'Current recorded telemetry does not indicate an active fault signature in the dataset fault label.',
  },
  'Cell Imbalance': {
    component: 'Battery Pack Cells',
    explanation:
      'Voltage differences across battery cells are elevated, which can reduce usable capacity and trigger protective limits.',
  },
  'Thermal Fault': {
    component: 'Thermal & Cooling System',
    explanation:
      'Battery or motor temperature readings exceed normal operating patterns and should be inspected promptly.',
  },
  'Electrical Fault': {
    component: 'High-Voltage Electrical Path',
    explanation:
      'Voltage, current, or internal resistance behavior indicates potential electrical stress or connection irregularity.',
  },
  'Motor Fault': {
    component: 'Traction Motor & Inverter',
    explanation:
      'Motor temperature, torque, current, or efficiency readings diverge from normal operating behavior.',
  },
};

const MODEL_INPUT_GROUPS = [
  'Battery telemetry (SOC, voltage, current, temperature, internal resistance, cell imbalance, capacity, charge cycles)',
  'Motor & drivetrain metrics (RPM, torque, current, motor temperature, efficiency, power proxy)',
  'Driving dynamics (speed, acceleration, distance travelled, energy consumption Wh/km, driving style & score)',
  'Environment & usage context (ambient temperature, humidity, road type, traffic level, slope, vehicle age, odometer, time features)',
];

function formatNumber(val, decimals = 1) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return null;
  return Number(val).toFixed(decimals);
}

function getRiskStyle(risk) {
  return RISK_BADGE_STYLES[risk] || {
    pill: 'bg-[#EDF4EE] text-[#68776D] border-[#D6E3D8]',
    bar: 'bg-[#68776D]',
    text: 'text-[#68776D]',
    surface: 'bg-[#EDF4EE]',
    label: 'Unavailable',
  };
}

function buildRuleRecommendations(latest, mlPrediction) {
  if (!latest) return [];
  const items = [];

  const batteryTemp = latest.Battery_Temperature != null ? Number(latest.Battery_Temperature) : null;
  const motorTemp = latest.Motor_Temperature != null ? Number(latest.Motor_Temperature) : null;
  const cellImbalance = latest.Battery_Cell_Imbalance != null ? Number(latest.Battery_Cell_Imbalance) : null;
  const soh = latest.Battery_SOH != null ? Number(latest.Battery_SOH) : null;
  const soc = latest.Battery_SOC != null ? Number(latest.Battery_SOC) : null;

  if (batteryTemp !== null && batteryTemp > 40) {
    items.push({
      id: 'rule-batt-temp',
      source: 'Rule-Based Guidance',
      severity: batteryTemp > 50 ? 'High' : 'Medium',
      title: 'Monitor battery temperature and cooling conditions',
      detail: `Latest battery temperature is ${batteryTemp.toFixed(1)} °C, above the 40 °C normal operating reference. Allow cooling before fast charging and inspect thermal cooling if elevated readings persist.`,
    });
  }

  if (cellImbalance !== null && cellImbalance >= 0.05) {
    items.push({
      id: 'rule-cell-imbalance',
      source: 'Rule-Based Guidance',
      severity: cellImbalance >= 0.08 ? 'High' : 'Medium',
      title: 'Inspect battery cell balance',
      detail: `Recorded cell voltage imbalance is ${cellImbalance.toFixed(3)} V. Elevated cell spread can limit usable battery range and trigger cell-imbalance warnings.`,
    });
  }

  if (motorTemp !== null && motorTemp > 65) {
    items.push({
      id: 'rule-motor-temp',
      source: 'Rule-Based Guidance',
      severity: motorTemp > 80 ? 'High' : 'Medium',
      title: 'Check motor thermal load',
      detail: `Motor temperature is ${motorTemp.toFixed(1)} °C. Reduce sustained heavy load or uphill acceleration and arrange inspection if cooling does not stabilize it.`,
    });
  }

  if (soh !== null && soh < 80) {
    items.push({
      id: 'rule-soh',
      source: 'Rule-Based Guidance',
      severity: soh < 75 ? 'High' : 'Medium',
      title: 'Schedule battery capacity evaluation',
      detail: `Battery Health (SOH) is ${soh.toFixed(1)}%, indicating noticeable long-term capacity reduction compared with its reference capacity.`,
    });
  }

  if (soc !== null && soc < 25) {
    items.push({
      id: 'rule-soc',
      source: 'Rule-Based Guidance',
      severity: 'Medium',
      title: 'Recharge battery soon',
      detail: `Current Battery Charge (SOC) is ${soc.toFixed(1)}%. Plan charging before extended trips to avoid low-charge stress.`,
    });
  }

  if (mlPrediction?.is_anomaly) {
    items.push({
      id: 'rule-anomaly',
      source: 'Anomaly Detection Rule',
      severity: 'Medium',
      title: 'Review unusual telemetry pattern',
      detail: `The Isolation Forest detector flagged this reading as statistically unusual (score: ${mlPrediction.anomaly_score}). Compare recent trips in Analytics or Real-Time Monitoring.`,
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'rule-normal',
      source: 'Rule-Based Guidance',
      severity: 'Low',
      title: 'Continue normal operation and routine checks',
      detail:
        'Battery temperature, cell imbalance, motor temperature, and charge levels in the latest record do not cross any immediate threshold alerts.',
    });
  }

  return items;
}

export function AIPredictionView() {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    vehiclesList,
    vehicleData,
    isLoading,
    apiError,
    fetchVehicleDetails,
  } = useVehicle();

  const [historyFilter, setHistoryFilter] = useState('all'); // '10' | '25' | 'all'
  const [manualPrediction, setManualPrediction] = useState(null);
  const [isRunningPrediction, setIsRunningPrediction] = useState(false);
  const [runMessage, setRunMessage] = useState(null); // { type: 'success' | 'error', text: string }
  const [modelInfo, setModelInfo] = useState(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // Reset manual prediction banner/override when selected vehicle changes
  useEffect(() => {
    setManualPrediction(null);
    setRunMessage(null);
  }, [selectedVehicleId]);

  // Fetch /api/model-info once for genuine evaluation metrics
  useEffect(() => {
    let active = true;
    evGuardianApi.getModelInfo().then((data) => {
      if (active && data && Object.keys(data).length > 0 && !data.error) {
        setModelInfo(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const history = Array.isArray(vehicleData?.history) ? vehicleData.history : [];
  const activePrediction = manualPrediction || vehicleData?.ml_predictions || null;

  const vehicleTitle = summary?.id || latest?.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest?.Vehicle_Type || 'Electric Vehicle';
  const lastTelemetryTime = latest?.Timestamp || summary?.latest_timestamp || 'Unavailable';
  const predictionTimestamp = activePrediction?.timestamp
    ? new Date(activePrediction.timestamp).toLocaleString()
    : lastTelemetryTime;

  const failureRisk = activePrediction?.failure_risk || latest?.Failure_Risk || null;
  const riskStyle = getRiskStyle(failureRisk);
  const probabilities = activePrediction?.failure_probabilities || null;
  const recordedFaultType = latest?.Predicted_Failure || null;
  const modelsLoaded = activePrediction?.models_loaded !== false;

  const riskPercentBar =
    failureRisk === 'High' ? 92 : failureRisk === 'Medium' ? 56 : failureRisk === 'Low' ? 20 : 0;

  // Build plain-language explanation strictly from actual backend data
  const riskExplanation = useMemo(() => {
    if (!failureRisk) {
      return 'No prediction result is currently available for this vehicle.';
    }
    if (failureRisk === 'High') {
      return 'The machine learning classifier rates this vehicle at high failure risk based on its latest recorded telemetry. This is an early warning estimate rather than confirmation of a breakdown — prompt diagnostic inspection is advised.';
    }
    if (failureRisk === 'Medium') {
      return 'The machine learning classifier indicates moderate failure risk. Certain operating parameters show mild stress patterns, so scheduling a routine battery and motor check is recommended.';
    }
    return 'The machine learning classifier places this vehicle in the low failure risk tier based on current readings. Continue normal operation and periodic monitoring.';
  }, [failureRisk]);

  // Historical prediction records mapped strictly from actual history rows
  const filteredHistoryData = useMemo(() => {
    if (!history.length) return [];
    const sliceCount =
      historyFilter === '10' ? 10 : historyFilter === '25' ? 25 : history.length;
    return history.slice(-sliceCount).map((row, idx) => {
      const riskLabel = row.Failure_Risk || 'Low';
      const ts = row.Timestamp ? String(row.Timestamp) : `#${idx + 1}`;
      const shortDate = ts.includes(' ') ? ts.split(' ')[0].slice(5) : ts;
      return {
        index: idx + 1,
        label: shortDate,
        timestamp: ts,
        riskLabel,
        riskLevel: RISK_LEVEL_NUMERIC[riskLabel] ?? 1,
        predictedFailure: row.Predicted_Failure || 'No Failure',
        healthScore:
          row.Vehicle_Health_Score != null
            ? Number(Number(row.Vehicle_Health_Score).toFixed(1))
            : null,
      };
    });
  }, [history, historyFilter]);

  const historySummary = useMemo(() => {
    const counts = { Low: 0, Medium: 0, High: 0, faults: 0 };
    filteredHistoryData.forEach((item) => {
      if (counts[item.riskLabel] !== undefined) counts[item.riskLabel] += 1;
      if (item.predictedFailure && item.predictedFailure !== 'No Failure') {
        counts.faults += 1;
      }
    });
    return counts;
  }, [filteredHistoryData]);

  // Potential faults grounded strictly in dataset fault taxonomy + real ML outputs
  const faultCatalogCards = useMemo(() => {
    const faultNames = ['Cell Imbalance', 'Thermal Fault', 'Electrical Fault', 'Motor Fault'];
    const historicalFaultCounts = {};
    history.forEach((row) => {
      const f = row.Predicted_Failure;
      if (f && f !== 'No Failure') {
        historicalFaultCounts[f] = (historicalFaultCounts[f] || 0) + 1;
      }
    });

    return faultNames.map((name) => {
      const isCurrentFault = recordedFaultType === name;
      const pastOccurrences = historicalFaultCounts[name] || 0;
      const info = FAULT_DESCRIPTIONS[name];

      let statusLabel = 'Not Detected';
      let statusSeverity = 'Low';
      if (isCurrentFault) {
        statusLabel = 'Flagged in Latest Record';
        statusSeverity = failureRisk === 'High' ? 'High' : 'Medium';
      } else if (pastOccurrences > 0) {
        statusLabel = `Seen ${pastOccurrences}x in History`;
        statusSeverity = 'Medium';
      }

      return {
        name,
        component: info.component,
        explanation: info.explanation,
        isCurrentFault,
        pastOccurrences,
        statusLabel,
        statusSeverity,
      };
    });
  }, [history, recordedFaultType, failureRisk]);

  const ruleRecommendations = useMemo(
    () => buildRuleRecommendations(latest, activePrediction),
    [latest, activePrediction]
  );

  const handleRunPrediction = async () => {
    if (isRunningPrediction || !latest) return;
    setIsRunningPrediction(true);
    setRunMessage(null);
    try {
      const response = await evGuardianApi.predict(latest);
      if (response?.predictions) {
        setManualPrediction(response.predictions);
        setRunMessage({
          type: 'success',
          text: `Live ML inference completed for ${vehicleTitle} at ${new Date(
            response.predictions.timestamp || Date.now()
          ).toLocaleTimeString()}.`,
        });
      } else {
        setRunMessage({
          type: 'error',
          text: 'Prediction service responded without prediction data.',
        });
      }
    } catch (err) {
      setRunMessage({
        type: 'error',
        text: err?.message || 'Unable to reach the backend prediction service.',
      });
    } finally {
      setIsRunningPrediction(false);
    }
  };

  // Extract genuine metrics from /api/model-info (final_summary.json)
  const xgboostFailureMetrics = modelInfo?.failure?.find((m) => m.Model === 'XGBoost');
  const xgboostHealthMetrics = modelInfo?.health?.find((m) => m.Model === 'XGBoost');
  const xgboostSohMetrics = modelInfo?.soh?.find((m) => m.Model === 'XGBoost');
  const xgboostRangeMetrics = modelInfo?.range?.find((m) => m.Model === 'XGBoost');

  return (
    <div className="space-y-6">
      {/* ── Section 1: Page Header & Vehicle Selection ── */}
      <section
        aria-labelledby="ai-prediction-heading"
        className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                id="ai-prediction-heading"
                className="text-2xl font-bold text-[#193326] tracking-tight"
              >
                AI Fault Prediction
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  apiError
                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                    : modelsLoaded
                    ? 'bg-[#DCEFE1] text-[#16834A]'
                    : 'bg-[#FEF3C7] text-[#8A5800]'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                {apiError
                  ? 'Prediction Service Unavailable'
                  : modelsLoaded
                  ? 'ML Models Ready'
                  : 'Rule Fallback Active'}
              </span>
            </div>

            <p className="text-sm text-[#68776D] mt-1">
              Identify potential vehicle problems early and take preventive action.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#68776D]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#193326]">
                <Car className="w-4 h-4 text-[#16834A]" />
                {vehicleTitle}
                <span className="font-normal text-[#68776D]">• {vehicleType}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#68776D]" />
                Last prediction update: {predictionTimestamp}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 shrink-0">
            {/* Shared Vehicle Selector matching Home Dashboard */}
            <div className="w-full sm:w-[270px] rounded-xl bg-[#EDF4EE] p-3">
              <label
                htmlFor="prediction-vehicle-selector"
                className="block text-xs font-semibold text-[#193326] mb-1.5"
              >
                Selected Vehicle
              </label>
              {vehiclesList.length > 0 ? (
                <div className="relative">
                  <select
                    id="prediction-vehicle-selector"
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    disabled={isLoading || isRunningPrediction}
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

            {/* Real POST /api/predict Trigger */}
            <button
              type="button"
              onClick={handleRunPrediction}
              disabled={isLoading || isRunningPrediction || !latest}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#16834A] hover:bg-[#126B3C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isRunningPrediction ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Prediction...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Run Prediction
                </>
              )}
            </button>
          </div>
        </div>

        {/* Run Prediction feedback banner */}
        {runMessage && (
          <div
            role="status"
            className={`mt-4 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3 border ${
              runMessage.type === 'success'
                ? 'bg-[#DCEFE1] border-[#16834A]/30 text-[#193326]'
                : 'bg-[#FDECEC] border-[#DC4545]/30 text-[#991B1B]'
            }`}
          >
            <div className="flex items-center gap-2">
              {runMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#16834A] shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#DC4545] shrink-0" />
              )}
              <span>{runMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setRunMessage(null)}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Error / Loading states */}
      {apiError && !vehicleData && (
        <section className="rounded-2xl bg-[#FDECEC] border border-[#DC4545]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DC4545] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#991B1B]">
                Unable to load prediction data
              </h2>
              <p className="text-sm text-[#991B1B]/90 mt-0.5">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchVehicleDetails(selectedVehicleId)}
            className="px-4 py-2 rounded-lg bg-[#DC4545] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </section>
      )}

      {isLoading && !latest && (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <RefreshCw className="w-6 h-6 text-[#16834A] animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-[#193326]">
            Loading vehicle telemetry and ML prediction results...
          </p>
        </section>
      )}

      {/* Empty state if loaded without prediction data */}
      {!isLoading && !apiError && !activePrediction && !latest && (
        <section className="rounded-2xl bg-white border border-[#D6E3D8] p-8 text-center">
          <Info className="w-6 h-6 text-[#68776D] mx-auto mb-2" />
          <h2 className="text-base font-bold text-[#193326]">
            Prediction results unavailable
          </h2>
          <p className="text-sm text-[#68776D] mt-1 max-w-md mx-auto">
            Select an available electric vehicle above to view its latest machine learning risk assessment and historical fault records.
          </p>
        </section>
      )}

      {/* ── Main Prediction Content ── */}
      {(latest || activePrediction) && (
        <>
          {/* ── Section 2: Vehicle Failure Risk Assessment ── */}
          <section
            aria-labelledby="risk-assessment-heading"
            className="rounded-2xl bg-[#DCEFE1] border border-[#C6E0CC] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="flex-1 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h2
                    id="risk-assessment-heading"
                    className="text-lg font-bold text-[#193326]"
                  >
                    Vehicle Failure Risk Assessment
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${riskStyle.pill}`}
                  >
                    {failureRisk === 'Low' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    {failureRisk ? `${failureRisk} Risk` : 'Unavailable'}
                  </span>
                </div>

                <div>
                  <p className="text-3xl sm:text-4xl font-bold text-[#193326]">
                    {riskStyle.label}
                  </p>
                  <p className="text-sm text-[#193326]/85 mt-2 max-w-2xl leading-relaxed">
                    {riskExplanation}
                  </p>
                </div>

                {/* Clean Horizontal Risk Indicator */}
                <div className="max-w-xl pt-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#193326] mb-1.5">
                    <span>Low</span>
                    <span>Medium</span>
                    <span>High</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-white/80 border border-[#D6E3D8] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${riskStyle.bar}`}
                      style={{ width: `${riskPercentBar}%` }}
                    />
                  </div>
                </div>

                {/* Metadata row */}
                <div className="flex flex-wrap gap-3 pt-1">
                  <div className="rounded-xl bg-white/90 border border-[#D6E3D8] px-3.5 py-2.5">
                    <p className="text-xs text-[#68776D]">Latest Recorded Fault Status</p>
                    <p className="text-sm font-bold text-[#193326] mt-0.5">
                      {recordedFaultType || 'Unavailable'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-[#D6E3D8] px-3.5 py-2.5">
                    <p className="text-xs text-[#68776D]">Telemetry Anomaly Check</p>
                    <p className="text-sm font-bold text-[#193326] mt-0.5">
                      {activePrediction?.is_anomaly === true
                        ? `Unusual Pattern Detected (${formatNumber(activePrediction.anomaly_score, 3)})`
                        : activePrediction?.is_anomaly === false
                        ? `Normal Pattern (${formatNumber(activePrediction.anomaly_score, 3)})`
                        : 'Unavailable'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-[#D6E3D8] px-3.5 py-2.5">
                    <p className="text-xs text-[#68776D]">Prediction Timestamp</p>
                    <p className="text-sm font-bold text-[#193326] mt-0.5">
                      {predictionTimestamp}
                    </p>
                  </div>
                </div>
              </div>

              {/* Classifier Class Probabilities (distinct from model accuracy/confidence) */}
              <div className="w-full lg:w-[340px] shrink-0 rounded-xl bg-white border border-[#D6E3D8] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold text-[#193326]">
                    ML Risk Tier Distribution
                  </h3>
                  <span className="text-xs font-medium text-[#68776D]">
                    XGBoost Classifier
                  </span>
                </div>

                {probabilities ? (
                  <div className="space-y-3">
                    {[
                      { key: 'Low', color: 'bg-[#16834A]', label: 'Low Risk' },
                      { key: 'Medium', color: 'bg-[#E9A11B]', label: 'Medium Risk' },
                      { key: 'High', color: 'bg-[#DC4545]', label: 'High Risk' },
                    ].map((tier) => {
                      const pct =
                        probabilities[tier.key] != null
                          ? Number(probabilities[tier.key])
                          : 0;
                      return (
                        <div key={tier.key}>
                          <div className="flex items-center justify-between text-xs font-semibold text-[#193326] mb-1">
                            <span>{tier.label}</span>
                            <span>{pct.toFixed(1)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-[#EDF4EE] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${tier.color}`}
                              style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-xs text-[#68776D] pt-1 leading-relaxed">
                      These percentages show how strongly the classifier assigns the latest reading to each risk tier.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#68776D]">
                    Per-tier classifier probabilities are unavailable for this reading.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ── Section 3: Model Estimates Overview (4 Pale Green KPI Cards) ── */}
          <section aria-label="ML regression estimates">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Predicted Risk Classification
                </p>
                <p className={`text-2xl font-bold mt-2 ${riskStyle.text}`}>
                  {failureRisk || 'Unavailable'}
                </p>
                <p className="text-xs text-[#68776D] mt-1.5">
                  Output from XGBoost Classifier
                </p>
              </div>

              <div className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Estimated Vehicle Health
                </p>
                <p className="text-2xl font-bold text-[#193326] mt-2">
                  {activePrediction?.vehicle_health_score != null
                    ? `${formatNumber(activePrediction.vehicle_health_score, 1)} / 100`
                    : latest?.Vehicle_Health_Score != null
                    ? `${formatNumber(latest.Vehicle_Health_Score, 1)} / 100`
                    : 'Unavailable'}
                </p>
                <p className="text-xs text-[#68776D] mt-1.5">
                  ML regression estimate from telemetry
                </p>
              </div>

              <div className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Estimated Battery Health (SOH)
                </p>
                <p className="text-2xl font-bold text-[#193326] mt-2">
                  {activePrediction?.battery_soh != null
                    ? `${formatNumber(activePrediction.battery_soh, 1)}%`
                    : latest?.Battery_SOH != null
                    ? `${formatNumber(latest.Battery_SOH, 1)}%`
                    : 'Unavailable'}
                </p>
                <p className="text-xs text-[#68776D] mt-1.5">
                  Estimated remaining capacity ratio
                </p>
              </div>

              <div className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] p-4 sm:p-5">
                <p className="text-xs font-semibold text-[#68776D]">
                  Estimated Driving Range
                </p>
                <p className="text-2xl font-bold text-[#193326] mt-2">
                  {activePrediction?.estimated_range_km != null
                    ? `${formatNumber(activePrediction.estimated_range_km, 1)} km`
                    : latest?.Estimated_Range != null
                    ? `${formatNumber(latest.Estimated_Range, 1)} km`
                    : 'Unavailable'}
                </p>
                <p className="text-xs text-[#68776D] mt-1.5">
                  Estimated range under current conditions
                </p>
              </div>
            </div>
          </section>

          {/* ── Section 4: Potential Faults (Strictly Supported Fault Categories) ── */}
          <section
            aria-labelledby="potential-faults-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h2
                  id="potential-faults-heading"
                  className="text-lg font-bold text-[#193326]"
                >
                  Potential Faults
                </h2>
                <p className="text-sm text-[#68776D] mt-0.5">
                  Fault categories supported in the EV Guardian vehicle dataset and tracked across this vehicle&apos;s records.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF4EE] text-xs font-semibold text-[#193326] self-start sm:self-auto">
                Latest Status: {recordedFaultType || 'Unavailable'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faultCatalogCards.map((fault) => {
                const badgeClass =
                  fault.statusSeverity === 'High'
                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                    : fault.statusSeverity === 'Medium'
                    ? 'bg-[#FEF3C7] text-[#8A5800]'
                    : 'bg-[#DCEFE1] text-[#16834A]';

                return (
                  <div
                    key={fault.name}
                    className={`rounded-xl border p-4 transition-colors ${
                      fault.isCurrentFault
                        ? 'bg-[#FDECEC]/60 border-[#DC4545]/35'
                        : 'bg-[#EDF4EE] border-[#D6E3D8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#193326]">
                          {fault.name}
                        </h3>
                        <p className="text-xs font-medium text-[#68776D] mt-0.5">
                          Component: {fault.component}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${badgeClass}`}
                      >
                        {fault.statusLabel}
                      </span>
                    </div>

                    <p className="text-sm text-[#193326]/85 mt-3 leading-relaxed">
                      {fault.explanation}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-[#D6E3D8]/80 flex items-center justify-between text-xs text-[#68776D]">
                      <span>
                        Recorded occurrences ({history.length} recent logs):{' '}
                        <strong className="text-[#193326]">{fault.pastOccurrences}</strong>
                      </span>
                      <span>
                        {fault.isCurrentFault
                          ? 'Follow preventive action'
                          : 'No active flag'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[#68776D] mt-4">
              Note: The live XGBoost model outputs overall Failure Risk (<strong className="text-[#193326]">Low / Medium / High</strong>) and Isolation Forest checks for unusual telemetry patterns. Specific fault names come from the recorded dataset labels.
            </p>
          </section>

          {/* ── Section 5: Prediction History (Single-Axis Line Chart + Filters) ── */}
          <section
            aria-labelledby="prediction-history-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2
                  id="prediction-history-heading"
                  className="text-lg font-bold text-[#193326]"
                >
                  Prediction History
                </h2>
                <p className="text-sm text-[#68776D] mt-0.5">
                  Recorded risk tier transitions across historical telemetry entries for {vehicleTitle}.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl bg-[#EDF4EE] p-1 self-start sm:self-auto">
                {[
                  { id: '10', label: 'Last 10' },
                  { id: '25', label: 'Last 25' },
                  { id: 'all', label: 'All records' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHistoryFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      historyFilter === opt.id
                        ? 'bg-[#16834A] text-white'
                        : 'text-[#193326] hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredHistoryData.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-3 mb-4 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-[#DCEFE1] text-[#16834A] font-semibold">
                    Low Risk: {historySummary.Low}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#8A5800] font-semibold">
                    Medium Risk: {historySummary.Medium}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#FEE2E2] text-[#991B1B] font-semibold">
                    High Risk: {historySummary.High}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#EDF4EE] text-[#193326] font-semibold">
                    Fault Flags Recorded: {historySummary.faults}
                  </span>
                </div>

                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={filteredHistoryData}
                      margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
                      <XAxis
                        dataKey="label"
                        stroke={CHART_AXIS_COLOR}
                        tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }}
                        minTickGap={18}
                      />
                      <YAxis
                        domain={[1, 3]}
                        ticks={[1, 2, 3]}
                        tickFormatter={(v) => NUMERIC_TO_RISK[v] || ''}
                        stroke={CHART_AXIS_COLOR}
                        tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }}
                        width={62}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        formatter={(value) => [
                          `${NUMERIC_TO_RISK[value] || value} Risk`,
                          'Recorded Risk Tier',
                        ]}
                        labelFormatter={(label, payload) => {
                          const row = payload?.[0]?.payload;
                          if (!row) return label;
                          return `${row.timestamp} • Fault: ${row.predictedFailure}`;
                        }}
                      />
                      <Line
                        type="stepAfter"
                        dataKey="riskLevel"
                        name="Risk Level"
                        stroke="#16834A"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#16834A', strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: '#16834A' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-6 text-center">
                <p className="text-sm font-medium text-[#193326]">
                  Historical prediction records are unavailable for this vehicle.
                </p>
              </div>
            )}
          </section>

          {/* ── Section 6: Recommended Actions (ML vs Rule-Based Clearly Distinguished) ── */}
          <section
            aria-labelledby="recommended-actions-heading"
            className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
          >
            <h2
              id="recommended-actions-heading"
              className="text-lg font-bold text-[#193326]"
            >
              Recommended Actions
            </h2>
            <p className="text-sm text-[#68776D] mt-0.5 mb-5">
              Preventive steps separated by source: machine learning risk guidance versus threshold-based checks on current readings.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* ML Prediction Action */}
              <div className="rounded-xl bg-[#DCEFE1]/70 border border-[#C6E0CC] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16834A]">
                    <Sparkles className="w-3.5 h-3.5" />
                    ML Prediction Recommendation
                  </span>
                  <span className="text-xs font-semibold text-[#193326]">
                    Risk Tier: {failureRisk || 'Unavailable'}
                  </span>
                </div>
                <p className="text-base font-bold text-[#193326]">
                  {activePrediction?.preventive_measure ||
                    latest?.Preventive_Measure ||
                    'No ML recommendation available'}
                </p>
                <p className="text-sm text-[#193326]/80 mt-2 leading-relaxed">
                  Generated by the backend risk-action mapping for the predicted{' '}
                  <strong>{failureRisk || 'current'}</strong> risk tier.
                </p>
                {latest?.Preventive_Measure &&
                  activePrediction?.preventive_measure &&
                  latest.Preventive_Measure !== activePrediction.preventive_measure && (
                    <p className="text-xs text-[#68776D] mt-2.5">
                      Dataset baseline measure: {latest.Preventive_Measure}
                    </p>
                  )}
              </div>

              {/* Rule-Based Telemetry Actions */}
              <div className="space-y-3">
                {ruleRecommendations.map((rec) => {
                  const sevClass =
                    rec.severity === 'High'
                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                      : rec.severity === 'Medium'
                      ? 'bg-[#FEF3C7] text-[#8A5800]'
                      : 'bg-[#DCEFE1] text-[#16834A]';

                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68776D]">
                          <Wrench className="w-3.5 h-3.5 text-[#16834A]" />
                          {rec.source}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${sevClass}`}
                        >
                          {rec.severity}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#193326]">{rec.title}</h3>
                      <p className="text-xs text-[#68776D] mt-1 leading-relaxed">
                        {rec.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Section 7: About This Prediction (Collapsible Secondary Details) ── */}
          <section className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTechnicalDetails((prev) => !prev)}
              aria-expanded={showTechnicalDetails}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#EDF4EE]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#16834A]" />
                <div>
                  <h2 className="text-base font-bold text-[#193326]">
                    About This Prediction
                  </h2>
                  <p className="text-xs text-[#68776D]">
                    ML model architecture, input telemetry parameters, and reported evaluation metrics
                  </p>
                </div>
              </div>
              {showTechnicalDetails ? (
                <ChevronUp className="w-5 h-5 text-[#193326] shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[#193326] shrink-0" />
              )}
            </button>

            {showTechnicalDetails && (
              <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#D6E3D8] space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-[#EDF4EE] p-3.5">
                    <p className="text-xs text-[#68776D]">Failure Classifier</p>
                    <p className="text-sm font-bold text-[#193326] mt-1">
                      {activePrediction?.models_used?.failure || 'XGBoost Classifier'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EDF4EE] p-3.5">
                    <p className="text-xs text-[#68776D]">Prediction Target</p>
                    <p className="text-sm font-bold text-[#193326] mt-1">
                      Failure_Risk (Low / Medium / High)
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EDF4EE] p-3.5">
                    <p className="text-xs text-[#68776D]">Anomaly Detector</p>
                    <p className="text-sm font-bold text-[#193326] mt-1">
                      {activePrediction?.models_used?.anomaly || 'Isolation Forest'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EDF4EE] p-3.5">
                    <p className="text-xs text-[#68776D]">Input Features</p>
                    <p className="text-sm font-bold text-[#193326] mt-1">
                      44 telemetry &amp; engineered features
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#193326] mb-2">
                    Input Parameter Groups Used by Backend Models
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#68776D] list-disc pl-5">
                    {MODEL_INPUT_GROUPS.map((grp) => (
                      <li key={grp}>{grp}</li>
                    ))}
                  </ul>
                </div>

                {xgboostFailureMetrics ? (
                  <div>
                    <h3 className="text-sm font-bold text-[#193326] mb-2">
                      Recorded Model Evaluation Metrics (from backend summary)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="rounded-xl bg-[#E4F0E6] p-3">
                        <p className="text-xs text-[#68776D]">Failure Accuracy</p>
                        <p className="text-base font-bold text-[#193326]">
                          {(xgboostFailureMetrics.Accuracy * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E4F0E6] p-3">
                        <p className="text-xs text-[#68776D]">Precision</p>
                        <p className="text-base font-bold text-[#193326]">
                          {(xgboostFailureMetrics.Precision * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E4F0E6] p-3">
                        <p className="text-xs text-[#68776D]">Recall</p>
                        <p className="text-base font-bold text-[#193326]">
                          {(xgboostFailureMetrics.Recall * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E4F0E6] p-3">
                        <p className="text-xs text-[#68776D]">F1 Score</p>
                        <p className="text-base font-bold text-[#193326]">
                          {(xgboostFailureMetrics.F1 * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E4F0E6] p-3">
                        <p className="text-xs text-[#68776D]">ROC-AUC</p>
                        <p className="text-base font-bold text-[#193326]">
                          {xgboostFailureMetrics.ROC_AUC.toFixed(3)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 text-xs text-[#68776D]">
                      {xgboostHealthMetrics && (
                        <div className="rounded-lg bg-[#EDF4EE] px-3 py-2">
                          Vehicle Health Regressor: R² {xgboostHealthMetrics.R2.toFixed(3)}, MAE {xgboostHealthMetrics.MAE.toFixed(2)}
                        </div>
                      )}
                      {xgboostSohMetrics && (
                        <div className="rounded-lg bg-[#EDF4EE] px-3 py-2">
                          Battery SOH Regressor: R² {xgboostSohMetrics.R2.toFixed(3)}, MAE {xgboostSohMetrics.MAE.toFixed(2)}%
                        </div>
                      )}
                      {xgboostRangeMetrics && (
                        <div className="rounded-lg bg-[#EDF4EE] px-3 py-2">
                          Estimated Range Regressor: R² {xgboostRangeMetrics.R2.toFixed(3)}, MAE {xgboostRangeMetrics.MAE.toFixed(2)} km
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#68776D]">
                    Detailed model evaluation summary file was not returned by `/api/model-info`.
                  </p>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
