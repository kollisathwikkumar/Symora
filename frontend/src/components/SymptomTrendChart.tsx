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
import { LiquidMetalButton } from './ui/liquid-metal-button';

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
  patientName,
  defaultDays = 30,
  refreshTrigger = 0,
  onNavigateToForm,
  title = 'Symptom Severity Trend',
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

  const chartData = analytics?.daily_averages || [];
  const displayName = patientName || (patientId ? `${patientId.slice(0, 8)}...` : 'Selected Patient');

  return (
    <div className={`bg-neutral-900/90 rounded-xl p-6 border border-neutral-800 shadow-sm space-y-6 text-white ${className}`}>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-neutral-800 gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <div className="text-xs text-neutral-400 mt-0.5">
            {displayName} — {days} Day Window
          </div>
        </div>

        {/* Range Buttons & Refresh */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg bg-neutral-950 border border-neutral-800 p-1 text-xs font-semibold">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-md transition-all ${
                  days === d
                    ? 'bg-white text-black shadow-xs font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-xs font-semibold text-white transition-colors disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      {analytics && analytics.total_entries > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-neutral-950/80 p-4 rounded-xl border border-neutral-800 text-xs">
          <div>
            <span className="text-neutral-400 font-semibold block uppercase tracking-wider text-[11px]">Total Entries</span>
            <span className="text-xl font-bold text-white mt-0.5 block">{analytics.total_entries}</span>
          </div>
          <div>
            <span className="text-neutral-400 font-semibold block uppercase tracking-wider text-[11px]">Avg Severity</span>
            <span className="text-xl font-bold text-white mt-0.5 block">
              {analytics.average_severity !== null ? `${analytics.average_severity.toFixed(1)} / 10` : '—'}
            </span>
          </div>
          <div>
            <span className="text-neutral-400 font-semibold block uppercase tracking-wider text-[11px]">Severity Range</span>
            <span className="text-xl font-bold text-white mt-0.5 block">
              {analytics.lowest_severity !== null && analytics.highest_severity !== null
                ? `${analytics.lowest_severity} – ${analytics.highest_severity}`
                : '—'}
            </span>
          </div>
          <div>
            <span className="text-neutral-400 font-semibold block uppercase tracking-wider text-[11px]">Recorded Days</span>
            <span className="text-xl font-bold text-white mt-0.5 block">
              {analytics.recorded_days_count} / {days}d
            </span>
          </div>
        </div>
      )}

      {/* Chart Canvas Area */}
      <div className="w-full h-72">
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-2">
            <p className="text-xs text-neutral-400 font-medium">Loading trend telemetry...</p>
          </div>
        ) : error ? (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-2 text-neutral-300">
            <p className="text-xs font-semibold">{error}</p>
          </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-neutral-950 border border-neutral-800 text-white p-3 rounded-lg shadow-2xl text-xs space-y-1">
                        <p className="font-bold">{formatShortDate(data.date)}</p>
                        <p className="text-white font-bold">Severity: {data.avg_severity} / 10</p>
                        <p className="text-neutral-400">Entries: {data.entry_count}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="avg_severity"
                stroke="#ffffff"
                strokeWidth={2.5}
                dot={{ fill: '#ffffff', r: 4, strokeWidth: 2, stroke: '#000000' }}
                activeDot={{ r: 6, fill: '#ffffff', stroke: '#000000', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
            <p className="text-sm font-semibold text-neutral-400">
              No trend observations recorded for this {days}-day period.
            </p>
            {onNavigateToForm && (
              <LiquidMetalButton
                label="Record Symptom"
                onClick={onNavigateToForm}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
