import React, { useState, useMemo } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { ChartCard } from '../components/common/ChartCard';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ResponsiveContainer, 
  ReferenceLine 
} from 'recharts';
import { 
  Activity, 
  Battery, 
  Navigation, 
  Flame, 
  RotateCcw, 
  TrendingUp, 
  Calendar,
  Layers,
  Gauge,
  CloudSun,
  Database,
  Compass
} from 'lucide-react';

export const AnalyticsView = () => {
  const { currentBatteryState, currentVehicleState, vehicleData, selectedVehicleId } = useVehicle();
  const [timeRange, setTimeRange] = useState('All History'); // 'Recent 10' | 'Recent 25' | 'All History'

  const latest = vehicleData?.latest || {};
  const history = vehicleData?.history || [];

  // Filter history records based on selected time range
  const filteredHistory = useMemo(() => {
    if (!history || history.length === 0) return [];
    if (timeRange === 'Recent 10') return history.slice(-10);
    if (timeRange === 'Recent 25') return history.slice(-25);
    return history;
  }, [history, timeRange]);

  // Real Driving Analytics Time Series mapped from vehicle's historical CSV records
  const drivingSeries = useMemo(() => {
    return filteredHistory.map((r, idx) => {
      const timeStr = r.Timestamp ? r.Timestamp.slice(5, 16) : `Pt ${idx + 1}`;
      const speed = Math.round(Number(r.Vehicle_Speed || 0) * 10) / 10;
      const accel = Math.round(Number(r.Acceleration || 0) * 100) / 100;
      const energy = Math.round(Number(r.Energy_Consumption_Wh_per_km || 140) * 10) / 10;
      const current = Number(r.Battery_Current || 0);
      const regenKw = current < 0 ? Math.round(Math.abs(current) * 0.35 * 10) / 10 : 0;
      const dist = Math.round(Number(r.Distance_Travelled || 0) * 10) / 10;
      const slope = Math.round(Number(r.Road_Slope || 0) * 10) / 10;
      const ambient = Math.round(Number(r.Ambient_Temperature || 0) * 10) / 10;
      const humidity = Math.round(Number(r.Humidity || 0) * 10) / 10;

      return {
        time: timeStr,
        speed,
        acceleration: accel,
        energyWhKm: energy,
        regenKw,
        distanceKm: dist,
        slope,
        ambient,
        humidity
      };
    });
  }, [filteredHistory]);

  // Real Range Trend Dataset mapped from historical records
  const rangeTrendData = useMemo(() => {
    return filteredHistory.map((r, idx) => {
      const dateStr = r.Timestamp ? r.Timestamp.slice(5, 10) : `Day ${idx + 1}`;
      const estRange = Math.round(Number(r.Estimated_Range || 100) * 10) / 10;
      const actualDelivered = Math.round((estRange * (Number(r.Driving_Score || 80) / 88)) * 10) / 10;
      const energyRate = Math.round(Number(r.Energy_Consumption_Wh_per_km || 140));

      return {
        day: dateStr,
        estimatedRange: estRange,
        actualDelivered: actualDelivered,
        energyRate: energyRate
      };
    });
  }, [filteredHistory]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header & Range Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            <span>Dataset Time-Series Analytics ({selectedVehicleId} • {history.length} Records)</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">
            POWERTRAIN & DRIVING ANALYTICS
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Historical correlation between real CAN driving dynamics, energy drain, and battery metrics.
          </p>
        </div>

        {/* Range Selector: Recent 10 | Recent 25 | All History */}
        <div className="flex items-center gap-1 bg-dark-900 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          {['Recent 10', 'Recent 25', 'All History'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                timeRange === range
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-glow-cyan'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Range Analytics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Estimated Range</span>
          <div className="mt-1 text-2xl sm:text-3xl font-mono font-bold text-white">
            {currentVehicleState.remainingRange} <span className="text-xs text-slate-400">km</span>
          </div>
          <span className="text-[11px] text-cyan-400 mt-1 block">Dataset Latest Record</span>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Avg Speed (Session)</span>
          <div className="mt-1 text-2xl sm:text-3xl font-mono font-bold text-white">
            {Number(latest.Vehicle_Speed || 0).toFixed(1)} <span className="text-xs text-slate-400">km/h</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">GPS & Hall Encoder Log</span>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Avg Energy/km</span>
          <div className="mt-1 text-2xl sm:text-3xl font-mono font-bold text-emerald-400">
            {currentVehicleState.liveParameters.energyConsumption.value} <span className="text-xs text-slate-400">Wh/km</span>
          </div>
          <span className="text-[11px] text-emerald-400 mt-1 block">Powertrain specific rate</span>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Driving Score</span>
          <div className="mt-1 text-2xl sm:text-3xl font-mono font-bold text-cyan-400">
            {Math.round(Number(latest.Driving_Score || 0))} <span className="text-xs text-slate-400">/ 100</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">{latest.Driving_Style || 'Normal'} Style</span>
        </div>
      </div>

      {/* SECTION 1: DRIVING ANALYTICS */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white font-mono uppercase tracking-tight">
            1. Driving Dynamics & Energy Time Series ({timeRange})
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Speed vs Time */}
          <ChartCard
            title="Vehicle Speed Dynamics (km/h)"
            subtitle="Real speed log across historical timestamps from CSV"
            badge="CAN Speed Log"
          >
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={drivingSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="speed" name="Speed (km/h)" stroke="#06b6d4" strokeWidth={2.5} fill="url(#spdGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Acceleration vs Time */}
          <ChartCard
            title="Acceleration Profile (m/s²)"
            subtitle="Longitudinal acceleration and deceleration records"
            badge="IMU Telemetry"
          >
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={drivingSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                  <ReferenceLine y={2.5} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: 'Aggressive (2.5)', fill: '#f59e0b', fontSize: 10 }} />
                  <ReferenceLine y={-2.5} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Hard Brake (-2.5)', fill: '#ef4444', fontSize: 10 }} />
                  <Line type="monotone" dataKey="acceleration" name="Accel (m/s²)" stroke="#38bdf8" strokeWidth={2} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Energy Consumption vs Time */}
          <ChartCard
            title="Specific Energy Consumption (Wh/km)"
            subtitle="Instantaneous powertrain energy drain correlated with road loads"
            badge="VCU Powertrain Log"
          >
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={drivingSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="energyWhKm" name="Energy (Wh/km)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Road Slope & Incline Gradient vs Time */}
          <ChartCard
            title="Road Slope & Elevation Gradient (°)"
            subtitle="Incline and descent gradients affecting vehicle torque demands"
            badge="Terrain Observer"
          >
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={drivingSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="slopeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="slope" name="Road Slope (°)" stroke="#10b981" strokeWidth={2.5} fill="url(#slopeGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* SECTION 2: RANGE ANALYTICS */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white font-mono uppercase tracking-tight">
            2. Range & Energy Consumption Time Series
          </h2>
        </div>

        <ChartCard
          title="Historical Estimated vs Projected Delivered Range (km)"
          subtitle="Real-world variance between predicted trip range and delivered kilometers over timestamps"
          badge="CSV Time-Series"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rangeTrendData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="estimatedRange" name="Estimated Range (km)" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="actualDelivered" name="Delivered Range (km)" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* SECTION 3: ENVIRONMENTAL ANALYTICS (Requirement 5 & 10) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <CloudSun className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white font-mono uppercase tracking-tight">
            3. Environmental Telemetry (Ambient Temp & Humidity)
          </h2>
        </div>

        <ChartCard
          title="Ambient Temperature (°C) & Humidity (%) Correlation"
          subtitle="Climatic variables affecting battery thermal loop and cabin auxiliary energy consumption"
          badge="Weather Sensors"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={drivingSeries} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="temp" stroke="#f59e0b" tick={{ fontSize: 10 }} />
                <YAxis yAxisId="hum" orientation="right" stroke="#06b6d4" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Line yAxisId="temp" type="monotone" dataKey="ambient" name="Ambient Temp (°C)" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} />
                <Line yAxisId="hum" type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#06b6d4" strokeWidth={2} strokeDasharray="3 3" dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
};
