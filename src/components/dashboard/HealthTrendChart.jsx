import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { EV_THEME, CHART_GRID_COLOR, CHART_AXIS_COLOR, CHART_TOOLTIP_STYLE } from '../../theme/tokens';

const TREND_OPTIONS = [
  {
    id: 'health',
    label: 'Vehicle & Battery Health',
    unit: '%',
    description: 'Overall vehicle health score and battery health over recorded sessions.'
  },
  {
    id: 'charge',
    label: 'Battery Charge',
    unit: '%',
    description: 'Battery charge percentage across recorded sessions.'
  },
  {
    id: 'temperature',
    label: 'Battery Temperature',
    unit: '°C',
    description: 'Battery pack temperature over recorded sessions.'
  }
];

function formatShortDate(timestamp) {
  if (!timestamp) return '';
  const dateObj = new Date(timestamp.replace(' ', 'T'));
  if (Number.isNaN(dateObj.getTime())) {
    return timestamp.slice(5, 16);
  }
  return dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * White feature card for historical health trends on the Home Dashboard.
 */
export const HealthTrendChart = ({ history = [] }) => {
  const [selectedMetric, setSelectedMetric] = useState('health');

  const activeOption = TREND_OPTIONS.find((opt) => opt.id === selectedMetric) || TREND_OPTIONS[0];

  const chartData = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    return history.map((record, index) => ({
      index: index + 1,
      dateLabel: formatShortDate(record.Timestamp) || `#${index + 1}`,
      fullTimestamp: record.Timestamp || `Record ${index + 1}`,
      vehicleHealth: record.Vehicle_Health_Score != null ? Number(Number(record.Vehicle_Health_Score).toFixed(1)) : null,
      batterySoh: record.Battery_SOH != null ? Number(Number(record.Battery_SOH).toFixed(1)) : null,
      batterySoc: record.Battery_SOC != null ? Number(Number(record.Battery_SOC).toFixed(1)) : null,
      batteryTemp: record.Battery_Temperature != null ? Number(Number(record.Battery_Temperature).toFixed(1)) : null
    }));
  }, [history]);

  return (
    <section
      aria-labelledby="health-trends-heading"
      className="rounded-2xl bg-white shadow-ev-card border border-[#D6E3D8] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D6E3D8]">
        <div>
          <h2 id="health-trends-heading" className="text-lg font-semibold text-[#193326]">
            Vehicle Health Trends
          </h2>
          <p className="text-sm text-[#68776D] mt-0.5">
            {activeOption.description}
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 bg-[#EDF4EE] p-1 rounded-xl self-start sm:self-auto">
          {TREND_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSelectedMetric(option.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedMetric === option.id
                  ? 'bg-white text-[#193326] font-semibold shadow-sm'
                  : 'text-[#68776D] hover:text-[#193326]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center">
          <div className="p-3 rounded-xl bg-[#E4F0E6] text-[#16834A] mb-3">
            <TrendingUp className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-[#193326]">No historical trend data available</p>
          <p className="text-xs text-[#68776D] mt-1 max-w-sm">
            Historical records will appear here once driving sessions are logged for this vehicle.
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-5 mb-3 text-xs text-[#193326] font-medium">
            {selectedMetric === 'health' && (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                  Vehicle Health Score (/100)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.darkGreen }} />
                  Battery Health (%)
                </span>
              </>
            )}
            {selectedMetric === 'charge' && (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.primaryGreen }} />
                Battery Charge (%)
              </span>
            )}
            {selectedMetric === 'temperature' && (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: EV_THEME.warning }} />
                Battery Temperature (°C)
              </span>
            )}
            <span className="text-[#68776D] font-normal sm:ml-auto">
              {chartData.length} recorded entries
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  stroke={CHART_AXIS_COLOR}
                  tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }}
                  tickLine={false}
                  axisLine={{ stroke: CHART_GRID_COLOR }}
                  minTickGap={24}
                />
                <YAxis
                  stroke={CHART_AXIS_COLOR}
                  tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                  unit={activeOption.unit}
                  width={48}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTimestamp || ''}
                />
                {selectedMetric === 'health' && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="vehicleHealth"
                      name="Vehicle Health Score"
                      stroke={EV_THEME.primaryGreen}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="batterySoh"
                      name="Battery Health (%)"
                      stroke={EV_THEME.darkGreen}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                      activeDot={{ r: 4, fill: EV_THEME.darkGreen }}
                      connectNulls={false}
                    />
                  </>
                )}
                {selectedMetric === 'charge' && (
                  <Line
                    type="monotone"
                    dataKey="batterySoc"
                    name="Battery Charge (%)"
                    stroke={EV_THEME.primaryGreen}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, fill: EV_THEME.primaryGreen }}
                    connectNulls={false}
                  />
                )}
                {selectedMetric === 'temperature' && (
                  <Line
                    type="monotone"
                    dataKey="batteryTemp"
                    name="Battery Temperature (°C)"
                    stroke={EV_THEME.warning}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, fill: EV_THEME.warning }}
                    connectNulls={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
};
