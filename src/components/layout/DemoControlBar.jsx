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
  Database,
  XCircle,
  Loader2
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
    setSimulationPreset,
    isLiveStreaming,
    setIsLiveStreaming,
    setActiveAlertModal
  } = useVehicle();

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
        title: predFailure !== 'No Failure' ? `🚨 ${predFailure.toUpperCase()} DETECTED` : '🚨 HIGH FAULT RISK DETECTED',
        riskProbability: 89,
        predictedIssue: predFailure !== 'No Failure' ? predFailure : 'Critical Cell Imbalance & Thermal Drift',
        recommendation: preventive
      });
    } else if (risk === 'Medium' || simulationPreset === 'WARNING') {
      setActiveAlertModal({
        severity: 'warning',
        title: predFailure !== 'No Failure' ? `⚠ ${predFailure.toUpperCase()} RISK` : '⚠ ELEVATED FAULT RISK',
        riskProbability: 68,
        predictedIssue: predFailure !== 'No Failure' ? predFailure : 'Thermal & Internal Resistance Variance',
        recommendation: preventive
      });
    } else {
      setActiveAlertModal({
        severity: 'healthy',
        title: '✓ ALL SYSTEMS NOMINAL',
        riskProbability: 14,
        predictedIssue: 'No abnormal electrochemical or thermal signatures detected.',
        recommendation: preventive
      });
    }
  };

  // Quick jump to a vehicle with the given risk in the dataset
  const handleQuickJumpByRisk = (targetRisk) => {
    if (!vehiclesList || vehiclesList.length === 0) return;
    const match = vehiclesList.find(v => v.failure_risk?.toLowerCase() === targetRisk.toLowerCase());
    if (match) {
      setSelectedVehicleId(match.id);
      setSearchInput(match.id);
    }
  };

  return (
    <aside aria-label="Vehicle Search & Controls" className="w-full bg-slate-900/95 border-b border-slate-800/80 px-4 py-2.5 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex flex-col gap-2.5 text-xs">
        
        {/* Row 1: Vehicle ID Search Bar (Prominent) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Dataset Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-wider uppercase text-[11px] shrink-0">
            <Database className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">CSV Dataset</span>
          </div>

          {/* Search Input + Button */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Car className="w-4 h-4 text-cyan-400" />
              </div>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Enter Vehicle ID (e.g. EV_0001, 112, VEH050)"
                className="w-full pl-10 pr-4 py-2 bg-dark-950 border border-cyan-500/40 rounded-xl text-white font-mono text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/60 focus:border-cyan-400 transition-all shadow-glow-cyan"
                disabled={isLoading}
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading || !searchInput.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-sm hover:from-cyan-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-glow-cyan shrink-0"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{isLoading ? 'Searching...' : 'Search'}</span>
            </button>
          </div>

          {/* Active Vehicle Badge */}
          {vehicleData?.latest && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 shrink-0">
              <div className={`w-2 h-2 rounded-full animate-pulse ${
                latest?.Failure_Risk === 'High' ? 'bg-rose-500' : 
                latest?.Failure_Risk === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
              }`} />
              <span className="font-mono font-bold text-white text-xs">
                {vehicleData.vehicle_id || selectedVehicleId}
              </span>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                latest?.Failure_Risk === 'High' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 
                latest?.Failure_Risk === 'Medium' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 
                'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              }`}>
                {latest?.Failure_Risk || 'Low'} Risk
              </span>
              <span className="text-slate-400 text-[10px] font-mono hidden lg:inline">
                {vehicleData?.history?.length || 0} records
              </span>
            </div>
          )}
        </div>

        {/* Search Error Message */}
        {searchError && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 animate-fade-in">
            <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-xs font-medium">{searchError}</span>
            <span className="text-[10px] text-rose-400/70 font-mono ml-auto hidden sm:inline">
              Valid format: EV_0001 to EV_0300
            </span>
          </div>
        )}

        {/* Row 2: Quick-Jump Risk Buttons + Telemetry Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {/* Risk Category Quick Selectors (Syncs with dataset) */}
          <div className="flex items-center gap-1.5 bg-dark-950/80 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => handleQuickJumpByRisk('Low')}
              title="Jump to a nominal vehicle in dataset"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all duration-200 ${
                latest?.Failure_Risk === 'Low' || simulationPreset === 'HEALTHY'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-glow-emerald'
                  : 'text-slate-400 hover:text-emerald-300 hover:bg-slate-800/60'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>LOW RISK</span>
            </button>

            <button
              onClick={() => handleQuickJumpByRisk('Medium')}
              title="Jump to a medium risk vehicle in dataset"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all duration-200 ${
                latest?.Failure_Risk === 'Medium' || simulationPreset === 'WARNING'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-glow-amber'
                  : 'text-slate-400 hover:text-amber-300 hover:bg-slate-800/60'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>MEDIUM RISK</span>
            </button>

            <button
              onClick={() => handleQuickJumpByRisk('High')}
              title="Jump to a high risk / fault vehicle in dataset"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all duration-200 ${
                latest?.Failure_Risk === 'High' || simulationPreset === 'CRITICAL'
                  ? 'bg-rose-600 text-white font-bold shadow-glow-rose'
                  : 'text-slate-400 hover:text-rose-300 hover:bg-slate-800/60'
              }`}
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>HIGH RISK</span>
            </button>
          </div>

          {/* Telemetry Stream & Alert Trigger */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsLiveStreaming(!isLiveStreaming)}
              title="Toggle Live 10Hz Sensor Telemetry Feed"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] transition-all ${
                isLiveStreaming
                  ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                  : 'bg-slate-800/40 text-slate-400 border-slate-700'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isLiveStreaming ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
              <span>{isLiveStreaming ? '10Hz Feed: LIVE' : '10Hz: PAUSED'}</span>
            </button>

            <button
              onClick={handleTriggerAlert}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 font-semibold transition-all"
            >
              <BellRing className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Inspect Alert</span>
            </button>
          </div>
        </div>

      </div>
    </aside>
  );
};
