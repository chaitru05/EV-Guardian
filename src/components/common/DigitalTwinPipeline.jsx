import React from 'react';
import { Cpu, Activity, Filter, BrainCircuit, AlertTriangle, Lightbulb } from 'lucide-react';

export const DigitalTwinPipeline = ({ currentStage = 4, latency = '14 ms' }) => {
  const pipelineSteps = [
    { id: 1, label: 'EV Sensors', sub: 'CAN Bus 10Hz', icon: Activity },
    { id: 2, label: 'Preprocessing', sub: 'Signal Filtering', icon: Filter },
    { id: 3, label: 'Feature Eng.', sub: 'Thermal & Voltage', icon: Cpu },
    { id: 4, label: 'Anomaly Detect', sub: 'Isolation Forest', icon: BrainCircuit },
    { id: 5, label: 'Fault Predict', sub: 'XGBoost Model', icon: AlertTriangle },
    { id: 6, label: 'Smart Action', sub: 'Advisory Output', icon: Lightbulb },
  ];

  return (
    <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-5 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-ev-border">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-ev-primary" />
          <h4 className="text-sm font-semibold text-ev-text">
            Telemetry & Predictive Inference Pipeline
          </h4>
        </div>
        <div className="flex items-center gap-3 text-xs text-ev-muted">
          <span className="flex items-center gap-1.5 text-ev-dark font-medium">
            <span className="w-2 h-2 rounded-full bg-ev-primary" />
            Active Sync
          </span>
          <span className="text-ev-primary font-semibold">Latency: {latency}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {pipelineSteps.map((step) => {
          const Icon = step.icon;
          const isActive = step.id <= currentStage;
          const isCurrent = step.id === currentStage;

          return (
            <div
              key={step.id}
              className={`p-3 rounded-xl transition-colors flex flex-col items-center text-center ${
                isCurrent
                  ? 'bg-ev-light border border-ev-primary/40'
                  : isActive
                  ? 'bg-ev-bg'
                  : 'bg-ev-bg/50 opacity-60'
              }`}
            >
              <div
                className={`p-2 rounded-lg mb-2 ${
                  isCurrent
                    ? 'bg-ev-primary text-white'
                    : isActive
                    ? 'bg-white text-ev-primary shadow-sm'
                    : 'bg-white text-ev-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <span className="text-xs font-semibold text-ev-text">
                {step.label}
              </span>
              <span className="text-[11px] text-ev-muted mt-0.5">
                {step.sub}
              </span>

              <div className="mt-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-white text-ev-dark">
                Stage {step.id}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
