import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertCircle,
  RefreshCw,
  PlusCircle
} from 'lucide-react';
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
    <div className={`bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5 ${className}`}>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-50 text-brand-700 border border-brand-200">
              {days}d Window
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visualizing longitudinal severity trend for <span className="font-semibold text-slate-700">{displayName}</span>.
            Days without symptoms are omitted from the trend line.
          </p>
        </div>

        {/* Range Buttons & Refresh */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  days === d
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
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
            title="Refresh trend chart"
            className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      {analytics && analytics.total_entries > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/75 p-3.5 rounded-xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 font-medium block">Total Entries</span>
            <span className="text-base font-extrabold text-slate-800">{analytics.total_entries}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Avg Severity</span>
            <span className="text-base font-extrabold text-brand-600">
              {analytics.average_severity !== null ? `${analytics.average_severity.toFixed(1)} / 10` : '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Severity Range</span>
            <span className="text-base font-bold text-slate-700">
              {analytics.lowest_severity ?? '—'} - {analytics.highest_severity ?? '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Recorded Days</span>
            <span className="text-base font-bold text-slate-700">
              {analytics.recorded_days_count} of {days}d
            </span>
          </div>
        </div>
      )}

      {/* Chart Canvas or Loading / Error / Empty States */}
      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-7 h-7 text-brand-600 animate-spin" />
          <p className="text-xs text-slate-500">Calculating patient severity trend...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-bold text-rose-900">Failed to Load Trend Data</p>
          <p className="text-xs text-rose-700">{error}</p>
          <button
            type="button"
            onClick={fetchAnalytics}
            className="mt-2 inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : chartData.length > 0 ? (
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                domain={[1, 10]}
                ticks={[1, 2, 4, 6, 8, 10]}
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-xl shadow-lg text-xs space-y-1">
                        <p className="font-semibold text-slate-200">{formatShortDate(label as string)}</p>
                        <p className="text-brand-300 font-bold">
                          Average Severity: {data.average_severity} / 10
                        </p>
                        <p className="text-slate-400">
                          {data.entry_count} observation{data.entry_count > 1 ? 's' : ''} recorded
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="average_severity"
                stroke="#0284c7"
                strokeWidth={3}
                dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
                activeDot={{ r: 6, fill: '#0369a1' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-60 flex flex-col items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center p-6">
          <TrendingUp className="w-10 h-10 text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-slate-700">No trend observations for this {days}-day period</p>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            No symptoms recorded for {displayName} within the selected window. Record an observation to generate severity telemetry.
          </p>
          {onNavigateToForm && (
            <button
              type="button"
              onClick={onNavigateToForm}
              className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 transition-colors shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Record Symptom</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
