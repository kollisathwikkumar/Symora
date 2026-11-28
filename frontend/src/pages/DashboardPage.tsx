import React, { useState, useEffect } from 'react';
import {
  Activity,
  PlusCircle,
  History,
  TrendingUp,
  Calendar,
  AlertCircle,
  Clock,
  User,
  RefreshCw,
  ArrowUpRight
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
import { Patient, Symptom, PatientAnalytics, DEMO_PATIENT_ID } from '../types';
import { SeverityBadge } from '../components/SeverityBadge';

interface DashboardPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [analytics, setAnalytics] = useState<PatientAnalytics | null>(null);
  const [recentSymptoms, setRecentSymptoms] = useState<Symptom[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch patient, analytics, and recent 5 symptoms in parallel
      const [patientData, analyticsData, recentData] = await Promise.all([
        apiService.getPatient(DEMO_PATIENT_ID),
        apiService.getAnalytics(DEMO_PATIENT_ID, 30),
        apiService.getRecentSymptoms(DEMO_PATIENT_ID, 5),
      ]);

      setPatient(patientData);
      setAnalytics(analyticsData);
      setRecentSymptoms(recentData);
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      setError(err.message || 'Could not connect to the backend service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const formatShortDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex flex-col items-center justify-center space-y-4 py-24">
          <RefreshCw className="w-8 h-8 text-brand-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600">Loading patient metrics & records...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-rose-900 mb-1">Backend Connection Error</h3>
          <p className="text-sm text-rose-700 mb-4">{error}</p>
          <button
            onClick={loadDashboardData}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>
        </div>
      </div>
    );
  }

  const chartData = analytics?.daily_averages || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Patient Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time symptom telemetry and longitudinal severity analytics.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold bg-brand-600 hover:bg-brand-700 text-white text-sm shadow-sm transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Symptom</span>
          </button>

          <button
            onClick={() => onNavigate('history')}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm shadow-sm transition-all"
          >
            <History className="w-4 h-4" />
            <span>View Full History</span>
          </button>
        </div>
      </div>

      {/* Section A: Patient Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Patient Identity */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Patient</span>
            <User className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-lg font-bold text-slate-900 truncate">
            {patient?.name || 'Alex Johnson'}
          </div>
          <div className="text-xs text-slate-500 font-mono mt-1 truncate" title={patient?.id}>
            ID: {patient?.id}
          </div>
        </div>

        {/* Card 2: Total Recorded Entries */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Entries</span>
            <Activity className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">
            {analytics?.total_entries ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Recorded observations in database
          </div>
        </div>

        {/* Card 3: Most Recent Entry Date */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Latest Entry</span>
            <Calendar className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-base font-bold text-slate-900 truncate">
            {analytics?.most_recent_date ? formatDate(analytics.most_recent_date) : 'No entries yet'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {analytics?.most_recent_date ? 'Synchronized with DB' : 'Awaiting first record'}
          </div>
        </div>

        {/* Card 4: Average Severity */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Avg Severity</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {analytics?.average_severity !== null && analytics?.average_severity !== undefined
                ? analytics.average_severity.toFixed(1)
                : '—'}
            </span>
            <span className="text-sm font-semibold text-slate-400">/ 10</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {analytics?.recorded_days_count ?? 0} days recorded in last 30d
          </div>
        </div>
      </div>

      {/* Section C: Severity Trend Visualization (Recharts 30-day Line Chart) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 mb-4 border-b border-slate-100 gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-brand-600" />
              <span>30-Day Symptom Severity Trend</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily average symptom severity from recorded observations. Days without symptoms are not represented as zero.
            </p>
          </div>
          <div className="flex items-center space-x-3 text-xs text-slate-500">
            <span className="flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-full bg-brand-500"></span>
              <span>Daily Avg Severity (1–10)</span>
            </span>
          </div>
        </div>

        {chartData.length > 0 ? (
          <div className="h-72 w-full">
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
          <div className="h-64 flex flex-col items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center p-6">
            <TrendingUp className="w-10 h-10 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No sufficient data for 30-day severity trend</p>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Record your first symptom to start plotting your daily severity averages and trajectory.
            </p>
            <button
              onClick={() => onNavigate('form')}
              className="mt-4 px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 transition-colors"
            >
              Log First Symptom
            </button>
          </div>
        )}
      </div>

      {/* Section B: Recent Symptoms (Latest 5 Entries) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              <span>Recent Symptoms (Latest 5)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              The latest recorded clinical notes and severity inputs.
            </p>
          </div>

          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentSymptoms.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {recentSymptoms.map((item) => (
              <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/50 rounded-lg px-2 transition-colors">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900">
                    {item.symptom_description}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(item.timestamp)}</span>
                  </p>
                </div>
                <div className="shrink-0">
                  <SeverityBadge severity={item.severity} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-500 text-sm">
            <p>No symptoms recorded yet for this patient.</p>
            <button
              onClick={() => onNavigate('form')}
              className="mt-3 text-brand-600 font-semibold text-xs hover:underline"
            >
              + Record a symptom now
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
