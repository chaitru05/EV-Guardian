import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const EmptyState = ({
  title = 'No Abnormal Telemetry Detected',
  description = 'All systems and parameters are operating within established safety tolerances.',
  icon: Icon = ShieldCheck
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center rounded-2xl bg-white shadow-ev-card border border-ev-border/70">
      <div className="p-4 rounded-xl bg-ev-light text-ev-primary mb-3">
        <Icon className="w-8 h-8" />
      </div>
      <h4 className="text-base font-semibold text-ev-text">{title}</h4>
      <p className="text-sm text-ev-muted max-w-sm mt-1">{description}</p>
    </div>
  );
};
