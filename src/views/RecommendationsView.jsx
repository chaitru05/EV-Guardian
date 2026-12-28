import React from 'react';
import { useVehicle } from '../context/VehicleContext';
import { TrendingUp, ArrowRight, Sparkles } from 'lucide-react';

export const RecommendationsView = ({ onNavigate }) => {
  const { recommendationsList } = useVehicle();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ev-border">
        <div>
          <span className="text-xs font-semibold text-ev-primary">
            Prescriptive Maintenance
          </span>
          <h1 className="text-2xl font-bold text-ev-text tracking-tight mt-0.5">
            Smart Recommendations
          </h1>
          <p className="text-sm text-ev-muted mt-0.5">
            Actionable guidance to protect battery lifespan and prevent vehicle faults.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-ev-light text-ev-dark flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-ev-primary" />
            <span>Active Advisories</span>
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {recommendationsList.map((rec) => {
          const isHigh = rec.priority === 'High Priority';
          const isMed = rec.priority === 'Medium Priority';

          let badgeStyle = 'bg-ev-light text-ev-dark';
          if (isHigh) {
            badgeStyle = 'bg-[#FEE2E2] text-[#991B1B]';
          } else if (isMed) {
            badgeStyle = 'bg-[#FEF3C7] text-[#8A5800]';
          }

          return (
            <div
              key={rec.id}
              className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-ev-border">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeStyle}`}>
                      {rec.priority}
                    </span>
                    <span className="text-xs text-ev-muted">
                      Subsystem: <strong className="text-ev-text">{rec.category}</strong>
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-ev-text">
                    {rec.title}
                  </h3>

                  <p className="text-xs text-ev-muted">
                    Trigger: {rec.triggerCondition}
                  </p>
                </div>

                <div className="shrink-0">
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-ev-bg text-ev-dark">
                    {rec.status}
                  </span>
                </div>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-ev-bg text-xs text-ev-muted leading-relaxed">
                <strong className="text-ev-dark block mb-1">
                  Diagnosis
                </strong>
                {rec.diagnosis}
              </div>

              <div className="mt-4 space-y-2">
                <span className="text-xs font-semibold text-ev-text block">
                  Recommended Steps
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rec.actionPoints.map((action, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-ev-bg flex items-start gap-2.5 text-xs text-ev-text"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-ev-primary mt-1.5 shrink-0" />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-ev-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-ev-primary font-semibold">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span>{rec.estimatedImpact}</span>
                </div>

                <button
                  onClick={() => onNavigate(rec.subsystem.toLowerCase() === 'battery' ? 'battery' : 'vehicle')}
                  className="px-4 py-2 rounded-xl bg-ev-bg hover:bg-ev-light text-ev-dark text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors self-start sm:self-auto"
                >
                  <span>Verify Telemetry</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
