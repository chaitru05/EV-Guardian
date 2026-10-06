import React, { useMemo } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { ChartCard } from '../components/common/ChartCard';
import { HealthScore } from '../components/common/HealthScore';
import { 
  Car, 
  Activity, 
  Flame, 
  TrendingUp, 
  RotateCcw, 
  AlertTriangle, 
  ShieldCheck, 
  Cpu, 
  Gauge, 
  Zap,
  Layers,
  Database
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const VehicleHealthView = () => {
  const { currentVehicleState, simulationPreset, vehicleData, selectedVehicleId } = useVehicle();
  const { motorMetrics, performanceMetrics, operationalMetrics, overallHealth, statusLabel } = currentVehicleState;
  const latest = vehicleData?.latest || {};

  // Real motor torque vs RPM curve mapped directly from vehicle's historical records
  const motorPerformanceCurve = useMemo(() => {
    const history = vehicleData?.history || [];
    if (history.length === 0) return [];
    // Sort records by Motor_RPM to map actual torque/efficiency curve across RPM band
    const sorted = [...history].sort((a, b) => Number(a.Motor_RPM || 0) - Number(b.Motor_RPM || 0));
    const step = Math.max(1, Math.floor(sorted.length / 10));
    return sorted.filter((_, i) => i % step === 0).map(r => ({
      rpm: Math.round(Number(r.Motor_RPM || 0)),
      torque: Math.round(Number(r.Motor_Torque_Nm || 0) * 10) / 10,
      power: Math.round((Number(r.Motor_Power_Proxy || (r.Motor_Torque_Nm * r.Motor_Current)) / 1000) * 10) / 10,
      efficiency: Math.round(Number(r.Motor_Efficiency || 90) * 10) / 10
    }));
  }, [vehicleData]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5" />
            <span>Powertrain & Mechanical Subsystems ({selectedVehicleId} • {latest.Vehicle_Type || 'EV'})</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">
            VEHICLE HEALTH MONITOR
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Dataset Source:</span>
          <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            {latest.Vehicle_ID || selectedVehicleId} CAN Log
          </span>
        </div>
      </div>

      {/* Top Section: Overall Health + Motor Health Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold mb-2 flex items-center gap-1">
            <Database className="w-3 h-3 text-cyan-400" />
            <span>Dataset Vehicle Health Score</span>
          </span>
          <HealthScore
            score={overallHealth}
            status={statusLabel}
            subtitle={currentVehicleState.healthMessage}
            size={200}
          />
        </div>

        {/* Motor Health Deep Dive (8 cols) */}
        <div className="lg:col-span-8 glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {latest.Vehicle_Type === 'Two-Wheeler' ? 'Electric BLDC Hub / Mid-Drive Motor' : 'Permanent Magnet Synchronous Motor (PMSM)'}
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    CAN Stator Observer • {latest.Vehicle_Type} Configuration
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-2xl font-mono font-bold text-cyan-400">{currentVehicleState.motorHealth}%</span>
                <span className="block text-[10px] uppercase font-mono text-slate-400">Motor Efficiency</span>
              </div>
            </div>

            {/* Motor Parameters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Motor Temperature</span>
                <p className="text-base font-mono font-bold text-white mt-0.5">{motorMetrics.temperature}</p>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Motor Speed / RPM</span>
                <p className="text-base font-mono font-bold text-white mt-0.5">{motorMetrics.rpm}</p>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Motor Torque</span>
                <p className="text-base font-mono font-bold text-white mt-0.5">{motorMetrics.torque}</p>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Motor Current</span>
                <p className="text-base font-mono font-bold text-white mt-0.5">{motorMetrics.current}</p>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Power Proxy</span>
                <p className="text-base font-mono font-bold text-cyan-400 mt-0.5">{motorMetrics.powerProxy}</p>
              </div>

              <div className="p-3 rounded-xl bg-dark-900/80 border border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Inverter Efficiency</span>
                <p className="text-base font-mono font-bold text-emerald-400 mt-0.5">{motorMetrics.inverterEfficiency}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>Aggressive Events (CAN): <strong className="text-white">{latest.Aggressive_Events || (latest.Harsh_Acceleration_Count + latest.Hard_Braking_Count)}</strong></span>
            <span className="text-emerald-400">Telemetry Stream Validated</span>
          </div>
        </div>
      </div>

      {/* Performance Health & Operational Health Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Performance Health */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white font-mono uppercase">
                Performance Health
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              {performanceMetrics.energyEfficiency}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-slate-400">Energy Efficiency Index</span>
              <span className="font-mono font-bold text-white">{performanceMetrics.energyEfficiency}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-slate-400">Recorded Vehicle Speed</span>
              <span className="font-mono font-bold text-white">{performanceMetrics.averageSpeed}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-slate-400">Specific Energy Rate</span>
              <span className="font-mono font-bold text-cyan-400">{performanceMetrics.energyPerKm}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-slate-400">Distance Travelled (Session)</span>
              <span className="font-mono font-bold text-emerald-400">{performanceMetrics.distanceTravelled}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-slate-400">Estimated Range</span>
              <span className="font-mono font-bold text-white">{latest.Estimated_Range ? Number(latest.Estimated_Range).toFixed(1) + ' km' : 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Operational Health */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white font-mono uppercase">
                Operational & Behavioral Health
              </h3>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
              operationalMetrics.abnormalEventsCount > 0
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
            }`}>
              {operationalMetrics.abnormalEventsCount} Aggressive Events
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                Driving Style Assessment
              </span>
              <span className="font-semibold text-white">{operationalMetrics.drivingBehaviour}</span>
            </div>

            <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                Thermal Balance
              </span>
              <span className="font-semibold text-white">{operationalMetrics.temperatureBehaviour}</span>
            </div>

            <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                Road, Traffic & Slope Dynamics
              </span>
              <span className="font-semibold text-white">{operationalMetrics.consumptionPattern}</span>
            </div>

            <div className="p-3 rounded-xl bg-dark-900/70 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-400">Harsh Acceleration / Hard Braking</span>
              <span className="font-mono font-bold text-sm text-amber-400">
                {latest.Harsh_Acceleration_Count || 0} accel / {latest.Hard_Braking_Count || 0} brake
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Motor Performance Curve Chart (Real Vehicle Historical Envelope) */}
      <ChartCard
        title="Motor Torque & Power Operating Envelope (Dataset Records)"
        subtitle={`RPM vs Torque & Efficiency curve mapped from actual chronological logs for ${selectedVehicleId}`}
        badge="Dataset CAN History"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={motorPerformanceCurve} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="rpm" stroke="#64748b" tickFormatter={(v) => `${v}rpm`} tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" stroke="#06b6d4" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
              <Line yAxisId="left" type="monotone" dataKey="torque" name="Torque (Nm)" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line yAxisId="left" type="monotone" dataKey="power" name="Power (kW)" stroke="#38bdf8" strokeWidth={2} strokeDasharray="4 4" />
              <Line yAxisId="right" type="monotone" dataKey="efficiency" name="Efficiency (%)" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
};
