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

  const chartData = analytics?.daily_averages || [];

  return (
    <div className={`h-full flex-1 flex flex-col bg-neutral-900/80 rounded-2xl p-6 sm:p-7 border border-neutral-800 shadow-md text-white ${className}`}>
      {/* Header & Range Controls */}
      <div className="flex items-center justify-between pb-4 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-2.5">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">{title}</h2>
          <span className="text-xs text-neutral-400 font-medium">({days}d window)</span>
        </div>

        {/* Range Buttons */}
        <div className="inline-flex rounded-xl bg-neutral-950 border border-neutral-800 p-1 text-xs font-semibold">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                days === d
                  ? 'bg-white text-black font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="w-full flex-1 min-h-[320px] pt-4">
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
            <LineChart data={chartData} margin={{ top: 15, right: 15, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#262626" />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                stroke="#737373"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                stroke="#737373"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl shadow-2xl text-xs space-y-1">
                        <p className="font-bold">{formatShortDate(data.date)}</p>
                        <p className="text-white font-semibold">Avg Severity: {data.average_severity} / 10</p>
                        <p className="text-neutral-400 text-[11px]">Recorded Entries: {data.entry_count}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="average_severity"
                stroke="#ffffff"
                strokeWidth={2.5}
                dot={{ fill: '#ffffff', r: 4.5, strokeWidth: 2, stroke: '#0a0a0a' }}
                activeDot={{ r: 6.5, fill: '#ffffff', stroke: '#0a0a0a', strokeWidth: 2.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
            <p className="text-sm font-medium text-neutral-400">
              No trend observations recorded for this {days}-day period.
            </p>
            {onNavigateToForm && (
              <button
                type="button"
                onClick={onNavigateToForm}
                className="px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-colors shadow-sm"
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
