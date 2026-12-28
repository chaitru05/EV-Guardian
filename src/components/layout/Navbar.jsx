import React, { useState } from 'react';
import { useVehicle } from '../../context/VehicleContext';
import { useAuth } from '../../context/AuthContext';
import {
  Zap,
  Bell,
  CheckCheck,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

export const Navbar = ({ onNavigate, currentTab, isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const { unreadCount, notifications, markAllNotificationsAsRead } = useVehicle();
  const { user } = useAuth();
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  return (
    <header className="sticky top-0 z-30 w-full bg-white border-b border-ev-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Left: Mobile hamburger & Brand Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-ev-muted hover:text-ev-text rounded-lg hover:bg-ev-surface transition-colors"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-ev-light flex items-center justify-center">
              <Zap className="w-5 h-5 text-ev-primary group-hover:scale-105 transition-transform" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-base sm:text-lg text-ev-text">
                  EV Guardian
                </span>
              </div>
              <p className="hidden sm:block text-xs text-ev-muted -mt-0.5">
                Electric Vehicle Health Monitoring
              </p>
            </div>
          </div>
        </div>

        {/* Right: Notifications & Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3 relative">
          <div className="relative">
            <button
              onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
              className="relative p-2.5 rounded-xl bg-ev-bg hover:bg-ev-surface text-ev-muted hover:text-ev-text transition-colors"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-ev-primary text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotificationsDropdown && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white p-4 shadow-ev-elevated border border-ev-border z-50">
                <div className="flex items-center justify-between pb-3 border-b border-ev-border">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ev-text">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-ev-light text-ev-dark">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllNotificationsAsRead}
                      className="text-xs text-ev-primary hover:text-ev-dark flex items-center gap-1 font-medium"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
                  {notifications.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setShowNotificationsDropdown(false);
                        if (item.targetTab) onNavigate(item.targetTab);
                      }}
                      className={`p-3 rounded-xl text-xs cursor-pointer transition-colors ${
                        item.unread
                          ? 'bg-ev-light/60 hover:bg-ev-light'
                          : 'bg-ev-bg hover:bg-ev-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ev-text truncate">{item.title}</span>
                        <span className="text-[11px] text-ev-muted shrink-0">{item.timestamp}</span>
                      </div>
                      <p className="text-ev-muted text-xs mt-1 line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-2 border-t border-ev-border text-center">
                  <button
                    onClick={() => {
                      setShowNotificationsDropdown(false);
                      onNavigate('notifications');
                    }}
                    className="w-full py-1.5 rounded-lg text-xs font-medium text-ev-primary hover:bg-ev-light flex items-center justify-center gap-1 transition-colors"
                  >
                    <span>View All Notifications</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigate('profile')}
            className={`flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl transition-colors ${
              currentTab === 'profile'
                ? 'bg-ev-light text-ev-dark'
                : 'bg-ev-bg hover:bg-ev-surface text-ev-text'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-ev-primary flex items-center justify-center text-white font-semibold text-xs">
              {user?.name ? user.name.charAt(0) : 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <span className="block text-xs font-semibold text-ev-text leading-tight">{user?.name || 'Engineer'}</span>
              <span className="block text-[11px] text-ev-muted leading-tight">{user?.role || 'EV Specialist'}</span>
            </div>
          </button>
        </div>

      </div>
    </header>
  );
};
