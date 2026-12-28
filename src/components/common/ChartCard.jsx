import React from 'react';

export const ChartCard = ({
  title,
  subtitle,
  badge,
  badgeColor = 'emerald',
  children,
  actionRight,
  className = ''
}) => {
  const badgeClasses = {
    cyan: 'bg-ev-light text-ev-dark',
    emerald: 'bg-ev-light text-ev-dark',
    amber: 'bg-[#FEF3C7] text-[#8A5800]',
    rose: 'bg-[#FEE2E2] text-[#991B1B]',
    info: 'bg-[#E0F2FE] text-[#075985]'
  };

  return (
    <div className={`rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-5 md:p-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base md:text-lg font-semibold text-ev-text tracking-tight">
              {title}
            </h3>
            {badge && (
              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${badgeClasses[badgeColor] || badgeClasses.emerald}`}>
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-ev-muted mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        {actionRight && (
          <div className="flex items-center gap-2">
            {actionRight}
          </div>
        )}
      </div>

      <div className="w-full">
        {children}
      </div>
    </div>
  );
};
