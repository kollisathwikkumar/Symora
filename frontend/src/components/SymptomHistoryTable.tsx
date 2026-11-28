import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  Clock,
  AlertCircle,
  Languages,
  Download,
} from 'lucide-react';
import { apiService } from '../services/api';
import { Symptom } from '../types';
import { getLanguageName } from '../lib/languages';
import { SeverityBadge } from './SeverityBadge';

export interface SymptomHistoryTableProps {
  patientId: string;
  refreshTrigger?: number;
  onRefresh?: () => void;
  onSymptomsLoaded?: (symptoms: Symptom[]) => void;
  onOpenReport?: () => void;
}

export const SymptomHistoryTable: React.FC<SymptomHistoryTableProps> = ({
  patientId,
  refreshTrigger = 0,
  onSymptomsLoaded,
  onOpenReport,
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
      const data = await apiService.getSymptoms(patientId);
      setSymptoms(data);
      if (onSymptomsLoaded) {
        onSymptomsLoaded(data);
      }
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

  const filteredSymptoms = symptoms.filter((s) => {
    const matchesSearch = s.symptom_description.toLowerCase().includes(searchQuery.toLowerCase());
    let matchesSeverity = true;
    if (severityFilter === 'mild') matchesSeverity = s.severity <= 3;
    else if (severityFilter === 'moderate') matchesSeverity = s.severity >= 4 && s.severity <= 6;
    else if (severityFilter === 'severe') matchesSeverity = s.severity >= 7;

    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="flex flex-col space-y-3 text-neutral-900 dark:text-white transition-colors duration-200">
      {/* Search & Filter Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white dark:bg-neutral-900/80 p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm shrink-0 transition-colors duration-200">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search symptoms by description..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 transition-colors"
          />
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5 text-neutral-400" />
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
            >
              <option value="all" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">All Severities</option>
              <option value="mild" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">Severity 1–3</option>
              <option value="moderate" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">Severity 4–6</option>
              <option value="severe" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">Severity 7–10</option>
            </select>
          </div>

          <span className="text-xs text-neutral-700 dark:text-neutral-300 font-semibold px-2.5 py-1.5 bg-neutral-100 dark:bg-neutral-950 rounded-xl border border-neutral-200 dark:border-neutral-800">
            {filteredSymptoms.length} of {symptoms.length} logs
          </span>

          {onOpenReport && (
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-950 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors text-xs font-medium"
              title="Download report"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>
          )}

          <button
            type="button"
            onClick={fetchHistory}
            className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-950 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors"
            title="Refresh logs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Balanced Table Card with Internal Scrolling */}
      <div className="bg-white dark:bg-neutral-900/80 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col overflow-hidden max-h-[460px] transition-colors duration-200">
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-2.5 py-12">
            <RefreshCw className="w-5 h-5 text-neutral-900 dark:text-white animate-spin" />
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Loading history records...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center p-6 text-neutral-900 dark:text-white text-center">
            <AlertCircle className="w-6 h-6 mx-auto mb-2 text-rose-500 dark:text-rose-400" />
            <p className="text-xs font-semibold">{error}</p>
            <button
              onClick={fetchHistory}
              className="mt-2 px-3 py-1 bg-neutral-950 dark:bg-white text-white dark:text-black font-bold rounded-lg text-xs hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filteredSymptoms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-neutral-400">
            <Clock className="w-8 h-8 text-neutral-400 dark:text-neutral-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-900 dark:text-white">No symptom records found</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm text-center">
              {searchQuery || severityFilter !== 'all'
                ? 'Try adjusting your search query or filter.'
                : 'No symptoms have been logged yet for this patient.'}
            </p>
          </div>
        ) : (
          <div className="overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-neutral-50/95 dark:bg-neutral-950/95 backdrop-blur-xs z-10 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="py-3 px-5 w-12">#</th>
                  <th className="py-3 px-5 w-44">Date & Time</th>
                  <th className="py-3 px-5">Description</th>
                  <th className="py-3 px-5 w-32 text-right">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800/60 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200">
                {filteredSymptoms.map((entry, index) => (
                  <tr key={entry.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-neutral-400 dark:text-neutral-500 text-xs">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-5 text-neutral-500 dark:text-neutral-400 whitespace-nowrap font-medium text-xs">
                      {formatDate(entry.timestamp)}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-neutral-950 dark:text-white leading-relaxed">
                      <div>{entry.symptom_description}</div>
                      {entry.original_transcript && (
                        <div className="mt-1 flex items-center space-x-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-sky-600 dark:text-sky-400 text-[10px] font-semibold tracking-wide">
                            <Languages className="w-2.5 h-2.5" />
                            <span>{getLanguageName(entry.detected_language)}</span>
                          </span>
                          <span className="italic truncate max-w-sm" title={entry.original_transcript}>
                            &ldquo;{entry.original_transcript}&rdquo;
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap text-right">
                      <SeverityBadge severity={entry.severity} />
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
