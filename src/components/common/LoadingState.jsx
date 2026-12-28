import React from 'react';
import { RefreshCw } from 'lucide-react';

export const LoadingState = ({ message = 'Synchronizing with vehicle telemetry...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-white shadow-ev-card border border-ev-border/70">
      <RefreshCw className="w-8 h-8 text-ev-primary animate-spin mb-3" />
      <p className="text-sm font-medium text-ev-text">{message}</p>
      <span className="text-xs text-ev-muted mt-1">EV Guardian Telemetry</span>
    </div>
  );
};
