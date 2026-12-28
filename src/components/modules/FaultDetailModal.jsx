import React from 'react';
import { X, AlertTriangle, Cpu, CheckCircle2 } from 'lucide-react';
import { RiskIndicator } from '../common/RiskIndicator';

export const FaultDetailModal = ({ fault, onClose }) => {
  if (!fault) return null;

  const isHighRisk = fault.riskLevel === 'HIGH' || fault.probability >= 70;
  const isMedRisk = fault.riskLevel === 'MEDIUM' || (fault.probability >= 30 && fault.probability < 70);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-8 border border-ev-border shadow-ev-elevated max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-ev-muted hover:text-ev-text rounded-lg hover:bg-ev-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8 pb-4 border-b border-ev-border">
          <div>
            <span className="text-xs font-medium text-ev-muted">
              Diagnostic Deep Dive
            </span>
            <h2 className="text-2xl font-bold tracking-tight mt-0.5 text-ev-text">
              {fault.title}
            </h2>
          </div>
          <div>
            <RiskIndicator level={fault.riskLevel} probability={fault.probability} size="md" />
          </div>
        </div>

        <div className="mt-5 p-4 rounded-xl bg-ev-bg">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-ev-muted font-medium">Predicted Fault Probability</span>
            <span className="text-base font-bold text-ev-text tabular-nums">{fault.probability}%</span>
          </div>
          <div className="w-full bg-white rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isHighRisk ? 'bg-[#DC4545]' : isMedRisk ? 'bg-[#E9A11B]' : 'bg-[#16834A]'
              }`}
              style={{ width: `${fault.probability}%` }}
            />
          </div>
        </div>

        <div className="mt-5">
          <h4 className="text-xs font-semibold text-ev-text mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[#E9A11B]" />
            <span>Detected Abnormal Parameters</span>
          </h4>
          {fault.detectedAbnormalParameters && fault.detectedAbnormalParameters.length > 0 ? (
            <div className="space-y-2">
              {fault.detectedAbnormalParameters.map((param, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FEF3C7] text-xs text-[#8A5800]"
                >
                  <span className="font-semibold">{param}</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/70">
                    Elevated
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-ev-light text-xs text-ev-dark flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-ev-primary" />
              <span>Zero abnormal parameters detected. All signals are within normal operating limits.</span>
            </div>
          )}
        </div>

        <div className="mt-5">
          <h4 className="text-xs font-semibold text-ev-text mb-1.5">
            Diagnostic Explanation
          </h4>
          <div className="p-4 rounded-xl bg-ev-bg text-xs leading-relaxed text-ev-muted">
            {fault.aiExplanation}
          </div>
        </div>

        {fault.featureImportance && fault.featureImportance.length > 0 && (
          <div className="mt-5">
            <h4 className="text-xs font-semibold text-ev-text mb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-ev-primary" />
              <span>Contributing Factors</span>
            </h4>
            <div className="space-y-2.5 bg-ev-bg p-4 rounded-xl">
              {fault.featureImportance.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ev-text font-medium">{item.feature}</span>
                    <span className="font-mono text-ev-muted font-semibold">{item.contribution}%</span>
                  </div>
                  <div className="w-full bg-white rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.direction === 'negative'
                          ? 'bg-[#DC4545]'
                          : item.direction === 'positive'
                          ? 'bg-[#16834A]'
                          : 'bg-[#0284C7]'
                      }`}
                      style={{ width: `${item.contribution}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 p-4 rounded-xl bg-ev-light">
          <span className="text-xs font-semibold text-ev-dark">
            Recommended Action
          </span>
          <p className="text-xs sm:text-sm text-ev-text mt-1 font-medium">
            {fault.recommendedAction}
          </p>
        </div>

        {fault.modelMetadata && (
          <div className="mt-5 pt-4 border-t border-ev-border flex flex-wrap items-center justify-between gap-3 text-xs text-ev-muted">
            <div>Model: <span className="text-ev-text font-medium">{fault.modelMetadata.algorithm}</span></div>
            <div>Inference: <span className="text-ev-primary font-medium">{fault.modelMetadata.inferenceLatency}</span></div>
            <div>Confidence: <span className="text-ev-dark font-semibold">{fault.modelMetadata.confidenceInterval}</span></div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-ev-bg hover:bg-ev-surface text-ev-text font-semibold text-xs transition-colors"
          >
            Close Diagnostics
          </button>
        </div>
      </div>
    </div>
  );
};
