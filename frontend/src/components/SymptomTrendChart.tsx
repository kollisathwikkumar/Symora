import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { apiService } from '../services/api';
import { PatientAnalytics } from '../types';
import { useTheme } from '../context/ThemeContext';

interface SymptomTrendChartProps {
  patientId: string;
  patientName?: string;
  defaultDays?: number;
  refreshTrigger?: number;
  onNavigateToForm?: () => void;
  title?: string;
  className?: string;
}

export const SymptomTrendChart: React.FC<SymptomTrendChartProps> = ({
  patientId,
  defaultDays = 30,
  refreshTrigger = 0,
  onNavigateToForm,
  title = 'Severity Trajectory',
  className = '',
}) => {
  const [days, setDays] = useState<number>(defaultDays);
  const [analytics, setAnalytics] = useState<PatientAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    if (!patientId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getAnalytics(patientId, days);
      setAnalytics(data);
    } catch (err: any) {
      console.error('Failed to load symptom trend analytics:', err);
      setError(err?.message || 'Could not load trend data for this patient.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [patientId, days, refreshTrigger]);

  const formatShortDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const { isDark } = useTheme();
  const chartData = analytics?.daily_averages || [];

  const gridStroke = isDark ? '#262626' : '#e5e5e5';
  const axisStroke = isDark ? '#737373' : '#a3a3a3';
  const lineStroke = isDark ? '#ffffff' : '#0284c7';
  const dotFill = isDark ? '#ffffff' : '#0284c7';
  const dotStroke = isDark ? '#0a0a0a' : '#ffffff';

  return (
    <div className={`flex flex-col bg-white dark:bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-200 dark:border-neutral-800 shadow-sm text-neutral-900 dark:text-white transition-colors duration-200 ${className}`}>
      {/* Header & Range Controls */}
      <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200 dark:border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-2">
          <h2 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white tracking-tight">{title}</h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">({days}d window)</span>
        </div>

        {/* Range Buttons */}
        <div className="inline-flex rounded-xl bg-neutral-100 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-0.5 text-xs font-semibold">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                days === d
                  ? 'bg-neutral-950 dark:bg-white text-white dark:text-black font-bold shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="w-full h-[260px] sm:h-[280px] pt-3">
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-2">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Loading trend telemetry...</p>
          </div>
        ) : error ? (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-2 text-rose-500 dark:text-neutral-300">
            <p className="text-xs font-semibold">{error}</p>
          </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                stroke={axisStroke}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                stroke={axisStroke}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white px-3 py-2 rounded-xl shadow-xl text-xs space-y-1">
                        <p className="font-bold">{formatShortDate(data.date)}</p>
                        <p className="font-semibold text-neutral-900 dark:text-white">Avg Severity: {data.average_severity} / 10</p>
                        <p className="text-neutral-500 dark:text-neutral-400 text-[11px]">Recorded Entries: {data.entry_count}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="average_severity"
                stroke={lineStroke}
                strokeWidth={2}
                dot={{ fill: dotFill, r: 3.5, strokeWidth: 2, stroke: dotStroke }}
                activeDot={{ r: 5.5, fill: dotFill, stroke: dotStroke, strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
            <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
              No trend observations recorded for this {days}-day period.
            </p>
            {onNavigateToForm && (
              <button
                type="button"
                onClick={onNavigateToForm}
                className="px-3.5 py-1.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-sm"
              >
                Log Symptom
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
