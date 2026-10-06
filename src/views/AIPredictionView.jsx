import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { RiskIndicator } from '../components/common/RiskIndicator';
import { DigitalTwinPipeline } from '../components/common/DigitalTwinPipeline';
import { FaultDetailModal } from '../components/modules/FaultDetailModal';
import { 
  BrainCircuit, 
  ShieldAlert, 
  BatteryCharging, 
  Car, 
  Activity, 
  Gauge, 
  ArrowRight, 
  Info, 
  Sparkles,
  Layers,
  Cpu,
  CheckCircle2,
  Database,
  ShieldCheck,
  Flame,
  AlertTriangle,
  AlertOctagon
} from 'lucide-react';

export const AIPredictionView = () => {
  const { 
    selectedVehicleId,
    vehicleData,
    currentPredictionState, 
    simulationPreset, 
    selectedFaultDetail, 
    setSelectedFaultDetail 
  } = useVehicle();

  const { overallRisk, faults, datasetGroundTruth, mlModelPredictions } = currentPredictionState;
  const latest = vehicleData?.latest || {};
  const ml = mlModelPredictions || {};

  const iconMapping = {
    battery: BatteryCharging,
    motor: Car,
    performance: Activity,
    operational: Gauge
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" />
            <span>Dataset Ground Truth & Trained ML Model Inferences</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">
            FAULT & HEALTH PREDICTION ({selectedVehicleId})
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Displaying dataset-provided values from ev_guardian_middle_ground_final.csv alongside live inferences from the project's trained ML models.
          </p>
        </div>

        <div>
          <RiskIndicator level={overallRisk.level} probability={overallRisk.probability} size="md" />
        </div>
      </div>

      {/* Digital Twin Pipeline Stepper */}
      <DigitalTwinPipeline
        currentStage={overallRisk.level === 'HIGH' ? 6 : overallRisk.level === 'MEDIUM' ? 5 : 4}
        latency="14.2 ms"
      />

      {/* Dual Section: Dataset Values vs Trained ML Model Inferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Card A: Dataset-Provided Values */}
        <div className="glass-panel p-6 rounded-2xl border border-cyan-500/40 shadow-glow-cyan flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="text-base font-bold text-white font-mono uppercase">
                    1. Dataset-Provided Values
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Source: ev_guardian_middle_ground_final.csv
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                Ground Truth
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-mono">
              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase text-slate-400 block">Failure Risk</span>
                <span className={`text-lg font-bold ${
                  latest.Failure_Risk === 'High' ? 'text-rose-400' : latest.Failure_Risk === 'Medium' ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {latest.Failure_Risk || 'Low'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase text-slate-400 block">Predicted Failure</span>
                <span className={`text-base font-bold truncate block ${
                  latest.Predicted_Failure && latest.Predicted_Failure !== 'No Failure' ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {latest.Predicted_Failure || 'No Failure'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase text-slate-400 block">Vehicle Health Score</span>
                <span className="text-lg font-bold text-white">
                  {Number(latest.Vehicle_Health_Score || 0).toFixed(1)} / 100
                </span>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase text-slate-400 block">Remaining Useful Life</span>
                <span className="text-lg font-bold text-cyan-300">
                  {Math.round(Number(latest.Remaining_Useful_Life_Days || 0))} Days
                </span>
              </div>
            </div>

            <div className="mt-4 p-3.5 rounded-xl bg-dark-950/80 border border-slate-800 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Dataset Preventive Measure:
              </span>
              <p className="text-slate-200 font-medium">
                {latest.Preventive_Measure || 'Routine maintenance and periodic monitoring'}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Vehicle: <strong className="text-white">{latest.Vehicle_ID || selectedVehicleId}</strong></span>
            <span>Recorded: {latest.Timestamp || 'Latest'}</span>
          </div>
        </div>

        {/* Card B: Live Trained ML Model Predictions */}
        <div className="glass-panel p-6 rounded-2xl border border-indigo-500/40 shadow-[0_0_20px_-5px_rgba(99,102,241,0.2)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-base font-bold text-white font-mono uppercase">
                    2. Trained ML Model Inferences
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Models in: ML MODEL 1/models_final
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                Live Inference
              </span>
            </div>

            {ml?.models_loaded ? (
              <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-mono">
                <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 block">XGBoost Health Score</span>
                  <span className="text-lg font-bold text-white">{ml.vehicle_health_score} / 100</span>
                  <span className="text-[9px] text-slate-500 block">R² = 0.862</span>
                </div>

                <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 block">XGBoost Battery SOH</span>
                  <span className="text-lg font-bold text-emerald-400">{ml.battery_soh}%</span>
                  <span className="text-[9px] text-slate-500 block">R² = 0.947</span>
                </div>

                <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 block">XGBoost Est. Range</span>
                  <span className="text-lg font-bold text-cyan-300">{ml.estimated_range_km} km</span>
                  <span className="text-[9px] text-slate-500 block">R² = 0.959</span>
                </div>

                <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-400 block">XGBoost Failure Risk</span>
                  <span className={`text-lg font-bold ${
                    ml.failure_risk === 'High' ? 'text-rose-400' : ml.failure_risk === 'Medium' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {ml.failure_risk}
                  </span>
                  <span className="text-[9px] text-slate-500 block">Acc: 79.0% • AUC: 0.927</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-dark-900/80 border border-slate-800 text-xs text-slate-400 mt-4">
                Connecting to backend ML models...
              </div>
            )}

            {ml?.failure_probabilities && (
              <div className="mt-4 p-3.5 rounded-xl bg-dark-950/80 border border-slate-800 text-xs font-mono">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  XGBoost Classifier Probabilities:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded bg-dark-900 border border-emerald-500/20 text-center">
                    <span className="text-[10px] text-slate-400 block">Low Risk</span>
                    <span className="text-sm font-bold text-emerald-400">{ml.failure_probabilities.Low}%</span>
                  </div>
                  <div className="p-2 rounded bg-dark-900 border border-amber-500/20 text-center">
                    <span className="text-[10px] text-slate-400 block">Medium</span>
                    <span className="text-sm font-bold text-amber-400">{ml.failure_probabilities.Medium}%</span>
                  </div>
                  <div className="p-2 rounded bg-dark-900 border border-rose-500/20 text-center">
                    <span className="text-[10px] text-slate-400 block">High Risk</span>
                    <span className="text-sm font-bold text-rose-400">{ml.failure_probabilities.High}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Isolation Forest Anomaly: <strong className={ml?.is_anomaly ? 'text-rose-400' : 'text-emerald-400'}>{ml?.is_anomaly ? 'Anomaly Flagged' : 'Normal'}</strong></span>
            <span>Score: {ml?.anomaly_score || 0}</span>
          </div>
        </div>

      </div>

      {/* 4 Prediction Domain Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {faults.map((fault) => {
          const Icon = iconMapping[fault.id] || BrainCircuit;
          const isHigh = fault.riskLevel === 'HIGH' || fault.probability >= 70;
          const isMed = fault.riskLevel === 'MEDIUM' || (fault.probability >= 30 && fault.probability < 70);

          let cardBorder = 'border-slate-800 hover:border-cyan-500/40';
          let progressColor = 'bg-emerald-400';
          let badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';

          if (isHigh) {
            cardBorder = 'border-rose-500/40 hover:border-rose-500/70 shadow-[0_0_20px_-5px_rgba(239,68,68,0.2)]';
            progressColor = 'bg-rose-500';
            badgeClass = 'bg-rose-500/20 text-rose-300 border-rose-500/40';
          } else if (isMed) {
            cardBorder = 'border-amber-500/40 hover:border-amber-500/70 shadow-[0_0_20px_-5px_rgba(245,158,11,0.2)]';
            progressColor = 'bg-amber-400';
            badgeClass = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
          }

          return (
            <div
              key={fault.id}
              className={`glass-panel p-6 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${cardBorder}`}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-800/80">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-800 text-cyan-400 border border-slate-700">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {fault.title}
                      </h3>
                      <span className="text-xs text-slate-400 font-mono">
                        Telemetry Observer: {fault.modelMetadata?.algorithm.split(' ')[0] || 'Ensemble'}
                      </span>
                    </div>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase border ${badgeClass}`}>
                    {fault.riskLevel} RISK
                  </span>
                </div>

                {/* Probability Meter */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-slate-400">Risk Probability:</span>
                    <span className="text-base font-bold text-white">{fault.probability}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                      style={{ width: `${fault.probability}%` }}
                    />
                  </div>
                </div>

                {/* Short explanation */}
                <p className="text-xs text-slate-300 mt-4 line-clamp-2 leading-relaxed">
                  {fault.shortExplanation}
                </p>

                {/* Abnormal parameters badges snippet */}
                {fault.detectedAbnormalParameters && fault.detectedAbnormalParameters.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {fault.detectedAbnormalParameters.map((param, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-dark-900 border border-amber-500/30 text-amber-300">
                        ⚠ {param}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-500">
                  Confidence: {fault.modelMetadata?.confidenceInterval || '98%'}
                </span>

                <button
                  onClick={() => setSelectedFaultDetail(fault)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 hover:border-cyan-500/40 border border-slate-700 text-cyan-400 text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Engineering Architecture & Model Specification Card */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold text-white font-mono uppercase">
            Trained Machine Learning Model Architecture (ML MODEL 1)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-dark-900/80 border border-slate-800 space-y-1.5">
            <span className="font-bold text-cyan-400 font-mono block uppercase">1. XGBoost Regressors (SOH, Health, Range)</span>
            <p className="text-slate-300 leading-relaxed">
              Trained on 44 engineered CAN bus features from the dataset. Health Score achieves R²=0.862; Battery SOH achieves R²=0.947; Estimated Range achieves R²=0.959.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900/80 border border-slate-800 space-y-1.5">
            <span className="font-bold text-emerald-400 font-mono block uppercase">2. XGBoost Failure Risk Classifier</span>
            <p className="text-slate-300 leading-relaxed">
              Multiclass classifier with scikit-learn preprocessing pipeline. Predicts Low, Medium, and High failure risk classes with 79.0% accuracy and 0.927 ROC-AUC.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900/80 border border-slate-800 space-y-1.5">
            <span className="font-bold text-amber-400 font-mono block uppercase">3. Isolation Forest Anomaly Detection</span>
            <p className="text-slate-300 leading-relaxed">
              Unsupervised tree-based anomaly detector calibrated to identify anomalous multivariate outliers in electrochemical impedance and thermal drift.
            </p>
          </div>
        </div>
      </div>

      {/* Fault Detail Deep-Dive Modal */}
      {selectedFaultDetail && (
        <FaultDetailModal
          fault={selectedFaultDetail}
          onClose={() => setSelectedFaultDetail(null)}
        />
      )}
    </div>
  );
};
