import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export const HealthCard = ({
  title,
  value,
  unit = '',
  status = 'Optimal',
  trend = '',
  trendDirection = 'up',
  icon: Icon,
  accentColor = 'emerald',
  onClick
}) => {
  const colorMap = {
    cyan: {
      iconBg: 'bg-white text-[#16834A]',
      statusText: 'text-[#193326]'
    },
    emerald: {
      iconBg: 'bg-white text-[#16834A]',
      statusText: 'text-[#193326]'
    },
    amber: {
      iconBg: 'bg-white text-[#C87F0A]',
      statusText: 'text-[#8A5800]'
    },
    rose: {
      iconBg: 'bg-white text-[#DC4545]',
      statusText: 'text-[#991B1B]'
    }
  };

  const scheme = colorMap[accentColor] || colorMap.emerald;

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl bg-[#E4F0E6] border border-[#D6E3D8] shadow-ev-card p-5 transition-all ${onClick ? 'cursor-pointer hover:bg-[#DCEFE1] hover:shadow-ev-elevated' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-medium text-[#193326]/80">
            {title}
          </span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold text-[#193326] tabular-nums tracking-tight">
              {value}
            </span>
            {unit && <span className="text-base font-medium text-[#68776D]">{unit}</span>}
          </div>
        </div>

        <div className={`p-3 rounded-xl shadow-sm ${scheme.iconBg}`}>
          {Icon && <Icon className="w-6 h-6" />}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#D6E3D8] flex items-center justify-between text-xs">
        <span className={`font-semibold ${scheme.statusText}`}>
          {status}
        </span>

        {trend && (
          <div className="flex items-center gap-1 text-[#68776D] font-medium">
            {trendDirection === 'up' && <TrendingUp className="w-3.5 h-3.5 text-[#16834A]" />}
            {trendDirection === 'down' && <TrendingDown className="w-3.5 h-3.5 text-[#DC4545]" />}
            {trendDirection === 'neutral' && <Minus className="w-3.5 h-3.5 text-[#68776D]" />}
            <span>{trend}</span>
          </div>
        )}
      </div>
    </div>
  );
};
