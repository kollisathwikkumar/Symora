import React, { useState, useEffect } from 'react';
import {
  Activity,
  PlusCircle,
  History,
  TrendingUp,
  Calendar,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  BarChart3,
  Sliders
} from 'lucide-react';
import { apiService } from '../services/api';
import { Patient, PatientAnalytics, DEFAULT_PATIENT_ID } from '../types';
import { PatientSelector } from '../components/PatientSelector';
import { SymptomTrendChart } from '../components/SymptomTrendChart';
import { GridPulse } from '../components/ui/grid-pulse';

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

  const total = analytics?.total_entries || 0;
  const breakdown = analytics?.severity_breakdown;
  const mildPct = breakdown?.mild_pct ?? 0;
  const modPct = breakdown?.moderate_pct ?? 0;
  const sevPct = breakdown?.severe_pct ?? 0;

  return (
    <div className="relative min-h-[calc(100vh-80px)] w-full overflow-hidden">
      <GridPulse className="opacity-70" />
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-8 text-white">
        {/* Header & Cockpit Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-neutral-800">
          <div>
            <div className="flex items-center space-x-2.5">
              <span className="p-1.5 rounded-lg bg-white/10 text-white">
                <Activity className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Health & Analytics Cockpit
              </h1>
            </div>
            <p className="text-sm text-neutral-400 mt-1">
              Macro telemetry, 30-day longitudinal severity trends, and distribution patterns for{' '}
              <span className="font-semibold text-white">{activePatient?.name || 'Alex Johnson'}</span>.
            </p>
          </div>

          <div className="flex items-center space-x-3 self-start sm:self-auto">
            <button
              onClick={handleRefresh}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 shadow-sm transition-colors"
              title="Refresh analytics data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={() => onNavigate('form')}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl font-semibold bg-white hover:bg-neutral-200 text-black text-xs sm:text-sm shadow-sm transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Log Symptom</span>
            </button>
          </div>
        </div>

        {/* Patient Switcher */}
        <PatientSelector
          patients={patients}
          selectedPatientId={selectedPatientId}
          onSelectPatient={onSelectPatient}
          onRefreshPatients={onRefreshPatients}
        />

        {error && (
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 text-center max-w-lg mx-auto">
            <AlertCircle className="w-10 h-10 text-white mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">Backend Connection Error</h3>
            <p className="text-sm text-neutral-400 mb-4">{error}</p>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-white text-black font-semibold text-sm hover:bg-neutral-200 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Connection</span>
            </button>
          </div>
        )}

        {/* Section 1: Key Telemetry Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Total Recorded Observations */}
          <div className="bg-neutral-900/90 rounded-2xl p-5 border border-neutral-800 shadow-sm hover:border-neutral-700 transition-all">
            <div className="flex items-center justify-between text-neutral-400 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Total Entries</span>
              <div className="p-2 rounded-xl bg-white/5 text-white">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-white">
              {loading ? '—' : analytics?.total_entries ?? 0}
            </div>
            <div className="text-xs text-neutral-400 mt-1 flex items-center justify-between">
              <span>Historical observations</span>
              <span className="font-semibold text-white">In Database</span>
            </div>
          </div>

          {/* Card 2: 30-Day Average Severity */}
          <div className="bg-neutral-900/90 rounded-2xl p-5 border border-neutral-800 shadow-sm hover:border-neutral-700 transition-all">
            <div className="flex items-center justify-between text-neutral-400 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">30-Day Avg Severity</span>
              <div className="p-2 rounded-xl bg-white/5 text-white">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-white">
                {loading
                  ? '—'
                  : analytics?.average_severity !== null && analytics?.average_severity !== undefined
                  ? analytics.average_severity.toFixed(1)
                  : '—'}
              </span>
              <span className="text-sm font-semibold text-neutral-500">/ 10</span>
            </div>
            <div className="text-xs text-neutral-400 mt-1">
              {analytics?.average_severity ? (
                <span className="font-semibold text-white">
                  {analytics.average_severity <= 3
                    ? 'Mild baseline (1–3)'
                    : analytics.average_severity <= 6
                    ? 'Moderate baseline (4–6)'
                    : 'Elevated severity (7–10)'}
                </span>
              ) : (
                'No entries in 30d'
              )}
            </div>
          </div>

          {/* Card 3: Intensity Range (Lowest to Highest) */}
          <div className="bg-neutral-900/90 rounded-2xl p-5 border border-neutral-800 shadow-sm hover:border-neutral-700 transition-all">
            <div className="flex items-center justify-between text-neutral-400 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Intensity Range</span>
              <div className="p-2 rounded-xl bg-white/5 text-white">
                <Sliders className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-white">
              {loading
                ? '—'
                : analytics?.lowest_severity !== null && analytics?.highest_severity !== null
                ? `${analytics?.lowest_severity} → ${analytics?.highest_severity}`
                : '—'}
            </div>
            <div className="text-xs text-neutral-400 mt-1">
              Lowest to peak recorded severity
            </div>
          </div>

          {/* Card 4: Active Tracking Days */}
          <div className="bg-neutral-900/90 rounded-2xl p-5 border border-neutral-800 shadow-sm hover:border-neutral-700 transition-all">
            <div className="flex items-center justify-between text-neutral-400 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Active Days</span>
              <div className="p-2 rounded-xl bg-white/5 text-white">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-white">
              {loading ? '—' : analytics?.recorded_days_count ?? 0}{' '}
              <span className="text-sm font-normal text-neutral-500">/ 30d</span>
            </div>
            <div className="text-xs text-neutral-400 mt-1 truncate">
              Latest: {analytics?.most_recent_date ? formatDate(analytics.most_recent_date) : 'N/A'}
            </div>
          </div>
        </div>

        {/* Section 2: Macro Visualizations Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (2 cols): 30-Day Severity Trajectory Chart */}
          <div className="lg:col-span-2">
            <SymptomTrendChart
              patientId={selectedPatientId}
              patientName={activePatient?.name}
              refreshTrigger={refreshKey}
              onNavigateToForm={() => onNavigate('form')}
              title="30-Day Severity Trajectory"
            />
          </div>

          {/* Right Column (1 col): Severity Distribution Breakdown Widget */}
          <div className="bg-neutral-900/90 rounded-2xl p-6 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <div>
              <div className="pb-4 mb-4 border-b border-neutral-800">
                <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5 text-white" />
                  <span>Severity Distribution</span>
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Proportion of symptoms categorized by clinical intensity tier.
                </p>
              </div>

              {total > 0 ? (
                <div className="space-y-5 py-2">
                  {/* Mild Tier (1-3) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        <span>Mild (1–3)</span>
                      </span>
                      <span className="text-neutral-300 font-bold">
                        {breakdown?.mild_count ?? 0} entries ({mildPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-800">
                      <div
                        className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${mildPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">Noticeable discomfort, manageable</p>
                  </div>

                  {/* Moderate Tier (4-6) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        <span>Moderate (4–6)</span>
                      </span>
                      <span className="text-neutral-300 font-bold">
                        {breakdown?.moderate_count ?? 0} entries ({modPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-800">
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">Interferes with regular activities</p>
                  </div>

                  {/* Severe Tier (7-10) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                        <span>Severe (7–10)</span>
                      </span>
                      <span className="text-neutral-300 font-bold">
                        {breakdown?.severe_count ?? 0} entries ({sevPct}%)
                      </span>
                    </div>
                    <div className="w-full bg-neutral-950 h-2.5 rounded-full overflow-hidden border border-neutral-800">
                      <div
                        className="bg-rose-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${sevPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">Debilitating intensity, limits focus</p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-neutral-500 text-xs">
                  No observations recorded to plot severity distribution.
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-neutral-800 text-xs text-neutral-400 flex items-center justify-between">
              <span>Sample size: {total} logs</span>
              <span className="text-white font-medium">100% database fidelity</span>
            </div>
          </div>
        </div>

        {/* Section 3: Distinct Quick Action Portals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Portal 1: Symptom Form */}
          <div
            onClick={() => onNavigate('form')}
            className="p-6 rounded-2xl bg-neutral-900/90 border border-neutral-800 hover:border-white/40 cursor-pointer shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center shadow-sm">
                <PlusCircle className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center space-x-1 text-xs font-semibold text-neutral-300 group-hover:text-white group-hover:translate-x-1 transition-all">
                <span>Log Entry</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-base font-bold text-white group-hover:underline transition-colors">
              Record New Symptom
            </h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Document symptoms using keyboard input or the local SraVaani voice recognition engine. Choose severity from 1 to 10.
            </p>
          </div>

          {/* Portal 2: Complete Medical Ledger (History) */}
          <div
            onClick={() => onNavigate('history')}
            className="p-6 rounded-2xl bg-neutral-900/90 border border-neutral-800 hover:border-white/40 cursor-pointer shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center shadow-sm border border-neutral-700">
                <History className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center space-x-1 text-xs font-semibold text-neutral-300 group-hover:text-white group-hover:translate-x-1 transition-all">
                <span>Open Ledger</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-base font-bold text-white group-hover:underline transition-colors">
              Explore Full Medical Ledger
            </h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Inspect every chronological observation, search specific symptom descriptions, filter by severity tiers, and audit complete timestamps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
