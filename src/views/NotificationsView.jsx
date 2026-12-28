import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import {
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Info,
  CheckCheck,
  ArrowRight
} from 'lucide-react';

export const NotificationsView = ({ onNavigate }) => {
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead } = useVehicle();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Alerts', 'Predictions', 'Maintenance', 'System'];

  const filteredNotifications = notifications.filter(n => {
    if (selectedCategory === 'All') return true;
    return n.category === selectedCategory;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'critical':
        return <AlertOctagon className="w-5 h-5 text-[#DC4545]" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-[#E9A11B]" />;
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-ev-primary" />;
      default:
        return <Info className="w-5 h-5 text-[#0284C7]" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ev-border">
        <div>
          <span className="text-xs font-semibold text-ev-primary">
            Vehicle Event Feed
          </span>
          <h1 className="text-2xl font-bold text-ev-text tracking-tight mt-0.5">
            Notification Center
          </h1>
          <p className="text-sm text-ev-muted mt-0.5">
            Critical alerts, predictive warnings, and synchronization updates.
          </p>
        </div>

        <button
          onClick={markAllNotificationsAsRead}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-ev-light text-ev-dark text-xs font-semibold border border-ev-border transition-colors self-start sm:self-auto"
        >
          <CheckCheck className="w-4 h-4 text-ev-primary" />
          <span>Mark All Read</span>
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-ev-primary text-white'
                : 'bg-white text-ev-muted border border-ev-border hover:text-ev-text hover:bg-ev-bg'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`rounded-2xl bg-white shadow-ev-card border p-5 transition-colors ${
                notif.unread
                  ? 'border-ev-primary/40 bg-[#F9FCFA]'
                  : 'border-ev-border/70'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-ev-bg shrink-0">
                    {getNotificationIcon(notif.type)}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-ev-bg text-ev-muted">
                        {notif.category}
                      </span>
                      <h4 className="text-sm font-semibold text-ev-text">
                        {notif.title}
                      </h4>
                      {notif.unread && (
                        <span className="w-2 h-2 rounded-full bg-ev-primary" />
                      )}
                    </div>

                    <p className="text-xs text-ev-muted mt-1 leading-relaxed">
                      {notif.message}
                    </p>
                    <span className="text-xs text-ev-muted/80 mt-1 block">
                      {notif.timestamp}
                    </span>
                  </div>
                </div>

                {notif.targetTab && (
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      onClick={() => {
                        markNotificationAsRead(notif.id);
                        onNavigate(notif.targetTab);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-ev-bg hover:bg-ev-light text-ev-dark text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <span>{notif.actionLabel || 'View'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center p-12 rounded-2xl bg-white shadow-ev-card border border-ev-border/70 text-ev-muted text-sm">
            No notifications found under the <strong className="text-ev-text">"{selectedCategory}"</strong> filter.
          </div>
        )}
      </div>
    </div>
  );
};
