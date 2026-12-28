import React from 'react';
import {
  LayoutDashboard,
  Car,
  BatteryCharging,
  BrainCircuit,
  MessageSquare,
  Activity,
  LineChart,
  Navigation,
  Lightbulb,
  History,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useVehicle } from '../../context/VehicleContext';

export const Sidebar = ({ currentTab, onNavigate, isCollapsed, setIsCollapsed }) => {
  const { logout } = useAuth();
  const { currentPredictionState, unreadCount } = useVehicle();

  const navItems = [
    { id: 'home', label: 'Home Dashboard', icon: LayoutDashboard },
    { id: 'vehicle', label: 'Vehicle Health', icon: Car },
    { id: 'battery', label: 'Battery Health', icon: BatteryCharging },
    {
      id: 'prediction',
      label: 'AI Fault Prediction',
      icon: BrainCircuit,
      badge: currentPredictionState.overallRisk?.probability > 40 ? `${currentPredictionState.overallRisk.probability}%` : null,
      badgeColor:
        currentPredictionState.overallRisk?.probability >= 70
          ? 'bg-[#DC4545]/10 text-[#DC4545]'
          : 'bg-[#E9A11B]/15 text-[#8A5800]'
    },
    { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics', icon: LineChart },
    {
      id: 'realtime',
      label: 'Real-Time Monitoring',
      icon: Activity,
      badge: 'Live',
      badgeColor: 'bg-[#E4F0E6] text-[#193326]'
    },
    { id: 'trips', label: 'Trip History', icon: Navigation },
    { id: 'recommendations', label: 'Recommendations', icon: Lightbulb },
    { id: 'prediction-history', label: 'Prediction History', icon: History },
    {
      id: 'notifications',
      label: 'Notification Center',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
      badgeColor: 'bg-[#16834A] text-white font-semibold'
    },
    { id: 'profile', label: 'Profile & Settings', icon: Settings },
  ];

  return (
    <aside
      className={`hidden lg:flex flex-col justify-between h-[calc(100vh-6rem)] sticky top-20 rounded-2xl bg-white shadow-ev-card border border-ev-border transition-all duration-200 z-20 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-colors group ${
                isActive
                  ? 'bg-[#E4F0E6] text-[#193326] font-semibold'
                  : 'text-[#68776D] font-medium hover:text-[#193326] hover:bg-[#F1F6F1]'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-[#DCEFE1] text-[#193326]'
                    : 'text-[#68776D] group-hover:text-[#193326]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              {!isCollapsed && (
                <span className="truncate flex-1 text-left">
                  {item.label}
                </span>
              )}

              {!isCollapsed && item.badge && (
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-ev-border space-y-1.5">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-xl text-[#68776D] hover:text-[#193326] hover:bg-[#F1F6F1] transition-colors text-xs font-medium"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse Sidebar</span>
            </>
          )}
        </button>

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[#DC4545] hover:bg-[#DC4545]/10 transition-colors text-xs font-medium"
        >
          <LogOut className="w-4 h-4" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};
