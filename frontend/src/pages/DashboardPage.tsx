import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  History,
  AlertCircle,
  RefreshCw,
  UserPlus,
  X
} from 'lucide-react';
import { apiService } from '../services/api';
import { Patient, PatientAnalytics, DEFAULT_PATIENT_ID } from '../types';
import { PatientSelector } from '../components/PatientSelector';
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
  const [showPatientModal, setShowPatientModal] = useState<boolean>(false);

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
    <div className="flex-1 min-h-0 w-full max-w-7xl mx-auto flex flex-col justify-between space-y-4 text-white">
      {/* Prominent Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Dashboard</h1>
          <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

          {/* Inline Patient Selector */}
          <div className="flex items-center space-x-2">
            <select
              value={selectedPatientId}
              onChange={(e) => {
                if (e.target.value === '__manage__') {
                  setShowPatientModal(true);
                } else {
                  onSelectPatient(e.target.value);
                }
              }}
              className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-xs sm:text-sm rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-white transition-colors"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id} className="bg-neutral-950 text-white">
                  {p.name}
                </option>
              ))}
              {!patients.some((p) => p.id === selectedPatientId) && (
                <option value={selectedPatientId} className="bg-neutral-950 text-white">
                  {selectedPatientId.slice(0, 8)}...
                </option>
              )}
              <option value="__manage__" className="bg-neutral-950 text-neutral-400">
                + Manage Patients...
              </option>
            </select>

            <button
              type="button"
              onClick={() => setShowPatientModal(true)}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white transition-colors"
              title="Add or manage patients"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl font-bold bg-white hover:bg-neutral-200 text-black text-xs sm:text-sm transition-colors shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Symptom</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3.5 flex items-center justify-between text-xs sm:text-sm shrink-0">
          <div className="flex items-center space-x-2 text-neutral-300">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1 bg-white text-black font-bold rounded-lg text-xs hover:bg-neutral-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* Prominent KPI Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        {/* Card 1: Total Entries */}
        <div className="bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-800 shadow-sm flex flex-col justify-between hover:border-neutral-700 transition-all">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Total Entries</span>
          <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1.5">
            {loading ? '—' : analytics?.total_entries ?? 0}
          </div>
          <span className="text-xs text-neutral-500 mt-1.5 font-medium">Recorded observations</span>
        </div>

        {/* Card 2: 30-Day Average */}
        <div className="bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-800 shadow-sm flex flex-col justify-between hover:border-neutral-700 transition-all">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">30-Day Avg</span>
          <div className="flex items-baseline space-x-1.5 mt-1.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-white">
              {loading
                ? '—'
                : analytics?.average_severity !== null && analytics?.average_severity !== undefined
                ? analytics.average_severity.toFixed(1)
                : '—'}
            </span>
            <span className="text-sm font-semibold text-neutral-500">/ 10</span>
          </div>
          <span className="text-xs text-neutral-500 mt-1.5 font-medium">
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
        <div className="bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-800 shadow-sm flex flex-col justify-between hover:border-neutral-700 transition-all">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Severity Range</span>
          <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1.5">
            {loading
              ? '—'
              : analytics?.lowest_severity !== null && analytics?.highest_severity !== null
              ? `${analytics?.lowest_severity} → ${analytics?.highest_severity}`
              : '—'}
          </div>
          <span className="text-xs text-neutral-500 mt-1.5 font-medium">Lowest to peak</span>
        </div>

        {/* Card 4: Active Days */}
        <div className="bg-neutral-900/80 rounded-2xl p-5 sm:p-6 border border-neutral-800 shadow-sm flex flex-col justify-between hover:border-neutral-700 transition-all">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Active Days</span>
          <div className="flex items-baseline space-x-1.5 mt-1.5">
            <span className="text-3xl sm:text-4xl font-extrabold text-white">
              {loading ? '—' : analytics?.recorded_days_count ?? 0}
            </span>
            <span className="text-sm font-semibold text-neutral-500">/ 30d</span>
          </div>
          <span className="text-xs text-neutral-500 mt-1.5 font-medium truncate">
            {analytics?.recorded_days_count ? `${analytics.recorded_days_count} active tracking days` : '0 days logged'}
          </span>
        </div>
      </div>

      {/* Main Visualizations Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left (2 cols): Severity Trajectory */}
        <div className="lg:col-span-2 h-full flex flex-col min-h-0">
          <SymptomTrendChart
            patientId={selectedPatientId}
            patientName={activePatient?.name}
            refreshTrigger={refreshKey}
            onNavigateToForm={() => onNavigate('form')}
            title="Severity Trajectory"
          />
        </div>

        {/* Right (1 col): Severity Distribution */}
        <div className="lg:col-span-1 h-full flex flex-col justify-between bg-neutral-900/80 rounded-2xl p-6 sm:p-7 border border-neutral-800 shadow-md min-h-0">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800/80">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Severity Distribution</h2>
              <span className="text-xs font-semibold px-2.5 py-1 bg-neutral-950 text-neutral-300 rounded-lg border border-neutral-800">
                {total} logs
              </span>
            </div>

            {total > 0 ? (
              <div className="space-y-6 pt-5">
                {/* Mild Tier (1-3) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-200 flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span>Mild (1–3)</span>
                    </span>
                    <span className="text-white font-bold">
                      {breakdown?.mild_count ?? 0} ({mildPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-950 h-3 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${mildPct}%` }}
                    />
                  </div>
                </div>

                {/* Moderate Tier (4-6) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-200 flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span>Moderate (4–6)</span>
                    </span>
                    <span className="text-white font-bold">
                      {breakdown?.moderate_count ?? 0} ({modPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-950 h-3 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className="bg-amber-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${modPct}%` }}
                    />
                  </div>
                </div>

                {/* Severe Tier (7-10) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-neutral-200 flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span>Severe (7–10)</span>
                    </span>
                    <span className="text-white font-bold">
                      {breakdown?.severe_count ?? 0} ({sevPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-950 h-3 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className="bg-rose-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${sevPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-neutral-500 text-sm">
                No observations recorded yet.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-neutral-800/80 flex items-center justify-between text-xs sm:text-sm text-neutral-400">
            <span>Last entry</span>
            <span className="text-neutral-200 font-semibold">
              {analytics?.most_recent_date ? formatDate(analytics.most_recent_date) : 'None'}
            </span>
          </div>
        </div>
      </div>

      {/* Patient Management Modal (Zero footprint unless opened) */}
      {showPatientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <h3 className="font-bold text-base">Select or Register Patient</h3>
              <button
                type="button"
                onClick={() => setShowPatientModal(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PatientSelector
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatient={(id) => {
                onSelectPatient(id);
                setShowPatientModal(false);
              }}
              onRefreshPatients={onRefreshPatients}
            />
          </div>
        </div>
      )}
    </div>
  );
};
