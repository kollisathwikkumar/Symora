import React, { useState } from 'react';
import {
  X,
  Trash2,
  AlertTriangle,
  Languages,
  Loader2,
} from 'lucide-react';
import { Symptom } from '../types';
import { SeverityBadge } from './SeverityBadge';
import { getLanguageName } from '../lib/languages';

export interface SymptomDetailModalProps {
  symptom: Symptom | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete?: (symptomId: string) => Promise<void>;
}

export const SymptomDetailModal: React.FC<SymptomDetailModalProps> = ({
  symptom,
  isOpen,
  onClose,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!isOpen || !symptom) return null;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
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

  const getRelativeTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const diffMs = Date.now() - d.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
      return 'Just now';
    } catch {
      return '';
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    try {
      setDeleting(true);
      setDeleteError(null);
      await onDelete(symptom.id);
      onClose();
    } catch (err: any) {
      console.error('Failed to delete symptom:', err);
      setDeleteError(err.message || 'Failed to delete symptom.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="symptom-detail-title"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Title and Close Cross Mark */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div>
            <h2 id="symptom-detail-title" className="text-base font-bold text-neutral-950 dark:text-white">
              Symptom Details
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              {formatDate(symptom.timestamp)} • {getRelativeTime(symptom.timestamp)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            title="Close"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Error Banner if deletion failed */}
          {deleteError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{deleteError}</span>
            </div>
          )}

          {/* Severity & Timestamp Row */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800/80">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Severity Score
              </span>
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                Scale 1 to 10
              </span>
            </div>
            <SeverityBadge severity={symptom.severity} />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Symptom Description
            </span>
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-sm font-medium text-neutral-950 dark:text-white leading-relaxed whitespace-pre-wrap">
              {symptom.symptom_description}
            </div>
          </div>

          {/* Voice Dictation (if recorded) */}
          {symptom.original_transcript && (
            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Original Voice Input
              </span>
              <div className="p-3 rounded-xl bg-sky-50/50 dark:bg-neutral-950 border border-sky-200 dark:border-sky-900/40 text-xs text-neutral-700 dark:text-neutral-300 space-y-1">
                <div className="flex items-center space-x-1.5 font-semibold text-sky-700 dark:text-sky-400">
                  <Languages className="w-3.5 h-3.5" />
                  <span>Transcribed in {getLanguageName(symptom.detected_language)}</span>
                </div>
                <p className="italic text-neutral-600 dark:text-neutral-400">
                  &ldquo;{symptom.original_transcript}&rdquo;
                </p>
              </div>
            </div>
          )}

          {/* Medications Detailed Section */}
          <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Medications Consumed
              </span>
              <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                {symptom.medications && symptom.medications.length > 0
                  ? `${symptom.medications.length} item${symptom.medications.length > 1 ? 's' : ''}`
                  : 'None logged'}
              </span>
            </div>

            {symptom.medications && symptom.medications.length > 0 ? (
              <div className="space-y-2">
                {symptom.medications.map((m, idx) => (
                  <div
                    key={m.id || idx}
                    className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-neutral-950 dark:text-white">
                        {m.name}
                      </span>
                      {m.dosage && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-neutral-200/80 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                          {m.dosage}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-neutral-600 dark:text-neutral-400 pt-1 border-t border-neutral-200/60 dark:border-neutral-800/60">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-neutral-400 dark:text-neutral-500 block">
                          Frequency
                        </span>
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">
                          {m.frequency || 'Not specified'}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-neutral-400 dark:text-neutral-500 block">
                          Duration
                        </span>
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">
                          {m.duration || 'Not specified'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/60 border border-dashed border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 text-center">
                No medications were logged for this episode.
              </div>
            )}
          </div>
        </div>

        {/* Footer with Delete and Close Actions */}
        <div className="px-5 py-3.5 bg-neutral-50 dark:bg-neutral-950/90 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          {!confirmDelete ? (
            <>
              {onDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-600 dark:hover:bg-rose-600 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Symptom</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black transition-colors"
              >
                Close
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                Permanently delete this record?
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors disabled:opacity-50"
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Confirm Delete</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
