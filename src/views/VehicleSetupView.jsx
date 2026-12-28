import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { useAuth } from '../context/AuthContext';
import { Car, ArrowRight, Sparkles, Cpu } from 'lucide-react';

export const VehicleSetupView = ({ onNavigate }) => {
  const { setVehicleProfile, vehiclesList, selectedVehicleId, setSelectedVehicleId } = useVehicle();
  const { completeVehicleSetup } = useAuth();

  const [form, setForm] = useState({
    id: selectedVehicleId || 'EV_0112',
    name: `Aetherion Pulse (${selectedVehicleId || 'EV_0112'})`,
    model: 'Apex Performance EV',
    type: 'Electric 4-Wheeler',
    batteryCapacity: '64 kWh',
    batteryChemistry: 'LiFePO4 (LFP)',
    manufacturingYear: 2025,
    vin: `9B2EV4X-${selectedVehicleId || 'EV_0112'}`,
    bmsFirmware: 'v4.12.0-PROD',
    telemetryFrequency: '10 Hz',
    status: 'Online',
    lastSync: 'Just now'
  });

  const handleSelectDatasetVehicle = (vid) => {
    setSelectedVehicleId(vid);
    const match = vehiclesList.find(v => v.id === vid);
    if (match) {
      setForm(prev => ({
        ...prev,
        id: match.id,
        name: `Vehicle ${match.id}`,
        type: match.type || 'Electric 4-Wheeler',
        model: `${match.type} Performance`,
        vin: `VIN-${match.id}-CAN`
      }));
    }
  };

  const handleContinue = (e) => {
    e.preventDefault();
    if (typeof setVehicleProfile === 'function') {
      setVehicleProfile(form);
    }
    completeVehicleSetup();
    onNavigate('home');
  };

  return (
    <div className="min-h-screen bg-ev-bg p-4 sm:p-8 flex items-center justify-center">
      <div className="max-w-4xl w-full">
        <div className="mb-6 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ev-light text-ev-dark text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-ev-primary" />
            <span>Vehicle Calibration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ev-text tracking-tight">
            Vehicle & Powertrain Setup
          </h1>
          <p className="text-sm text-ev-muted mt-1">
            Select a vehicle or configure powertrain specifications.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white shadow-ev-elevated border border-ev-border/70 p-6 sm:p-8">
            {vehiclesList && vehiclesList.length > 0 && (
              <div className="mb-5 pb-4 border-b border-ev-border">
                <label className="block text-xs font-semibold text-ev-dark mb-1.5">
                  Select Existing Vehicle ({vehiclesList.length} Available)
                </label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => handleSelectDatasetVehicle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-ev-bg border-2 border-ev-primary/40 text-ev-text text-sm font-medium focus:border-ev-primary focus:outline-none cursor-pointer"
                >
                  {vehiclesList.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.id} • {v.type} ({v.failure_risk} Risk • Health: {v.vehicle_health_score}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleContinue} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    Vehicle Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    Vehicle Model
                  </label>
                  <input
                    type="text"
                    required
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ev-text mb-1.5">
                  Vehicle Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['Electric 4-Wheeler', 'Electric 2-Wheeler'].map((typeOption) => (
                    <button
                      key={typeOption}
                      type="button"
                      onClick={() => setForm({ ...form, type: typeOption })}
                      className={`py-2.5 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                        form.type === typeOption
                          ? 'bg-ev-light text-ev-dark border-ev-primary'
                          : 'bg-ev-bg text-ev-muted border-ev-border hover:text-ev-text'
                      }`}
                    >
                      <Car className="w-4 h-4" />
                      <span>{typeOption}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    Battery Capacity
                  </label>
                  <select
                    value={form.batteryCapacity}
                    onChange={(e) => setForm({ ...form, batteryCapacity: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
                  >
                    <option value="40 kWh">40 kWh (Compact City)</option>
                    <option value="64 kWh">64 kWh (Mid-Range SUV/Sedan)</option>
                    <option value="85 kWh">85 kWh (Long-Range GT)</option>
                    <option value="3.5 kWh">3.5 kWh (2-Wheeler Scooter)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    Battery Chemistry
                  </label>
                  <select
                    value={form.batteryChemistry}
                    onChange={(e) => setForm({ ...form, batteryChemistry: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
                  >
                    <option value="LiFePO4 (LFP)">LiFePO4 (LFP - High Thermal Stability)</option>
                    <option value="NMC 811">Nickel Manganese Cobalt (NMC 811)</option>
                    <option value="NCA (Nickel Cobalt Aluminum)">NCA (High Energy Density)</option>
                    <option value="Solid State Pilot">Solid State Electrochemical Twin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    Manufacturing Year
                  </label>
                  <input
                    type="number"
                    min="2020"
                    max="2027"
                    value={form.manufacturingYear}
                    onChange={(e) => setForm({ ...form, manufacturingYear: parseInt(e.target.value, 10) || 2025 })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ev-text mb-1">
                    VIN / Serial Identifier
                  </label>
                  <input
                    type="text"
                    value={form.vin}
                    onChange={(e) => setForm({ ...form, vin: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-ev-primary hover:bg-ev-primaryHover text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 mt-4"
              >
                <span>Continue to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-ev-light text-ev-dark">
                    Live Preview
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-ev-primary font-medium">
                    <span className="w-2 h-2 rounded-full bg-ev-primary" />
                    <span>Telemetry Ready</span>
                  </div>
                </div>

                <div className="my-6 p-6 rounded-2xl bg-ev-bg text-center">
                  <Car className="w-16 h-16 text-ev-primary mx-auto" />
                  <h3 className="text-lg font-bold text-ev-text mt-3">
                    {form.name}
                  </h3>
                  <p className="text-xs text-ev-muted">{form.model}</p>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-ev-border/70">
                    <span className="text-ev-muted">Class</span>
                    <span className="font-semibold text-ev-text">{form.type}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-ev-border/70">
                    <span className="text-ev-muted">Battery Pack</span>
                    <span className="font-bold text-ev-primary">{form.batteryCapacity}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-ev-border/70">
                    <span className="text-ev-muted">Chemistry</span>
                    <span className="text-ev-text font-medium">{form.batteryChemistry}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-ev-border/70">
                    <span className="text-ev-muted">Mfg Year</span>
                    <span className="text-ev-text font-medium">{form.manufacturingYear}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-ev-muted">Status</span>
                    <span className="text-ev-primary font-semibold">Active</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-3.5 rounded-xl bg-ev-bg text-xs text-ev-muted flex items-center gap-2">
                <Cpu className="w-4 h-4 text-ev-primary shrink-0" />
                <span>Model diagnostics calibrate automatically to the selected vehicle.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
