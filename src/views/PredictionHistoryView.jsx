import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { Search } from 'lucide-react';

export const PredictionHistoryView = () => {
  const { predictionHistoryLogs } = useVehicle();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRisk, setFilterRisk] = useState('ALL');

  const filteredLogs = predictionHistoryLogs.filter((item) => {
    const matchesQuery = item.prediction.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.subsystem.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRisk = filterRisk === 'ALL' || item.risk.toUpperCase() === filterRisk;
    return matchesQuery && matchesRisk;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ev-border">
        <div>
          <span className="text-xs font-semibold text-ev-primary">
            Maintenance Audit Trail
          </span>
          <h1 className="text-2xl font-bold text-ev-text tracking-tight mt-0.5">
            Prediction History
          </h1>
          <p className="text-sm text-ev-muted mt-0.5">
            Chronological log of fault predictions, risk probabilities, and preventive actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ev-muted">Total Records:</span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-ev-light text-ev-dark">
            {predictionHistoryLogs.length} Records
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ev-muted absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by prediction or subsystem..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-xs placeholder:text-ev-muted focus:border-ev-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ev-muted">Risk Level:</span>
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="px-3 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-xs font-medium focus:border-ev-primary focus:outline-none"
          >
            <option value="ALL">All Levels</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ev-bg text-ev-muted font-semibold border-b border-ev-border">
              <tr>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Predicted Anomaly</th>
                <th className="py-3.5 px-4">Subsystem</th>
                <th className="py-3.5 px-4">Risk Level</th>
                <th className="py-3.5 px-4">Probability</th>
                <th className="py-3.5 px-4">Status & Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ev-border">
              {filteredLogs.map((log) => {
                const isHigh = log.risk === 'High';
                const isMed = log.risk === 'Medium';

                return (
                  <tr key={log.id} className="hover:bg-ev-bg/60 transition-colors">
                    <td className="py-4 px-4 whitespace-nowrap text-ev-muted">
                      {log.date}
                    </td>

                    <td className="py-4 px-4 font-semibold text-ev-text">
                      <div>{log.prediction}</div>
                      <div className="text-[11px] text-ev-muted font-normal mt-0.5">
                        {log.triggeredTelemetry}
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-ev-muted">
                      {log.subsystem}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isHigh
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : isMed
                            ? 'bg-[#FEF3C7] text-[#8A5800]'
                            : 'bg-ev-light text-ev-dark'
                        }`}
                      >
                        {log.risk}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap font-bold text-ev-text tabular-nums">
                      <div className="flex items-center gap-2">
                        <span>{log.probability}%</span>
                        <div className="w-16 bg-ev-bg rounded-full h-1.5 hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              isHigh ? 'bg-[#DC4545]' : isMed ? 'bg-[#E9A11B]' : 'bg-[#16834A]'
                            }`}
                            style={{ width: `${log.probability}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ev-bg text-ev-dark mb-1">
                        {log.status}
                      </span>
                      <p className="text-xs text-ev-muted leading-tight">
                        {log.resolution}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
