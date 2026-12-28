import React from 'react';
import { useVehicle } from '../context/VehicleContext';
import { TripDetailModal } from '../components/modules/TripDetailModal';
import { ChevronRight, AlertTriangle, CheckCircle2, Calendar } from 'lucide-react';

export const TripHistoryView = () => {
  const { tripsList, selectedTripDetail, setSelectedTripDetail } = useVehicle();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ev-border">
        <div>
          <span className="text-xs font-semibold text-ev-primary">
            Journey Diagnostics & Telemetry Logs
          </span>
          <h1 className="text-2xl font-bold text-ev-text tracking-tight mt-0.5">
            Trip History
          </h1>
          <p className="text-sm text-ev-muted mt-0.5">
            Detailed session logs with energy consumption and anomaly checks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ev-muted">Total Trips:</span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-ev-light text-ev-dark">
            {tripsList.length} Trips
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {tripsList.map((trip) => {
          const hasAnomalies = trip.anomalyCount > 0;

          return (
            <div
              key={trip.id}
              onClick={() => setSelectedTripDetail(trip)}
              className={`rounded-2xl bg-white shadow-ev-card border p-5 sm:p-6 transition-all cursor-pointer group hover:shadow-ev-elevated ${
                hasAnomalies
                  ? 'border-[#F5D598] hover:border-[#E9A11B]'
                  : 'border-ev-border/70 hover:border-ev-primary/40'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ev-light text-ev-dark">
                      {trip.code}
                    </span>
                    <span className="text-xs text-ev-muted flex items-center gap-1 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {trip.date}
                    </span>
                    {hasAnomalies ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#8A5800] flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {trip.anomalyCount} Anomaly Flagged
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ev-light text-ev-dark flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-ev-primary" />
                        Nominal
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-base sm:text-lg font-semibold text-ev-text group-hover:text-ev-primary transition-colors">
                    <span>{trip.origin}</span>
                    <span className="text-ev-muted">→</span>
                    <span>{trip.destination}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 sm:gap-7 pt-3 lg:pt-0 border-t lg:border-t-0 border-ev-border">
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-ev-muted block">Distance</span>
                    <span className="text-base font-bold text-ev-text tabular-nums">{trip.distanceKm} km</span>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-xs text-ev-muted block">Energy Rate</span>
                    <span className="text-base font-semibold text-ev-muted tabular-nums">{trip.energyRateWhKm} Wh/km</span>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-xs text-ev-muted block">Battery Used</span>
                    <span className="text-base font-bold text-ev-primary tabular-nums">{trip.batteryUsedPct}%</span>
                  </div>

                  <div className="p-2 rounded-xl bg-ev-bg text-ev-muted group-hover:bg-ev-light group-hover:text-ev-primary transition-colors shrink-0">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedTripDetail && (
        <TripDetailModal
          trip={selectedTripDetail}
          onClose={() => setSelectedTripDetail(null)}
        />
      )}
    </div>
  );
};
