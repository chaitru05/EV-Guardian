import React from 'react';
import { LayoutDashboard, Car, BatteryCharging, BrainCircuit, Activity, Settings } from 'lucide-react';
import { useVehicle } from '../../context/VehicleContext';

export const BottomNavigation = ({ currentTab, onNavigate }) => {
  const { currentPredictionState } = useVehicle();
  const hasHighRisk = currentPredictionState?.overallRisk?.probability >= 60;

  const mobileNav = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'vehicle', label: 'Vehicle', icon: Car },
    { id: 'battery', label: 'Battery', icon: BatteryCharging },
    { id: 'prediction', label: 'AI Fault', icon: BrainCircuit, highlight: true },
    { id: 'realtime', label: 'Live ML', icon: Activity },
    { id: 'profile', label: 'Profile', icon: Settings },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-ev-border px-2 py-2 shadow-ev-elevated">
      <div className="flex items-center justify-around">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors ${
                isActive
                  ? 'text-ev-dark font-semibold'
                  : 'text-ev-muted hover:text-ev-text'
              }`}
            >
              <div
                className={`relative p-1.5 rounded-lg ${
                  isActive
                    ? 'bg-ev-light text-ev-primary'
                    : ''
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.highlight && hasHighRisk && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#DC4545] border-2 border-white" />
                )}
              </div>
              <span className="text-[11px] mt-0.5 font-medium">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
