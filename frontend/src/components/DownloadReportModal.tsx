import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Download,
  Calendar,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Symptom } from '../types';
import { apiService } from '../services/api';
import { SeverityBadge } from './SeverityBadge';
import { getLanguageName } from '../lib/languages';

export interface DownloadReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientName?: string;
  initialSymptoms?: Symptom[];
}

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DownloadReportModal: React.FC<DownloadReportModalProps> = ({
  isOpen,
  onClose,
  patientId,
  patientName,
  initialSymptoms,
}) => {
  const [symptoms, setSymptoms] = useState<Symptom[]>(initialSymptoms || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Default date range: past 30 days to today
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toDateInputValue(d);
  });
  const [endDate, setEndDate] = useState<string>(() => toDateInputValue(new Date()));
  const [activePreset, setActivePreset] = useState<number | 'all' | null>(30);
  const [exportFormat, setExportFormat] = useState<'csv' | 'txt'>('csv');
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Sync symptoms if initialSymptoms change or modal opens
  useEffect(() => {
    if (!isOpen) return;

    if (initialSymptoms && initialSymptoms.length > 0) {
      setSymptoms(initialSymptoms);
      return;
    }

    const loadRecords = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiService.getSymptoms(patientId);
        setSymptoms(data);
      } catch (err: any) {
        console.error('Failed to load symptoms for export:', err);
        setError(err.message || 'Failed to retrieve patient symptom records.');
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
  }, [isOpen, patientId, initialSymptoms]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Quick range helpers
  const handleQuickRange = (days: number | 'all') => {
    const end = new Date();
    setEndDate(toDateInputValue(end));

    if (days === 'all') {
      if (symptoms.length > 0) {
        const timestamps = symptoms
          .map((s) => new Date(s.timestamp).getTime())
          .filter((t) => !isNaN(t));
        if (timestamps.length > 0) {
          const minTs = Math.min(...timestamps);
          setStartDate(toDateInputValue(new Date(minTs)));
          return;
        }
      }
      const farPast = new Date();
      farPast.setFullYear(farPast.getFullYear() - 1);
      setStartDate(toDateInputValue(farPast));
    } else {
      const start = new Date();
      start.setDate(start.getDate() - days);
      setStartDate(toDateInputValue(start));
    }
  };

  // Filter symptoms by selected date range
  const filteredSymptoms = useMemo(() => {
    if (!startDate && !endDate) return symptoms;

    const startTs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
    const endTs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : Infinity;

    return symptoms.filter((item) => {
      const itemTs = new Date(item.timestamp).getTime();
      if (isNaN(itemTs)) return true;
      return itemTs >= startTs && itemTs <= endTs;
    });
  }, [symptoms, startDate, endDate]);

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

  const handleDownload = () => {
    if (filteredSymptoms.length === 0) return;

    let content = '';
    let mimeType = 'text/plain;charset=utf-8;';
    let fileExtension = 'txt';

    if (exportFormat === 'csv') {
      mimeType = 'text/csv;charset=utf-8;';
      fileExtension = 'csv';

      const headers = [
        'Record ID',
        'Timestamp',
        'Date',
        'Time',
        'Severity (1-10)',
        'Symptom Note',
        'Original Transcript',
        'Detected Language',
      ];

      const escapeCsv = (val: string | number | undefined | null) => {
        if (val === undefined || val === null) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const rows = filteredSymptoms.map((r) => {
        const d = new Date(r.timestamp);
        const dateStr = !isNaN(d.getTime()) ? d.toISOString().split('T')[0] : r.timestamp;
        const timeStr = !isNaN(d.getTime()) ? d.toTimeString().split(' ')[0] : '';
        return [
          escapeCsv(r.id),
          escapeCsv(r.timestamp),
          escapeCsv(dateStr),
          escapeCsv(timeStr),
          r.severity,
          escapeCsv(r.symptom_description),
          escapeCsv(r.original_transcript || ''),
          escapeCsv(r.detected_language || 'en'),
        ].join(',');
      });

      content = [headers.join(','), ...rows].join('\r\n');
    } else {
      const lines: string[] = [];
      lines.push('================================================================');
      lines.push('                     SYMORA CLINICAL REPORT                     ');
      lines.push('================================================================');
      lines.push(`Patient:        ${patientName || patientId}`);
      lines.push(`Patient ID:     ${patientId}`);
      lines.push(`Date Range:     ${startDate || 'Beginning'} to ${endDate || 'Present'}`);
      lines.push(`Generated:      ${new Date().toLocaleString()}`);
      lines.push(`Total Records:  ${filteredSymptoms.length}`);
      lines.push('----------------------------------------------------------------');
      lines.push('');

      filteredSymptoms.forEach((r, idx) => {
        const dt = formatDate(r.timestamp);
        lines.push(`[Record #${idx + 1}]  ${dt}`);
        lines.push(`Severity:   ${r.severity}/10`);
        lines.push(`Note:       ${r.symptom_description}`);
        if (r.original_transcript) {
          lines.push(
            `Transcript: "${r.original_transcript}" (${getLanguageName(r.detected_language)})`
          );
        }
        lines.push('');
      });

      lines.push('================================================================');
      content = lines.join('\n');
    }

    const filename = `symora-symptom-report_${startDate || 'all'}_to_${endDate || 'all'}.${fileExtension}`;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/85 backdrop-blur-md p-4 sm:p-6 transition-all"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-neutral-950/95 border border-neutral-200 dark:border-neutral-800/80 shadow-2xl p-6 sm:p-7 text-neutral-900 dark:text-white space-y-5 overflow-hidden font-outfit transition-colors duration-200">
        {/* Subtle Top Ambient Glow Line */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-neutral-300 dark:via-neutral-700/60 to-transparent" />

        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900/60 text-[10px] font-semibold tracking-widest uppercase text-neutral-600 dark:text-neutral-400">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-white animate-pulse" />
              <span>Report Export</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950 dark:text-white tracking-tight">
              Download Symptom Notes
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Select date range to filter and export clinical notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 border border-transparent hover:border-neutral-200 dark:hover:border-neutral-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Range Presets & Calendar Date Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Timeframe
            </span>
            <div className="flex items-center space-x-1.5">
              {[
                { label: '7D', val: 7 },
                { label: '30D', val: 30 },
                { label: '90D', val: 90 },
                { label: 'All', val: 'all' as const },
              ].map((preset) => {
                const isActive = activePreset === preset.val;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setActivePreset(preset.val);
                      handleQuickRange(preset.val);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-all ${
                      isActive
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-black shadow-sm'
                        : 'bg-neutral-100 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unified Date Range Bar */}
          <div className="flex items-center space-x-2.5 bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800/80 rounded-2xl p-2.5 px-3.5">
            <Calendar className="w-4 h-4 text-neutral-400 shrink-0" />
            <div className="flex items-center flex-1 justify-between text-xs font-mono">
              <div className="flex items-center space-x-1.5">
                <span className="text-[10px] text-neutral-500 uppercase font-sans font-bold">From</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setActivePreset(null);
                  }}
                  className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-2 py-1 text-neutral-900 dark:text-white text-xs font-mono focus:outline-none focus:border-neutral-900 dark:focus:border-white transition-colors cursor-pointer"
                />
              </div>
              <span className="text-neutral-400 dark:text-neutral-600 font-bold">→</span>
              <div className="flex items-center space-x-1.5">
                <span className="text-[10px] text-neutral-500 uppercase font-sans font-bold">To</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setActivePreset(null);
                  }}
                  className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-lg px-2 py-1 text-neutral-900 dark:text-white text-xs font-mono focus:outline-none focus:border-neutral-900 dark:focus:border-white transition-colors cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Filtered Records List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Matching Records
            </span>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {filteredSymptoms.length} of {symptoms.length} records
            </span>
          </div>

          <div className="max-h-52 overflow-y-auto space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/70 dark:bg-neutral-900/30 p-3">
            {loading ? (
              <div className="flex items-center justify-center py-8 space-x-2 text-neutral-500 dark:text-neutral-400 text-xs">
                <RefreshCw className="w-4 h-4 animate-spin text-neutral-900 dark:text-white" />
                <span>Loading symptom records...</span>
              </div>
            ) : error ? (
              <div className="p-3 text-center text-xs text-rose-500 dark:text-rose-400 flex items-center justify-center space-x-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : filteredSymptoms.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No symptom notes recorded between {startDate || 'start'} and {endDate || 'end'}.
              </div>
            ) : (
              filteredSymptoms.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-xl bg-white dark:bg-neutral-950/80 border border-neutral-200 dark:border-neutral-800/80 space-y-1.5 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors shadow-xs"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
                      {formatDate(entry.timestamp)}
                    </span>
                    <SeverityBadge severity={entry.severity} size="sm" />
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed font-normal">
                    {entry.symptom_description}
                  </p>
                  {entry.original_transcript && (
                    <div className="flex items-center space-x-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 pt-0.5">
                      <span className="text-sky-600 dark:text-sky-400 font-medium">
                        [{getLanguageName(entry.detected_language)}]
                      </span>
                      <span className="italic truncate" title={entry.original_transcript}>
                        &ldquo;{entry.original_transcript}&rdquo;
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Format
          </span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setExportFormat('csv')}
              className={`rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-all ${
                exportFormat === 'csv'
                  ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-950 dark:text-white border border-neutral-300 dark:border-neutral-600'
                  : 'bg-neutral-50 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800 hover:text-black dark:hover:text-white'
              }`}
            >
              CSV
            </button>
            <button
              type="button"
              onClick={() => setExportFormat('txt')}
              className={`rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-all ${
                exportFormat === 'txt'
                  ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-950 dark:text-white border border-neutral-300 dark:border-neutral-600'
                  : 'bg-neutral-50 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800 hover:text-black dark:hover:text-white'
              }`}
            >
              Summary (TXT)
            </button>
          </div>
        </div>

        {/* Footer Actions (Hero Section Pill Button Styling) */}
        <div className="flex items-center justify-end space-x-3 pt-3 border-t border-neutral-200 dark:border-neutral-800/80">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white font-semibold text-xs sm:text-sm h-10 px-5 shadow-xs transition-all"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={filteredSymptoms.length === 0}
            className="rounded-full bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black font-bold text-xs sm:text-sm h-10 px-6 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {downloadSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span>Downloaded</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Report ({filteredSymptoms.length})</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
