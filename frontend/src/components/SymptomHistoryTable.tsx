import React, { useState, useEffect } from 'react';
import {
  History as HistoryIcon,
  Search,
  Filter,
  RefreshCw,
  Clock,
  ArrowUpDown,
  AlertCircle
} from 'lucide-react';
import { apiService } from '../services/api';
import { Symptom } from '../types';
import { SeverityBadge } from './SeverityBadge';

export interface SymptomHistoryTableProps {
  patientId: string;
  refreshTrigger?: number;
  showTitle?: boolean;
}

export const SymptomHistoryTable: React.FC<SymptomHistoryTableProps> = ({
  patientId,
  refreshTrigger = 0,
  showTitle = true,
}) => {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      // Query backend in ascending chronological order (oldest at top, latest at bottom)
      const data = await apiService.getSymptoms(patientId);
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
  }, [patientId, refreshTrigger]);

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

  // Filter symptoms based on search and severity
  const filteredSymptoms = symptoms.filter((s) => {
    const matchesSearch = s.symptom_description.toLowerCase().includes(searchQuery.toLowerCase());
    let matchesSeverity = true;
    if (severityFilter === 'mild') matchesSeverity = s.severity <= 3;
    else if (severityFilter === 'moderate') matchesSeverity = s.severity >= 4 && s.severity <= 6;
    else if (severityFilter === 'severe') matchesSeverity = s.severity >= 7;

    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="space-y-4 text-white">
      {/* Optional Title Bar */}
      {showTitle && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
              <HistoryIcon className="w-5 h-5 text-white" />
              <span>Symptom Observation Log</span>
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Chronological log of recorded observations for patient <span className="font-mono text-white">{patientId}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchHistory}
            className="self-start sm:self-auto inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 shadow-sm transition-colors"
            title="Refresh records from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Table</span>
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-900/90 p-3 rounded-2xl border border-neutral-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search symptoms by description..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs sm:text-sm border border-neutral-800 bg-neutral-950 focus:outline-none focus:ring-1 focus:ring-white text-white placeholder-neutral-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-neutral-400" />
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm border border-neutral-800 bg-neutral-950 text-white focus:outline-none focus:ring-1 focus:ring-white"
          >
            <option value="all" className="bg-neutral-950 text-white">All Severities</option>
            <option value="mild" className="bg-neutral-950 text-white">Mild (1–3)</option>
            <option value="moderate" className="bg-neutral-950 text-white">Moderate (4–6)</option>
            <option value="severe" className="bg-neutral-950 text-white">Severe (7–10)</option>
          </select>
        </div>
      </div>

      {/* Chronological Table */}
      <div className="bg-neutral-900/90 rounded-2xl border border-neutral-800 shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between text-xs text-neutral-400 font-semibold">
          <span className="flex items-center space-x-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
            <span>Ascending Chronological Order (Oldest at top → Latest at bottom)</span>
          </span>
          <span>
            {filteredSymptoms.length} of {symptoms.length} entries
          </span>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-7 h-7 text-white animate-spin" />
            <p className="text-sm text-neutral-400 font-medium">Retrieving database records...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-white">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-white" />
            <p className="text-sm font-semibold">{error}</p>
            <button
              onClick={fetchHistory}
              className="mt-3 text-xs underline font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredSymptoms.length === 0 ? (
          <div className="py-16 text-center text-neutral-400">
            <Clock className="w-10 h-10 text-neutral-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-white">No symptom records found</p>
            <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
              {searchQuery || severityFilter !== 'all'
                ? 'Try adjusting your search keywords or severity filters.'
                : 'No symptoms have been recorded yet for this patient.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-950/60 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  <th className="py-3 px-6">#</th>
                  <th className="py-3 px-6">Date & Time</th>
                  <th className="py-3 px-6">Description</th>
                  <th className="py-3 px-6">Severity</th>
                  <th className="py-3 px-6">Patient ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 text-sm text-neutral-200">
                {filteredSymptoms.map((entry, index) => (
                  <tr key={entry.id} className="hover:bg-neutral-800/50 transition-colors">
                    <td className="py-4 px-6 text-xs font-mono text-neutral-400">
                      {index + 1}
                    </td>
                    <td className="py-4 px-6 text-xs text-neutral-400 whitespace-nowrap font-medium">
                      {formatDate(entry.timestamp)}
                    </td>
                    <td className="py-4 px-6 font-medium text-white max-w-md">
                      {entry.symptom_description}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <SeverityBadge severity={entry.severity} />
                    </td>
                    <td className="py-4 px-6 font-mono text-xs text-neutral-400 truncate max-w-[140px]" title={entry.patient_id}>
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
