import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import {
  Car,
  BatteryCharging,
  Settings,
  Bell,
  Gauge,
  Sliders,
  LogOut,
  Edit3,
  Save,
  CheckCircle2
} from 'lucide-react';

export const ProfileSettingsView = ({ onNavigate }) => {
  const { user, logout, updateProfile } = useAuth();
  const { vehicleProfile } = useVehicle();

  const [isEditingUser, setIsEditingUser] = useState(false);
  const [userName, setUserName] = useState(user?.name || 'Anish Sharma');
  const [userRole, setUserRole] = useState(user?.role || 'Powertrain Diagnostics Engineer');
  const [userOrg, setUserOrg] = useState(user?.organization || 'CleanMobility Labs');

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [unitSystem, setUnitSystem] = useState('Metric (km, °C, Wh/km)');
  const [alertSensitivity, setAlertSensitivity] = useState('Balanced (3-Sigma Anomaly Threshold)');
  const [showSavedToast, setShowSavedToast] = useState(false);

  const handleSaveProfile = () => {
    updateProfile({
      name: userName,
      role: userRole,
      organization: userOrg
    });
    setIsEditingUser(false);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ev-border">
        <div>
          <span className="text-xs font-semibold text-ev-primary">
            Configuration & Identity
          </span>
          <h1 className="text-2xl font-bold text-ev-text tracking-tight mt-0.5">
            Profile & Preferences
          </h1>
        </div>

        {showSavedToast && (
          <div className="px-3.5 py-1.5 rounded-xl bg-ev-light text-ev-dark text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-ev-primary" />
            <span>Preferences Saved Successfully</span>
          </div>
        )}
      </div>

      {/* 1. User Profile */}
      <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6 space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-ev-border">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-ev-primary flex items-center justify-center text-white font-bold text-lg">
              {userName.charAt(0)}
            </div>
            <div>
              <h3 className="text-lg font-bold text-ev-text">{userName}</h3>
              <p className="text-xs text-ev-muted">{user?.email || 'engineer@evguardian.ai'}</p>
            </div>
          </div>

          <button
            onClick={() => {
              if (isEditingUser) handleSaveProfile();
              else setIsEditingUser(true);
            }}
            className="px-4 py-2 rounded-xl bg-ev-bg hover:bg-ev-light text-ev-dark text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            {isEditingUser ? <Save className="w-3.5 h-3.5 text-ev-primary" /> : <Edit3 className="w-3.5 h-3.5 text-ev-primary" />}
            <span>{isEditingUser ? 'Save Profile' : 'Edit Profile'}</span>
          </button>
        </div>

        {isEditingUser ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-medium text-ev-muted block mb-1">Full Name</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ev-muted block mb-1">Engineering Role</label>
              <input
                type="text"
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ev-muted block mb-1">Organization / Fleet</label>
              <input
                type="text"
                value={userOrg}
                onChange={(e) => setUserOrg(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-ev-bg border border-ev-border text-ev-text text-sm focus:border-ev-primary focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
            <div className="p-3.5 rounded-xl bg-ev-bg">
              <span className="text-ev-muted block">Role</span>
              <span className="font-semibold text-ev-text mt-1 block">{userRole}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-ev-bg">
              <span className="text-ev-muted block">Organization</span>
              <span className="font-semibold text-ev-text mt-1 block">{userOrg}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-ev-light">
              <span className="text-ev-dark block">Account Status</span>
              <span className="font-semibold text-ev-primary mt-1 block">Verified Account</span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Vehicle & Battery Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-ev-border">
            <div className="flex items-center gap-2">
              <Car className="w-5 h-5 text-ev-primary" />
              <h3 className="text-base font-semibold text-ev-text">
                Vehicle Specifications
              </h3>
            </div>
            <button
              onClick={() => onNavigate('vehicle-setup')}
              className="text-xs text-ev-primary hover:text-ev-dark font-semibold flex items-center gap-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Vehicle
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Vehicle Name</span>
              <span className="font-semibold text-ev-text">{vehicleProfile.name}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Model</span>
              <span className="text-ev-text font-medium">{vehicleProfile.model}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Vehicle Type</span>
              <span className="text-ev-text font-medium">{vehicleProfile.type}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Mfg Year</span>
              <span className="text-ev-text font-medium tabular-nums">{vehicleProfile.manufacturingYear}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-ev-muted">VIN Identifier</span>
              <span className="text-ev-dark font-mono font-medium">{vehicleProfile.vin}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-ev-border">
            <div className="flex items-center gap-2">
              <BatteryCharging className="w-5 h-5 text-ev-primary" />
              <h3 className="text-base font-semibold text-ev-text">
                Battery Pack Parameters
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ev-light text-ev-dark">
              Battery Twin
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Pack Capacity</span>
              <span className="font-bold text-ev-primary tabular-nums">{vehicleProfile.batteryCapacity}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Cell Chemistry</span>
              <span className="text-ev-text font-medium">{vehicleProfile.batteryChemistry}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">BMS Firmware</span>
              <span className="text-ev-text font-mono">{vehicleProfile.bmsFirmware}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-ev-border/70">
              <span className="text-ev-muted">Sampling Rate</span>
              <span className="text-ev-primary font-semibold">{vehicleProfile.telemetryFrequency}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-ev-muted">Thermal Loop</span>
              <span className="text-ev-text font-medium">Active Glycol Liquid Cooling</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. System Preferences */}
      <div className="rounded-2xl bg-white shadow-ev-card border border-ev-border/70 p-6 space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-ev-border">
          <Settings className="w-5 h-5 text-ev-primary" />
          <h3 className="text-base font-semibold text-ev-text">
            Application & Telemetry Settings
          </h3>
        </div>

        <div className="space-y-3.5 text-xs">
          <div className="flex items-center justify-between p-4 rounded-xl bg-ev-bg">
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-ev-muted" />
              <div>
                <span className="font-semibold text-ev-text block">Push Notifications & Critical Alerts</span>
                <span className="text-ev-muted">Receive high-priority warnings when anomaly risk exceeds 70%</span>
              </div>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                notificationsEnabled ? 'bg-ev-primary' : 'bg-[#C7D6CC]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-ev-bg gap-2">
            <div className="flex items-center gap-3">
              <Gauge className="w-4 h-4 text-ev-muted" />
              <div>
                <span className="font-semibold text-ev-text block">Measurement Unit System</span>
                <span className="text-ev-muted">Defines units across speed, range, and specific energy</span>
              </div>
            </div>
            <select
              value={unitSystem}
              onChange={(e) => setUnitSystem(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-ev-border text-ev-text text-xs font-medium focus:border-ev-primary focus:outline-none"
            >
              <option value="Metric (km, °C, Wh/km)">Metric (km, °C, Wh/km)</option>
              <option value="Imperial (miles, °F, Wh/mi)">Imperial (miles, °F, Wh/mi)</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-ev-bg gap-2">
            <div className="flex items-center gap-3">
              <Sliders className="w-4 h-4 text-ev-muted" />
              <div>
                <span className="font-semibold text-ev-text block">Anomaly Detection Sensitivity</span>
                <span className="text-ev-muted">Isolation Forest anomaly threshold</span>
              </div>
            </div>
            <select
              value={alertSensitivity}
              onChange={(e) => setAlertSensitivity(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-ev-border text-ev-text text-xs font-medium focus:border-ev-primary focus:outline-none"
            >
              <option value="High (2.5-Sigma / Early Flag)">High (2.5-Sigma / Early Warning)</option>
              <option value="Balanced (3-Sigma Anomaly Threshold)">Balanced (3-Sigma Anomaly Threshold)</option>
              <option value="Conservative (4-Sigma / Critical Only)">Conservative (4-Sigma / Critical Only)</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-ev-border flex justify-end">
          <button
            onClick={logout}
            className="px-5 py-2.5 rounded-xl bg-[#FEE2E2] hover:bg-red-200 text-[#991B1B] text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out of EV Guardian</span>
          </button>
        </div>
      </div>
    </div>
  );
};
