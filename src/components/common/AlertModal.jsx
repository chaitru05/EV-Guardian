import React from 'react';
import { AlertTriangle, AlertOctagon, CheckCircle2, X, ArrowRight } from 'lucide-react';

export const AlertModal = ({
  isOpen,
  onClose,
  onViewDetails,
  severity = 'warning',
  title = 'Fault Predicted',
  subtitle = 'Battery Fault Risk Detected',
  riskProbability = 73,
  predictedIssue = 'Abnormal battery behaviour detected.',
  recommendation = 'Schedule battery inspection.'
}) => {
  if (!isOpen) return null;

  let theme = {
    panelClass: 'bg-white border border-[#F5D598]',
    icon: <AlertTriangle className="w-7 h-7 text-[#E9A11B]" />,
    badgeBg: 'bg-[#FEF3C7] text-[#8A5800]',
    headerColor: 'text-ev-text',
    btnPrimary: 'bg-[#E9A11B] hover:bg-amber-500 text-white',
    iconContainer: 'bg-[#FEF3C7]'
  };

  if (severity === 'critical') {
    theme = {
      panelClass: 'bg-white border border-[#F3B8B8]',
      icon: <AlertOctagon className="w-7 h-7 text-[#DC4545]" />,
      badgeBg: 'bg-[#FEE2E2] text-[#991B1B]',
      headerColor: 'text-ev-text',
      btnPrimary: 'bg-[#DC4545] hover:bg-red-600 text-white',
      iconContainer: 'bg-[#FEE2E2]'
    };
  } else if (severity === 'healthy') {
    theme = {
      panelClass: 'bg-white border border-[#BFE3CB]',
      icon: <CheckCircle2 className="w-7 h-7 text-[#16834A]" />,
      badgeBg: 'bg-[#E5F4EA] text-[#12452F]',
      headerColor: 'text-ev-text',
      btnPrimary: 'bg-ev-primary hover:bg-ev-primaryHover text-white',
      iconContainer: 'bg-[#E5F4EA]'
    };
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
      <div className={`relative w-full max-w-lg rounded-2xl p-6 sm:p-8 shadow-ev-elevated ${theme.panelClass}`}>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-ev-muted hover:text-ev-text rounded-lg hover:bg-ev-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl ${theme.iconContainer}`}>
            {theme.icon}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.badgeBg}`}>
                {severity === 'critical' ? 'Critical Alert' : severity === 'warning' ? 'Predictive Warning' : 'System Nominal'}
              </span>
              {riskProbability !== undefined && (
                <span className="text-xs text-ev-muted">
                  Risk: <strong className="text-ev-text">{riskProbability}%</strong>
                </span>
              )}
            </div>
            <h3 className={`mt-2 text-xl font-bold tracking-tight ${theme.headerColor}`}>
              {title}
            </h3>
            <p className="text-sm text-ev-muted mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3 bg-ev-bg rounded-xl p-4">
          <div>
            <span className="text-xs font-semibold text-ev-muted">
              Detected Condition
            </span>
            <p className="text-sm text-ev-text mt-1">
              {predictedIssue}
            </p>
          </div>

          <div className="pt-2.5 border-t border-ev-border">
            <span className="text-xs font-semibold text-ev-dark">
              Recommended Action
            </span>
            <p className="text-sm text-ev-text mt-1 font-medium">
              {recommendation}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-ev-border bg-white hover:bg-ev-bg text-ev-text text-sm font-medium transition-colors"
          >
            Dismiss
          </button>
          {onViewDetails && (
            <button
              onClick={() => {
                onClose();
                onViewDetails();
              }}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${theme.btnPrimary}`}
            >
              <span>View AI Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
