import React from 'react';

export const SensorCard = ({
  label,
  value,
  unit,
  status = 'optimal',
  min = 0,
  max = 100,
  icon: Icon
}) => {
  const numericVal = typeof value === 'number' ? value : parseFloat(value);
  const fillPct = !isNaN(numericVal) && max > min
    ? Math.min(100, Math.max(0, ((numericVal - min) / (max - min)) * 100))
    : 50;

  let statusBadge = 'text-[#193326] bg-white';
  let barColor = 'bg-[#16834A]';

  if (status === 'warning' || status === 'moderate' || status === 'elevated' || status === 'high') {
    statusBadge = 'text-[#8A5800] bg-[#FEF3C7]';
    barColor = 'bg-[#E9A11B]';
  } else if (status === 'critical' || status === 'severe' || status === 'unstable' || status === 'derated') {
    statusBadge = 'text-[#991B1B] bg-[#FEE2E2]';
    barColor = 'bg-[#DC4545]';
  } else if (status === 'optimal' || status === 'healthy' || status === 'efficient' || status === 'smooth') {
    statusBadge = 'text-[#193326] bg-white';
    barColor = 'bg-[#16834A]';
  }

  return (
    <div className="rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] shadow-ev-card p-4 transition-shadow hover:shadow-ev-elevated">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <div className="p-1.5 rounded-lg bg-white text-[#16834A] shrink-0">
              <Icon className="w-4 h-4" />
            </div>
          )}
          <span className="text-xs font-medium text-[#193326]/80 truncate" title={label}>
            {label}
          </span>
        </div>

        <span className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded-full shrink-0 ${statusBadge}`}>
          {status}
        </span>
      </div>

      <div className="mt-3 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-[#193326] tabular-nums tracking-tight">
          {value}
        </span>
        <span className="text-xs font-medium text-[#68776D]">{unit}</span>
      </div>

      <div className="mt-2.5 w-full bg-white rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${fillPct}%` }}
        />
      </div>
    </div>
  );
};
