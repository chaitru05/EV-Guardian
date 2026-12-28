import React from 'react';

export const RiskIndicator = ({ level = 'LOW', probability, size = 'md' }) => {
  let colorStyles = {
    bg: 'bg-[#E5F4EA] text-[#12452F]',
    dot: 'bg-[#16834A]'
  };

  if (level === 'HIGH' || (probability && probability >= 70)) {
    colorStyles = {
      bg: 'bg-[#FEE2E2] text-[#991B1B]',
      dot: 'bg-[#DC4545]'
    };
  } else if (level === 'MEDIUM' || (probability && probability >= 30)) {
    colorStyles = {
      bg: 'bg-[#FEF3C7] text-[#8A5800]',
      dot: 'bg-[#E9A11B]'
    };
  }

  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1.5 text-xs md:text-sm';

  return (
    <div className={`inline-flex items-center gap-2 rounded-full font-semibold ${padding} ${colorStyles.bg}`}>
      <span className={`w-2 h-2 rounded-full ${colorStyles.dot}`} />
      <span>{level} Risk</span>
      {probability !== undefined && (
        <span className="opacity-80 font-medium">({probability}%)</span>
      )}
    </div>
  );
};
