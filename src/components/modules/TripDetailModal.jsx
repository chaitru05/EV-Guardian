import React from 'react';
import { X, AlertTriangle, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { EV_THEME, CHART_AXIS_COLOR, CHART_TOOLTIP_STYLE } from '../../theme/tokens';

export const TripDetailModal = ({ trip, onClose }) => {
  if (!trip) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white p-6 sm:p-8 border border-ev-border shadow-ev-elevated max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-ev-muted hover:text-ev-text rounded-lg hover:bg-ev-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pb-4 border-b border-ev-border">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ev-light text-ev-dark">
              {trip.code}
            </span>
            <span className="text-xs text-ev-muted">{trip.date}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-ev-text mt-1.5">
            {trip.origin} → {trip.destination}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-ev-bg p-3.5 rounded-xl">
            <span className="text-xs text-ev-muted">Distance</span>
            <div className="mt-1 text-2xl font-bold text-ev-text tabular-nums">
              {trip.distanceKm} <span className="text-xs font-medium text-ev-muted">km</span>
            </div>
          </div>

          <div className="bg-ev-bg p-3.5 rounded-xl">
            <span className="text-xs text-ev-muted">Duration</span>
            <div className="mt-1 text-2xl font-bold text-ev-text tabular-nums">
              {trip.durationMin} <span className="text-xs font-medium text-ev-muted">min</span>
            </div>
          </div>

          <div className="bg-ev-bg p-3.5 rounded-xl">
            <span className="text-xs text-ev-muted">Avg Speed</span>
            <div className="mt-1 text-2xl font-bold text-ev-text tabular-nums">
              {trip.avgSpeedKmh} <span className="text-xs font-medium text-ev-muted">km/h</span>
            </div>
          </div>

          <div className="bg-ev-light p-3.5 rounded-xl">
            <span className="text-xs text-ev-dark">Battery Used</span>
            <div className="mt-1 text-2xl font-bold text-ev-primary tabular-nums">
              {trip.batteryUsedPct}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <div className="p-3 rounded-xl bg-ev-bg/60">
            <span className="text-xs text-ev-muted">Energy Consumption</span>
            <p className="text-sm font-semibold text-ev-text mt-0.5 tabular-nums">
              {trip.energyRateWhKm} Wh/km
            </p>
          </div>

          <div className="p-3 rounded-xl bg-ev-bg/60">
            <span className="text-xs text-ev-muted">Total Energy</span>
            <p className="text-sm font-semibold text-ev-text mt-0.5 tabular-nums">
              {trip.totalEnergyKWh} kWh
            </p>
          </div>

          <div className="p-3 rounded-xl bg-ev-bg/60">
            <span className="text-xs text-ev-muted">Regen Energy</span>
            <p className="text-sm font-semibold text-ev-primary mt-0.5 tabular-nums">
              +{trip.regenEnergyKWh} kWh ({trip.regenEfficiencyPct}%)
            </p>
          </div>

          <div className="p-3 rounded-xl bg-ev-bg/60">
            <span className="text-xs text-ev-muted">Peak Battery Temp</span>
            <p className="text-sm font-semibold text-[#C87F0A] mt-0.5 tabular-nums">
              {trip.maxPackTempC} °C
            </p>
          </div>
        </div>

        {trip.telemetrySamples && (
          <div className="mt-5 p-4 rounded-xl bg-ev-bg">
            <span className="text-xs font-semibold text-ev-text mb-2 block">
              Trip Speed & Elevation Profile
            </span>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trip.telemetrySamples} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={EV_THEME.primaryGreen} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={EV_THEME.primaryGreen} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={EV_THEME.info} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={EV_THEME.info} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="km" stroke={CHART_AXIS_COLOR} tickFormatter={(val) => `${val}km`} textAnchor="end" tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} />
                  <YAxis stroke={CHART_AXIS_COLOR} tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelFormatter={(val) => `Distance: ${val} km`}
                  />
                  <Area type="monotone" dataKey="speed" name="Speed (km/h)" stroke={EV_THEME.primaryGreen} strokeWidth={2} fillOpacity={1} fill="url(#speedGrad)" />
                  <Area type="monotone" dataKey="elevation" name="Elevation (m)" stroke={EV_THEME.info} strokeWidth={1.5} fillOpacity={1} fill="url(#elevGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="mt-5">
          <span className="text-xs font-semibold text-ev-text block mb-2">
            Trip Anomaly Log
          </span>
          {trip.abnormalEvents && trip.abnormalEvents.length > 0 ? (
            <div className="space-y-2">
              {trip.abnormalEvents.map((evt, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#FEF3C7] text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#8A5800] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {evt.type}
                    </span>
                    <span className="text-[#8A5800]/80">{evt.time}</span>
                  </div>
                  <div className="mt-1 text-ev-text">
                    Observed: <span className="font-semibold">{evt.observedValue}</span> (Threshold: {evt.thresholdValue})
                  </div>
                  <div className="mt-1 text-ev-muted">
                    Action: {evt.actionTaken}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-ev-light text-xs text-ev-dark flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-ev-primary" />
              <span>No abnormal events recorded during this trip session. All parameters nominal.</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-ev-bg hover:bg-ev-surface text-ev-text font-semibold text-xs transition-colors"
          >
            Close Trip View
          </button>
        </div>
      </div>
    </div>
  );
};
