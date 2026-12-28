import React from 'react';
import { EV_THEME } from '../../theme/tokens';

/**
 * Circular Health Score Ring styled with Light EV Green tokens
 */
export const HealthScore = ({ score = 91, status = 'HEALTHY', size = 220, subtitle = 'Your vehicle is operating normally.' }) => {
  const radius = 80;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let strokeColor = EV_THEME.primaryGreen;
  let badgeBg = 'bg-white text-[#193326]';
  let statusDot = 'bg-[#16834A]';

  if (score < 60 || status === 'CRITICAL' || status === 'CRITICAL RISK') {
    strokeColor = EV_THEME.critical;
    badgeBg = 'bg-[#FEE2E2] text-[#991B1B]';
    statusDot = 'bg-[#DC4545]';
  } else if (score < 85 || status === 'WARNING' || status === 'WARNING RISK') {
    strokeColor = EV_THEME.warning;
    badgeBg = 'bg-[#FEF3C7] text-[#8A5800]';
    statusDot = 'bg-[#E9A11B]';
  }

  return (
    <div className="flex flex-col items-center justify-center p-4 text-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#FFFFFF"
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center">
          <div className="flex items-baseline font-bold tracking-tight text-[#193326] tabular-nums">
            <span className="text-5xl">{score}</span>
            <span className="text-xl text-[#68776D] font-medium ml-0.5">%</span>
          </div>
          <span className="text-xs font-medium text-[#68776D] mt-1">
            Vehicle Health
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-2">
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${badgeBg}`}>
          <span className={`w-2 h-2 rounded-full ${statusDot}`} />
          <span>{status}</span>
        </div>
        <p className="text-sm text-[#193326]/80 max-w-xs">
          {subtitle}
        </p>
      </div>
    </div>
  );
};
