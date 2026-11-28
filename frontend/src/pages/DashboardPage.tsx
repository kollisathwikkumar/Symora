import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  History,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { apiService } from '../services/api';
import { Patient, PatientAnalytics, DEFAULT_PATIENT_ID } from '../types';
import { PatientHeaderControl } from '../components/PatientSelector';
import { SymptomTrendChart } from '../components/SymptomTrendChart';

interface DashboardPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  selectedPatientId = DEFAULT_PATIENT_ID,
  onSelectPatient = () => {},
  patients = [],
  onRefreshPatients,
}) => {
  const [analytics, setAnalytics] = useState<PatientAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const activePatient = patients.find((p) => p.id === selectedPatientId);

  const loadDashboardData = async () => {
    if (!selectedPatientId) return;
    try {
      setLoading(true);
      setError(null);
      const analyticsData = await apiService.getAnalytics(selectedPatientId, 30);
      setAnalytics(analyticsData);
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      setError(err?.message || 'Could not connect to the backend service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [selectedPatientId, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    if (onRefreshPatients) onRefreshPatients();
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'None';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const total = analytics?.total_entries || 0;
  const breakdown = analytics?.severity_breakdown;
  const mildPct = breakdown?.mild_pct ?? 0;
  const modPct = breakdown?.moderate_pct ?? 0;
  const sevPct = breakdown?.severe_pct ?? 0;

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-3.5 text-neutral-900 dark:text-white transition-colors duration-200">
      {/* Balanced Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3">
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white tracking-tight">Dashboard</h1>
          <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 hidden sm:block" />

          <PatientHeaderControl
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={onSelectPatient}
            onRefreshPatients={onRefreshPatients}
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors shadow-xs"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors shadow-xs"
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg font-bold bg-neutral-950 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-black text-xs transition-colors shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Log Symptom</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-neutral-900 border border-red-200 dark:border-neutral-800 rounded-xl p-3 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center space-x-2 text-red-700 dark:text-neutral-300">
            <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-2.5 py-1 bg-red-600 dark:bg-white text-white dark:text-black font-bold rounded-lg text-xs hover:bg-red-700 dark:hover:bg-neutral-200 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Balanced KPI Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 shrink-0">
        {/* Card 1: Total Entries */}
        <div className="bg-white dark:bg-neutral-900/80 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between min-h-[95px] transition-colors duration-200">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Total Entries</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white mt-1">
            {loading ? '—' : analytics?.total_entries ?? 0}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 font-medium">Recorded observations</span>
        </div>

        {/* Card 2: 30-Day Average */}
        <div className="bg-white dark:bg-neutral-900/80 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between min-h-[95px] transition-colors duration-200">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">30-Day Avg</span>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white">
              {loading
                ? '—'
                : analytics?.average_severity !== null && analytics?.average_severity !== undefined
                ? analytics.average_severity.toFixed(1)
                : '—'}
            </span>
            <span className="text-xs font-semibold text-neutral-500">/ 10</span>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 font-medium">
            {analytics?.average_severity !== null && analytics?.average_severity !== undefined
              ? analytics.average_severity <= 3
                ? 'Mild baseline'
                : analytics.average_severity <= 6
                ? 'Moderate baseline'
                : 'Elevated baseline'
              : 'No entries'}
          </span>
        </div>

        {/* Card 3: Intensity Range */}
        <div className="bg-white dark:bg-neutral-900/80 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between min-h-[95px] transition-colors duration-200">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Severity Range</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white mt-1">
            {loading
              ? '—'
              : analytics?.lowest_severity !== null && analytics?.highest_severity !== null
              ? `${analytics?.lowest_severity} → ${analytics?.highest_severity}`
              : '—'}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 font-medium">Lowest to peak</span>
        </div>

        {/* Card 4: Active Days */}
        <div className="bg-white dark:bg-neutral-900/80 rounded-2xl p-4 sm:p-5 border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between min-h-[95px] transition-colors duration-200">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Active Days</span>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white">
              {loading ? '—' : analytics?.recorded_days_count ?? 0}
            </span>
            <span className="text-xs font-semibold text-neutral-500">/ 30d</span>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 font-medium truncate">
            {analytics?.recorded_days_count ? `${analytics.recorded_days_count} active tracking days` : '0 days logged'}
          </span>
        </div>
      </div>

      {/* Main Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left (2 cols): Severity Trajectory */}
        <div className="lg:col-span-2">
          <SymptomTrendChart
            patientId={selectedPatientId}
            patientName={activePatient?.name}
            refreshTrigger={refreshKey}
            onNavigateToForm={() => onNavigate('form')}
            title="Severity Trajectory"
          />
        </div>

        {/* Right (1 col): Severity Distribution */}
        <div className="lg:col-span-1 flex flex-col justify-between bg-white dark:bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-200 dark:border-neutral-800 shadow-sm transition-colors duration-200">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200 dark:border-neutral-800/80">
              <h2 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white tracking-tight">Severity Distribution</h2>
              <span className="text-xs font-semibold px-2 py-0.5 bg-neutral-100 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 rounded-lg border border-neutral-200 dark:border-neutral-800">
                {total} logs
              </span>
            </div>

            {total > 0 ? (
              <div className="space-y-4 pt-4">
                {/* Mild Tier (1-3) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>Severity 1–3</span>
                    </span>
                    <span className="text-neutral-950 dark:text-white font-bold">
                      {breakdown?.mild_count ?? 0} ({mildPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-200 dark:border-neutral-800">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${mildPct}%` }}
                    />
                  </div>
                </div>

                {/* Moderate Tier (4-6) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span>Severity 4–6</span>
                    </span>
                    <span className="text-neutral-950 dark:text-white font-bold">
                      {breakdown?.moderate_count ?? 0} ({modPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-200 dark:border-neutral-800">
                    <div
                      className="bg-amber-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${modPct}%` }}
                    />
                  </div>
                </div>

                {/* Severe Tier (7-10) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Severity 7–10</span>
                    </span>
                    <span className="text-neutral-950 dark:text-white font-bold">
                      {breakdown?.severe_count ?? 0} ({sevPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-100 dark:bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-200 dark:border-neutral-800">
                    <div
                      className="bg-rose-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${sevPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-neutral-500 text-xs">
                No observations recorded yet.
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800/80 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Last entry</span>
            <span className="text-neutral-800 dark:text-neutral-200 font-semibold">
              {analytics?.most_recent_date ? formatDate(analytics.most_recent_date) : 'None'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
