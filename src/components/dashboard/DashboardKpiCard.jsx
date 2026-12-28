import React from 'react';

const TONE_CLASSES = {
  healthy: {
    badge: 'bg-white text-[#193326]',
    icon: 'bg-white text-[#16834A]',
    bar: 'bg-[#16834A]'
  },
  warning: {
    badge: 'bg-[#FEF3C7] text-[#8A5800]',
    icon: 'bg-white text-[#C87F0A]',
    bar: 'bg-[#E9A11B]'
  },
  critical: {
    badge: 'bg-[#FEE2E2] text-[#991B1B]',
    icon: 'bg-white text-[#DC4545]',
    bar: 'bg-[#DC4545]'
  },
  neutral: {
    badge: 'bg-white text-[#193326]',
    icon: 'bg-white text-[#16834A]',
    bar: 'bg-[#16834A]'
  }
};

/**
 * Pale green KPI card (#E4F0E6) designed to stand out cleanly from the #F1F6F1 canvas.
 */
export const DashboardKpiCard = ({
  title,
  value,
  unit = '',
  statusLabel,
  subtitle,
  tone = 'neutral',
  icon: Icon,
  progressPercent,
  onClick
}) => {
  const styles = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] shadow-ev-card p-5 flex flex-col justify-between transition-all ${
        onClick
          ? 'hover:bg-[#DCEFE1] hover:border-[#16834A]/35 hover:shadow-ev-elevated cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#16834A]/30'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-sm font-medium text-[#193326]/80 block">
            {title}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-[#193326] tabular-nums tracking-tight">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-medium text-[#68776D]">{unit}</span>
            )}
          </div>
        </div>

        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 shadow-sm ${styles.icon}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {typeof progressPercent === 'number' && !Number.isNaN(progressPercent) && (
        <div className="mt-4 w-full h-2 rounded-full bg-white/90 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
          />
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#D6E3D8] flex items-center justify-between gap-2 text-xs">
        {statusLabel ? (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold ${styles.badge}`}>
            {statusLabel}
          </span>
        ) : (
          <span />
        )}
        {subtitle && (
          <span className="text-[#68776D] font-medium truncate">{subtitle}</span>
        )}
      </div>
    </Wrapper>
  );
};
