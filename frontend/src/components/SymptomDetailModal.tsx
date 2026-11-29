import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  AlertTriangle,
  Languages,
  Loader2,
  Activity,
  TrendingDown,
  TrendingUp,
  CheckCircle,
  Plus,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { Symptom, SymptomUpdate, SymptomUpdateInput } from '../types';
import { apiService } from '../services/api';
import { SeverityBadge } from './SeverityBadge';
import { getLanguageName } from '../lib/languages';

export interface SymptomDetailModalProps {
  symptom: Symptom | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete?: (symptomId: string) => Promise<void>;
  onUpdateAdded?: (updatedSymptom: Symptom) => void;
}

export const SymptomDetailModal: React.FC<SymptomDetailModalProps> = ({
  symptom,
  isOpen,
  onClose,
  onDelete,
  onUpdateAdded,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Updates list for this symptom
  const [updates, setUpdates] = useState<SymptomUpdate[]>([]);
  const [isAddingUpdate, setIsAddingUpdate] = useState<boolean>(false);
  const [newHealthState, setNewHealthState] = useState<'improving' | 'worsening' | 'resolved' | 'stable'>('improving');
  const [newSeverity, setNewSeverity] = useState<number>(4);
  const [newNotes, setNewNotes] = useState<string>('');
  const [newMedName, setNewMedName] = useState<string>('');
  const [newMedDosage, setNewMedDosage] = useState<string>('');
  const [savingUpdate, setSavingUpdate] = useState<boolean>(false);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  useEffect(() => {
    if (symptom) {
      setUpdates(symptom.updates || []);
      const latestSeverity = symptom.updates && symptom.updates.length > 0
        ? symptom.updates[symptom.updates.length - 1].severity
        : symptom.severity;
      setNewSeverity(Math.max(1, latestSeverity));
      setIsAddingUpdate(false);
      setUpdateSuccess(null);
      setUpdateError(null);
      setConfirmDelete(false);
    }
  }, [symptom]);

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

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingUpdate(true);
      setUpdateError(null);
      setUpdateSuccess(null);

      const payload: SymptomUpdateInput = {
        health_state: newHealthState,
        severity: newSeverity,
        notes: newNotes.trim() || undefined,
        medication_name: newMedName.trim() || undefined,
        medication_dosage: newMedDosage.trim() || undefined,
      };

      const res = await apiService.addSymptomUpdate(symptom.id, payload);
      if (res.success && res.data) {
        const nextUpdates = [...updates, res.data];
        setUpdates(nextUpdates);
        setUpdateSuccess(`Health update saved (${newHealthState.toUpperCase()}, Sev: ${newSeverity}/10).`);
        setIsAddingUpdate(false);
        setNewNotes('');
        setNewMedName('');
        setNewMedDosage('');

        if (onUpdateAdded) {
          onUpdateAdded({
            ...symptom,
            updates: nextUpdates,
          });
        }
        setTimeout(() => setUpdateSuccess(null), 3500);
      }
    } catch (err: any) {
      console.error('Failed to save symptom update:', err);
      setUpdateError(err.message || 'Failed to record health update.');
    } finally {
      setSavingUpdate(false);
    }
  };

  const renderHealthStateBadge = (state: string) => {
    const s = state.toLowerCase();
    if (s === 'improving') {
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
          <TrendingDown className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <span>Improving</span>
        </span>
      );
    }
    if (s === 'worsening') {
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
          <TrendingUp className="w-3 h-3 text-rose-600 dark:text-rose-400" />
          <span>Worsening</span>
        </span>
      );
    }
    if (s === 'resolved' || s === 'cured') {
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
          <CheckCircle className="w-3 h-3 text-sky-600 dark:text-sky-400" />
          <span>Resolved / Cured</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
        <Activity className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        <span className="capitalize">{state}</span>
      </span>
    );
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
              Symptom Details & Progress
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
          {/* Notifications inside modal */}
          {deleteError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{deleteError}</span>
            </div>
          )}

          {updateSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{updateSuccess}</span>
            </div>
          )}

          {updateError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{updateError}</span>
            </div>
          )}

          {/* Severity & Initial Status Row */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800/80">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Initial Severity Score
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
                Initial Medications Consumed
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
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950/60 border border-dashed border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 text-center">
                No medications were logged with initial episode.
              </div>
            )}
          </div>

          {/* ========================================================
              HEALTH PROGRESSION & UPDATES TIMELINE
              ======================================================== */}
          <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800/80">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                  Health Updates & Progression
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {updates.length} follow-up update{updates.length === 1 ? '' : 's'} recorded
                </span>
              </div>

              {!isAddingUpdate && (
                <button
                  type="button"
                  onClick={() => setIsAddingUpdate(true)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-950 dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Update</span>
                </button>
              )}
            </div>

            {/* Inline Add Update Form */}
            {isAddingUpdate && (
              <form
                onSubmit={handleSaveUpdate}
                className="p-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                  <span className="text-xs font-bold text-neutral-950 dark:text-white flex items-center space-x-1.5">
                    <Activity className="w-3.5 h-3.5 text-sky-500" />
                    <span>New Follow-up Update</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingUpdate(false)}
                    className="text-neutral-400 hover:text-neutral-950 dark:hover:text-white text-xs"
                  >
                    Cancel
                  </button>
                </div>

                {/* Health State Selector */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                    Health State
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      { key: 'improving', label: 'Improving', color: 'emerald' },
                      { key: 'worsening', label: 'Worsening', color: 'rose' },
                      { key: 'resolved', label: 'Cured / Gone', color: 'sky' },
                      { key: 'stable', label: 'Stable', color: 'amber' },
                    ].map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => {
                          setNewHealthState(st.key as any);
                          if (st.key === 'resolved') setNewSeverity(1);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                          newHealthState === st.key
                            ? 'bg-neutral-950 dark:bg-white text-white dark:text-black shadow-xs ring-1 ring-neutral-950 dark:ring-white'
                            : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Severity Score */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Severity (1-10)
                    </label>
                    <SeverityBadge severity={newSeverity} />
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setNewSeverity(num)}
                        className={`h-7 rounded text-xs font-bold transition-all ${
                          newSeverity === num
                            ? 'bg-neutral-950 dark:bg-white text-white dark:text-black'
                            : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                    Progress Notes / How You Feel Now
                  </label>
                  <textarea
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="e.g. Headache lessened after taking pill and lying down..."
                    className="w-full h-16 p-2 rounded-lg text-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white resize-none"
                  />
                </div>

                {/* Optional Medication */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                      Medication Taken
                    </label>
                    <input
                      type="text"
                      value={newMedName}
                      onChange={(e) => setNewMedName(e.target.value)}
                      placeholder="e.g. Paracetamol"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                      Dosage
                    </label>
                    <input
                      type="text"
                      value={newMedDosage}
                      onChange={(e) => setNewMedDosage(e.target.value)}
                      placeholder="e.g. 500 mg"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingUpdate}
                    className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-neutral-950 dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingUpdate ? 'Saving...' : 'Save Update'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Updates Timeline List */}
            {updates.length > 0 ? (
              <div className="space-y-2.5 relative pl-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200 dark:before:bg-neutral-800">
                {updates.map((upd, idx) => (
                  <div
                    key={upd.id || idx}
                    className="relative p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 space-y-1.5"
                  >
                    <div className="absolute -left-[19px] top-3.5 w-2 h-2 rounded-full bg-neutral-400 dark:bg-neutral-600 ring-2 ring-white dark:ring-neutral-900" />

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {renderHealthStateBadge(upd.health_state)}
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                          {getRelativeTime(upd.timestamp)}
                        </span>
                      </div>
                      <SeverityBadge severity={upd.severity} />
                    </div>

                    {upd.notes && (
                      <p className="text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed">
                        {upd.notes}
                      </p>
                    )}

                    {upd.medication_name && (
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 pt-1 border-t border-neutral-200/60 dark:border-neutral-800/60 flex items-center justify-between">
                        <span>Medication taken:</span>
                        <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                          {upd.medication_name} {upd.medication_dosage ? `(${upd.medication_dosage})` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/60 border border-dashed border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 text-center">
                No health updates logged yet. Health status has not been updated since onset.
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
