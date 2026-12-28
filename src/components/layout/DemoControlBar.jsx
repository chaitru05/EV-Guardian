import React, { useState } from 'react';
import { useVehicle } from '../../context/VehicleContext';
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Radio,
  BellRing,
  Search,
  Car,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal
} from 'lucide-react';

export const DemoControlBar = () => {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    searchVehicleById,
    searchError,
    vehiclesList,
    vehicleData,
    isLoading,
    simulationPreset,
    isLiveStreaming,
    setIsLiveStreaming,
    setActiveAlertModal
  } = useVehicle();

  const [isExpanded, setIsExpanded] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const latest = vehicleData?.latest;

  const handleSearch = () => {
    if (!searchInput.trim()) return;
    searchVehicleById(searchInput);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleTriggerAlert = () => {
    const risk = latest?.Failure_Risk || 'Low';
    const predFailure = latest?.Predicted_Failure || 'No Failure';
    const preventive = latest?.Preventive_Measure || 'Routine maintenance and periodic monitoring';

    if (risk === 'High' || simulationPreset === 'CRITICAL') {
      setActiveAlertModal({
        severity: 'critical',
        title: predFailure !== 'No Failure' ? `${predFailure} Detected` : 'High Fault Risk Detected',
        riskProbability: 89,
        predictedIssue: predFailure !== 'No Failure' ? predFailure : 'Critical Cell Imbalance & Thermal Drift',
        recommendation: preventive
      });
    } else if (risk === 'Medium' || simulationPreset === 'WARNING') {
      setActiveAlertModal({
        severity: 'warning',
        title: predFailure !== 'No Failure' ? `${predFailure} Risk` : 'Elevated Fault Risk',
        riskProbability: 68,
        predictedIssue: predFailure !== 'No Failure' ? predFailure : 'Thermal & Internal Resistance Variance',
        recommendation: preventive
      });
    } else {
      setActiveAlertModal({
        severity: 'healthy',
        title: 'All Systems Nominal',
        riskProbability: 14,
        predictedIssue: 'No abnormal electrochemical or thermal signatures detected.',
        recommendation: preventive
      });
    }
  };

  const handleQuickJumpByRisk = (targetRisk) => {
    if (!vehiclesList || vehiclesList.length === 0) return;
    const match = vehiclesList.find(
      (v) => v.failure_risk?.toLowerCase() === targetRisk.toLowerCase()
    );
    if (match) {
      setSelectedVehicleId(match.id);
      setSearchInput(match.id);
    }
  };

  return (
    <aside
      aria-label="Demo and Simulation Controls"
      className="w-full bg-ev-surface border-b border-ev-border px-4 py-1.5"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            className="inline-flex items-center gap-2 text-xs font-medium text-ev-muted hover:text-ev-text py-1 px-2 rounded-lg hover:bg-white/70 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-ev-primary" />
            <span>Demo & Simulation Controls</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="flex items-center gap-3 text-xs text-ev-muted">
            {searchError && !isExpanded && (
              <span className="text-[#DC4545] truncate max-w-[220px] sm:max-w-md font-medium">
                {searchError}
              </span>
            )}
            <span className="hidden sm:inline">
              Dataset simulation ready
            </span>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-2 pt-2.5 pb-1 border-t border-ev-border flex flex-col gap-3 text-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 min-w-0 max-w-md">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Car className="w-4 h-4 text-ev-muted" />
                  </div>
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Lookup Vehicle ID (e.g. EV_0001, 112)"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-ev-border rounded-lg text-ev-text text-xs placeholder:text-ev-muted/70 focus:outline-none focus:ring-2 focus:ring-ev-primary/25 focus:border-ev-primary"
                    disabled={isLoading}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={isLoading || !searchInput.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ev-primary hover:bg-ev-primaryHover text-white font-medium text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{isLoading ? 'Searching...' : 'Search'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-ev-muted mr-1 hidden md:inline">Jump to sample:</span>
                <button
                  type="button"
                  onClick={() => handleQuickJumpByRisk('Low')}
                  title="Jump to a low risk vehicle in dataset"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors border ${
                    latest?.Failure_Risk === 'Low' || simulationPreset === 'HEALTHY'
                      ? 'bg-ev-light text-ev-dark border-ev-primary/40'
                      : 'bg-white text-ev-muted border-ev-border hover:text-ev-text'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-ev-primary" />
                  <span>Low Risk</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickJumpByRisk('Medium')}
                  title="Jump to a medium risk vehicle in dataset"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors border ${
                    latest?.Failure_Risk === 'Medium' || simulationPreset === 'WARNING'
                      ? 'bg-[#E9A11B]/15 text-[#8A5800] border-[#E9A11B]/50'
                      : 'bg-white text-ev-muted border-ev-border hover:text-ev-text'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-[#E9A11B]" />
                  <span>Medium Risk</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickJumpByRisk('High')}
                  title="Jump to a high risk vehicle in dataset"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors border ${
                    latest?.Failure_Risk === 'High' || simulationPreset === 'CRITICAL'
                      ? 'bg-[#DC4545]/10 text-[#991B1B] border-[#DC4545]/40'
                      : 'bg-white text-ev-muted border-ev-border hover:text-ev-text'
                  }`}
                >
                  <AlertOctagon className="w-3.5 h-3.5 text-[#DC4545]" />
                  <span>High Risk</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLiveStreaming(!isLiveStreaming)}
                  title="Toggle simulated sensor jitter"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors ${
                    isLiveStreaming
                      ? 'bg-ev-light text-ev-dark border-ev-primary/40'
                      : 'bg-white text-ev-muted border-ev-border'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 text-ev-primary" />
                  <span>{isLiveStreaming ? 'Live Sim: On' : 'Live Sim: Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTriggerAlert}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-ev-bg text-ev-text border border-ev-border font-medium transition-colors"
                >
                  <BellRing className="w-3.5 h-3.5 text-ev-primary" />
                  <span>Preview Alert</span>
                </button>
              </div>
            </div>

            {searchError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#DC4545]/10 border border-[#DC4545]/30 text-[#991B1B]">
                <XCircle className="w-4 h-4 text-[#DC4545] shrink-0" />
                <span>{searchError}</span>
                <span className="text-[#991B1B]/75 ml-auto hidden sm:inline">
                  Valid range: EV_0001 to EV_0300
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
