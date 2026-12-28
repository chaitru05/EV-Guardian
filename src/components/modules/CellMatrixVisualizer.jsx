import React from 'react';
import { Layers } from 'lucide-react';

export const CellMatrixVisualizer = ({ cells = [] }) => {
  return (
    <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-ev-border">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-ev-primary" />
            <h4 className="text-base font-semibold text-ev-text">
              Battery Pack Cell Matrix (16-Cell Monitor)
            </h4>
          </div>
          <p className="text-xs text-ev-muted mt-0.5">
            Module-level voltage balancing & thermal gradient observer
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
          <span className="flex items-center gap-1.5 text-ev-text">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#16834A]" /> Nominal
          </span>
          <span className="flex items-center gap-1.5 text-ev-text">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#E9A11B]" /> Sag / Drift
          </span>
          <span className="flex items-center gap-1.5 text-ev-text">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#DC4545]" /> Overheat
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
        {cells.map((cell) => {
          let cellBg = 'bg-ev-bg';
          let voltColor = 'text-ev-text font-semibold';
          let tempColor = 'text-ev-muted';

          if (cell.status === 'warning') {
            cellBg = 'bg-[#FEF3C7]';
            voltColor = 'text-[#8A5800] font-bold';
            tempColor = 'text-[#9A6300] font-medium';
          } else if (cell.status === 'critical') {
            cellBg = 'bg-[#FEE2E2]';
            voltColor = 'text-[#991B1B] font-bold';
            tempColor = 'text-[#DC4545] font-medium';
          }

          return (
            <div
              key={cell.cellId}
              className={`p-2.5 rounded-xl text-center transition-colors ${cellBg}`}
            >
              <div className="text-[11px] font-medium text-ev-muted">
                {cell.cellId}
              </div>
              <div className={`text-xs font-mono mt-1 ${voltColor}`}>
                {cell.voltage}V
              </div>
              <div className={`text-[11px] font-mono mt-0.5 ${tempColor}`}>
                {cell.temperature}°C
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
