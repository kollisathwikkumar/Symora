import React, { useState, useEffect } from 'react';
import {
  History as HistoryIcon,
  Search,
  Filter,
  RefreshCw,
  PlusCircle,
  Clock,
  ArrowUpDown,
  AlertCircle
} from 'lucide-react';
import { apiService } from '../services/api';
import { Symptom, DEMO_PATIENT_ID } from '../types';
import { SeverityBadge } from '../components/SeverityBadge';

interface SymptomHistoryPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
}

export const SymptomHistoryPage: React.FC<SymptomHistoryPageProps> = ({ onNavigate }) => {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      // Backend returns records in ascending timestamp order (oldest at top, latest at bottom)
      const data = await apiService.getSymptoms(DEMO_PATIENT_ID);
      setSymptoms(data);
    } catch (err: any) {
      console.error('Failed to load symptom history:', err);
      setError(err.message || 'Could not retrieve patient symptom records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const formatDate = (dateStr: string) => {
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

  // Filter symptoms based on user input
  const filteredSymptoms = symptoms.filter((s) => {
    const matchesSearch = s.symptom_description.toLowerCase().includes(searchQuery.toLowerCase());
    let matchesSeverity = true;
    if (severityFilter === 'mild') matchesSeverity = s.severity <= 3;
    else if (severityFilter === 'moderate') matchesSeverity = s.severity >= 4 && s.severity <= 6;
    else if (severityFilter === 'severe') matchesSeverity = s.severity >= 7;

    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <HistoryIcon className="w-7 h-7 text-brand-600" />
            <span>Symptom History</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete chronological record for patient{' '}
            <span className="font-semibold text-slate-700">Alex Johnson</span>{' '}
            <span className="font-mono text-xs">({DEMO_PATIENT_ID})</span>.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchHistory}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm transition-colors"
            title="Refresh from database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Symptom</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search symptoms by description..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-800"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="all">All Severities</option>
            <option value="mild">Mild (1–3)</option>
            <option value="moderate">Moderate (4–6)</option>
            <option value="severe">Severe (7–10)</option>
          </select>
        </div>
      </div>

      {/* Chronological Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 font-semibold">
          <span className="flex items-center space-x-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span>Ascending Chronological Order (Oldest at top → Latest at bottom)</span>
          </span>
          <span>
            {filteredSymptoms.length} of {symptoms.length} entries
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-7 h-7 text-brand-600 animate-spin" />
            <p className="text-sm text-slate-500 font-medium">Retrieving database records...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-semibold">{error}</p>
            <button
              onClick={fetchHistory}
              className="mt-3 text-xs underline font-bold"
            >
              Try Again
            </button>
          </div>
        ) : filteredSymptoms.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No symptom records found</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {searchQuery || severityFilter !== 'all'
                ? 'Try adjusting your search keywords or severity filters.'
                : 'No symptoms have been recorded yet for this patient.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">#</th>
                  <th className="py-3 px-6">Date & Time</th>
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-6">Severity</th>
                  <th className="py-3 px-6">Patient ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
                {filteredSymptoms.map((entry, index) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6 text-xs font-mono text-slate-400">
                      {index + 1}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600 whitespace-nowrap font-medium">
                      {formatDate(entry.timestamp)}
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-900 max-w-md">
                      {entry.symptom_description}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <SeverityBadge severity={entry.severity} />
                    </td>
                    <td className="py-4 px-6 font-mono text-xs text-slate-400 truncate max-w-[140px]" title={entry.patient_id}>
                      {entry.patient_id.slice(0, 8)}...
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
