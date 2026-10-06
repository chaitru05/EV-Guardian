import React from 'react';
import { useVehicle } from '../context/VehicleContext';
import { HealthScore } from '../components/common/HealthScore';
import { HealthCard } from '../components/common/HealthCard';
import { LiveParametersGrid } from '../components/modules/LiveParametersGrid';
import { DigitalTwinPipeline } from '../components/common/DigitalTwinPipeline';
import { 
  BatteryCharging, 
  Car, 
  Thermometer, 
  Navigation, 
  BrainCircuit, 
  AlertTriangle, 
  CheckCircle2, 
  AlertOctagon, 
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Zap,
  CloudSun,
  Compass,
  Gauge,
  Sparkles,
  Database
} from 'lucide-react';

export const HomeDashboardView = ({ onNavigate }) => {
  const { 
    selectedVehicleId,
    vehicleData,
    currentVehicleState, 
    currentPredictionState, 
    simulationPreset,
    setSelectedFaultDetail,
    isLoading,
    searchError
  } = useVehicle();

  const isHealthy = simulationPreset === 'HEALTHY';
  const isWarning = simulationPreset === 'WARNING';
  const isCritical = simulationPreset === 'CRITICAL';

  const latest = vehicleData?.latest || {};
  const mlPreds = vehicleData?.ml_predictions || {};
  const groundTruth = currentPredictionState.datasetGroundTruth || {};

  // Extract primary predicted fault for the AI card
  const primaryFault = currentPredictionState.faults.find(f => f.id === 'battery') || currentPredictionState.faults[0];

  const handleOpenAiAnalysis = () => {
    setSelectedFaultDetail(primaryFault);
    onNavigate('prediction');
  };

  // Loading state
  if (isLoading && !vehicleData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center mb-4 animate-pulse shadow-glow-cyan">
          <Zap className="w-8 h-8 text-white" />
        </div>
        <p className="text-lg font-bold text-white font-mono">Loading Vehicle Data...</p>
        <p className="text-sm text-slate-400 mt-1">Fetching records from the CSV dataset</p>
      </div>
    );
  }

  // No vehicle loaded (after failed search or initial empty state)
  if (!vehicleData && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-5">
          <Database className="w-10 h-10 text-slate-500" />
        </div>
        <h2 className="text-xl font-bold text-white font-mono mb-2">No Vehicle Loaded</h2>
        {searchError ? (
          <p className="text-sm text-rose-400 mb-3 text-center max-w-md">{searchError}</p>
        ) : (
          <p className="text-sm text-slate-400 mb-3 text-center max-w-md">
            Enter a Vehicle ID in the search bar above to load vehicle data from the CSV dataset.
          </p>
        )}
        <p className="text-xs text-slate-500 font-mono">
          Supported formats: EV_0001, EV_0112, VEH001, 1, 112
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Digital Twin Pipeline Visualizer */}
      <DigitalTwinPipeline
        currentStage={isCritical ? 6 : isWarning ? 5 : 4}
        latency={isCritical ? '18.4 ms' : isWarning ? '15.1 ms' : '12.8 ms'}
      />

      {/* 2. Prominent Alert Section from Real Dataset */}
      <div className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isCritical
          ? 'glass-panel-rose border-rose-500/50 text-rose-200 shadow-glow-rose'
          : isWarning
          ? 'glass-panel-amber border-amber-500/50 text-amber-200 shadow-glow-amber'
          : 'glass-panel-glow border-emerald-500/30 text-emerald-200 shadow-glow-emerald'
      }`}>
        <div className="flex items-start sm:items-center gap-3.5">
          <div className={`p-2.5 rounded-xl border shrink-0 ${
            isCritical
              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse'
              : isWarning
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
          }`}>
            {isCritical ? (
              <AlertOctagon className="w-5 h-5" />
            ) : isWarning ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold block opacity-75">
                Dataset Record ({latest.Vehicle_ID || selectedVehicleId} • {latest.Timestamp || 'Latest'})
              </span>
              <span className={`px-2 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                isCritical ? 'bg-rose-500/30 text-rose-200' : isWarning ? 'bg-amber-500/30 text-amber-200' : 'bg-emerald-500/30 text-emerald-200'
              }`}>
                Ground Truth: {latest.Failure_Risk || 'Low'} Risk
              </span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-0.5">
              {currentVehicleState.quickAlert.title}
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {currentVehicleState.quickAlert.message}
            </p>
          </div>
        </div>

        {/* Quick action on alert */}
        <button
          onClick={() => onNavigate(isWarning || isCritical ? 'prediction' : 'vehicle')}
          className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            isCritical
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-glow-rose'
              : isWarning
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-glow-amber'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
          }`}
        >
          <span>{isWarning || isCritical ? 'Inspect Risk Mode' : 'View Subsystems'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3. Core Top Section: Large Health Ring + 4 Major Health Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Large Central Health Score Card (4 cols) */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-3 left-4 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
            <Database className="w-3 h-3 text-cyan-400" />
            <span>Dataset Vehicle Health</span>
          </div>
          <HealthScore
            score={currentVehicleState.overallHealth}
            status={currentVehicleState.statusLabel}
            subtitle={currentVehicleState.healthMessage}
            size={220}
          />
        </div>

        {/* 4 Major Health Cards Grid (8 cols) */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <HealthCard
            title="Battery Health (SOH)"
            value={`${currentVehicleState.batteryHealth}%`}
            status={isCritical ? 'Critical' : isWarning ? 'Degraded' : 'Healthy'}
            trend={currentVehicleState.batteryTrend}
            trendDirection={isCritical || isWarning ? 'down' : 'up'}
            icon={BatteryCharging}
            accentColor={isCritical ? 'rose' : isWarning ? 'amber' : 'emerald'}
            onClick={() => onNavigate('battery')}
          />

          <HealthCard
            title="Motor Efficiency"
            value={`${currentVehicleState.motorHealth}%`}
            status={isCritical ? 'Derated' : isWarning ? 'Elevated Load' : 'Nominal'}
            trend={currentVehicleState.motorTrend}
            trendDirection={isCritical ? 'down' : isWarning ? 'neutral' : 'up'}
            icon={Car}
            accentColor={isCritical ? 'rose' : isWarning ? 'amber' : 'cyan'}
            onClick={() => onNavigate('vehicle')}
          />

          <HealthCard
            title="Pack Temperature"
            value={`${currentVehicleState.temperature}`}
            unit="°C"
            status={currentVehicleState.tempStatus}
            trend={isCritical ? '🚨 Overheat warning' : isWarning ? '↑ Elevated temperature' : 'Uniform dissipation'}
            trendDirection={isCritical || isWarning ? 'down' : 'up'}
            icon={Thermometer}
            accentColor={isCritical ? 'rose' : isWarning ? 'amber' : 'cyan'}
            onClick={() => onNavigate('battery')}
          />

          <HealthCard
            title="Remaining Range"
            value={`${currentVehicleState.remainingRange}`}
            unit="km"
            status={isCritical ? 'Restricted' : isWarning ? 'Derated' : 'Est. Range'}
            trend={currentVehicleState.rangeTrend}
            trendDirection={isCritical || isWarning ? 'down' : 'up'}
            icon={Navigation}
            accentColor={isCritical ? 'rose' : isWarning ? 'amber' : 'emerald'}
            onClick={() => onNavigate('analytics')}
          />
        </div>
      </div>

      {/* 4. AI & Ground-Truth Prediction Card (Clear Distinction) */}
      <div className={`p-6 rounded-2xl border transition-all duration-300 ${
        isCritical
          ? 'glass-panel-rose border-rose-500/40 shadow-glow-rose'
          : isWarning
          ? 'glass-panel-amber border-amber-500/40 shadow-glow-amber'
          : 'glass-panel border-cyan-500/30 shadow-glow-cyan'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-2">
              <BrainCircuit className={`w-5 h-5 ${isCritical ? 'text-rose-400' : isWarning ? 'text-amber-400' : 'text-cyan-400'}`} />
              <h3 className="text-lg font-bold text-white tracking-tight uppercase font-mono">
                Dataset Status & Trained ML Model Comparison
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ground-truth values from ev_guardian_middle_ground_final.csv alongside live inferences from trained XGBoost & Isolation Forest models
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold uppercase border ${
              isCritical
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : isWarning
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}>
              ● {latest.Failure_Risk || 'LOW'} RISK • {latest.Predicted_Failure || 'No Failure'}
            </span>
          </div>
        </div>

        {/* Prediction Comparison Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 space-y-3">
            {/* Ground Truth Pill */}
            <div className="p-3.5 rounded-xl bg-dark-950/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <Database className="w-3.5 h-3.5" />
                  Dataset Ground-Truth Values:
                </span>
                <span className="font-mono text-slate-400">Timestamp: {latest.Timestamp || 'N/A'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Predicted Failure</span>
                  <span className={`font-bold ${latest.Predicted_Failure !== 'No Failure' ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {latest.Predicted_Failure || 'No Failure'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Failure Risk</span>
                  <span className={`font-bold ${isCritical ? 'text-rose-400' : isWarning ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {latest.Failure_Risk || 'Low'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Health Score</span>
                  <span className="font-bold text-white">
                    {Number(latest.Vehicle_Health_Score || 0).toFixed(1)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Remaining RUL</span>
                  <span className="font-bold text-cyan-300">
                    {Math.round(Number(latest.Remaining_Useful_Life_Days || 0))} Days
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800/60 flex items-start gap-1.5 text-slate-300">
                <span className="font-semibold text-cyan-400 shrink-0">Preventive Action:</span>
                <span>{latest.Preventive_Measure || 'Routine maintenance and periodic monitoring.'}</span>
              </div>
            </div>

            {/* Live ML Models Inference Pill */}
            {mlPreds?.models_loaded && (
              <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1 border-b border-cyan-500/20">
                  <span className="font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                    <BrainCircuit className="w-3.5 h-3.5" />
                    Live ML Model Inference (XGBoost & Isolation Forest):
                  </span>
                  <span className="font-mono text-cyan-400 text-[10px]">Trained Models</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">ML Health Score</span>
                    <span className="font-bold text-white">{mlPreds.vehicle_health_score}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">ML Battery SOH</span>
                    <span className="font-bold text-emerald-400">{mlPreds.battery_soh}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">ML Est. Range</span>
                    <span className="font-bold text-cyan-300">{mlPreds.estimated_range_km} km</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">ML Failure Risk</span>
                    <span className={`font-bold ${mlPreds.failure_risk === 'High' ? 'text-rose-400' : mlPreds.failure_risk === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {mlPreds.failure_risk}
                    </span>
                  </div>
                </div>
                <div className="pt-1 text-[11px] text-slate-300 flex items-center justify-between">
                  <span>Anomaly Status: <strong className={mlPreds.is_anomaly ? 'text-rose-400' : 'text-emerald-400'}>{mlPreds.is_anomaly ? 'Outlier Flagged' : 'Nominal Inlier'}</strong> (Score: {mlPreds.anomaly_score})</span>
                  <span className="text-slate-400 text-[10px]">XGBoost Model Pipeline</span>
                </div>
              </div>
            )}
          </div>

          <div className="md:col-span-4 flex flex-col items-center sm:items-end justify-center">
            <button
              onClick={handleOpenAiAnalysis}
              className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg transition-all ${
                isCritical
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-glow-rose'
                  : isWarning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-glow-amber'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-cyan'
              }`}
            >
              <span>View Full AI Diagnostics</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono text-slate-500 mt-2 text-center sm:text-right">
              Integrated Models: XGBoost R²=0.862 • Isolation Forest
            </span>
          </div>
        </div>
      </div>

      {/* 5. Environmental, Road & Operating Context (Requirement 5 & 10) */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-800">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs sm:text-sm font-bold text-white font-mono uppercase tracking-wider">
              Environmental, Road & Driving Context
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Recorded CAN Telemetry
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 text-xs font-mono">
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Ambient Temp</span>
            <span className="text-base font-bold text-white">{Number(latest.Ambient_Temperature || 0).toFixed(1)} °C</span>
          </div>
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Humidity</span>
            <span className="text-base font-bold text-cyan-300">{Number(latest.Humidity || 0).toFixed(1)} %</span>
          </div>
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Road Type</span>
            <span className="text-base font-bold text-white">{latest.Road_Type || 'City'}</span>
          </div>
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Traffic Level</span>
            <span className="text-base font-bold text-white">{latest.Traffic_Level || 'Medium'}</span>
          </div>
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Road Slope</span>
            <span className="text-base font-bold text-amber-400">{Number(latest.Road_Slope || 0).toFixed(1)} °</span>
          </div>
          <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Driving Style</span>
            <span className="text-base font-bold text-emerald-400">{latest.Driving_Style || 'Normal'} ({Math.round(Number(latest.Driving_Score || 0))})</span>
          </div>
        </div>
      </div>

      {/* 6. Live Vehicle Parameters (12+ Real CAN Sensors) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight uppercase font-mono">
              Live Vehicle Telemetry Parameters
            </h3>
            <p className="text-xs text-slate-400">
              Synchronous streaming metrics across High-Voltage (HV) powertrain & chassis ({selectedVehicleId})
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-400">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>10 Hz Live</span>
          </div>
        </div>

        <LiveParametersGrid parameters={currentVehicleState.liveParameters} />
      </div>

      {/* 7. Quick Nav Footnotes (Recent Trips & Recommendations shortcuts) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div 
          onClick={() => onNavigate('trips')}
          className="glass-panel p-4 rounded-xl border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-800 text-cyan-400 group-hover:scale-105 transition-transform">
              <Navigation className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white">Recorded Trips History ({selectedVehicleId})</span>
              <p className="text-[11px] text-slate-400">
                {latest.Distance_Travelled ? `${Number(latest.Distance_Travelled).toFixed(1)} km recorded • ${Math.round(Number(latest.Energy_Consumption_Wh_per_km || 140))} Wh/km` : 'View journey logs'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-300 transition-colors" />
        </div>

        <div 
          onClick={() => onNavigate('recommendations')}
          className="glass-panel p-4 rounded-xl border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-800 text-amber-400 group-hover:scale-105 transition-transform">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white">Smart Actionable Recommendations</span>
              <p className="text-[11px] text-slate-400">
                {latest.Preventive_Measure ? latest.Preventive_Measure.slice(0, 50) + '...' : 'Subsystem advisories'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-colors" />
        </div>
      </div>
    </div>
  );
};
