import React, { useState, useRef } from 'react';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  LayoutDashboard,
  History,
  UserPlus,
  X
} from 'lucide-react';
import { apiService, ApiError } from '../services/api';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { SeverityBadge } from '../components/SeverityBadge';
import { PatientSelector } from '../components/PatientSelector';

interface FormErrorState {
  title: string;
  message: string;
  isRetryable: boolean;
}

interface SymptomFormPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const SymptomFormPage: React.FC<SymptomFormPageProps> = ({
  onNavigate,
  selectedPatientId = DEFAULT_PATIENT_ID,
  onSelectPatient = () => {},
  patients = [],
  onRefreshPatients,
}) => {
  const [description, setDescription] = useState<string>('');
  const [severity, setSeverity] = useState<number>(5);
  const [customTimestamp, setCustomTimestamp] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<FormErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPatientModal, setShowPatientModal] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleTranscript = (transcript: string) => {
    setDescription((prev) => {
      if (!prev || !prev.trim()) {
        return transcript;
      }
      return `${prev.trim()} ${transcript.trim()}`;
    });
    setFormError(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    setFormError(null);
    setSuccessMessage(null);

    const trimmed = description.trim();
    if (!trimmed) {
      setFormError({
        title: 'Validation Error',
        message: 'Symptom description is required. Please type or use voice dictation.',
        isRetryable: false,
      });
      textareaRef.current?.focus();
      return;
    }

    if (!Number.isInteger(severity) || severity < 1 || severity > 10) {
      setFormError({
        title: 'Validation Error',
        message: 'Severity must be an integer between 1 and 10.',
        isRetryable: false,
      });
      return;
    }

    try {
      setSubmitting(true);
      const payload: { patient_id: string; symptom_description: string; severity: number; timestamp?: string } = {
        patient_id: selectedPatientId,
        symptom_description: trimmed,
        severity: severity,
      };
      if (customTimestamp) {
        payload.timestamp = new Date(customTimestamp).toISOString();
      }

      const res = await apiService.createSymptom(payload);

      if (res.success) {
        setSuccessMessage('Symptom recorded successfully in the database.');
        setDescription('');
        setSeverity(5);
        setCustomTimestamp('');
        if (onRefreshPatients) onRefreshPatients();
      }
    } catch (err: any) {
      console.error('Error submitting symptom:', err);
      let title = 'Submission Error';
      let message = 'An unexpected error occurred while saving symptom.';
      let isRetryable = true;

      if (err instanceof ApiError) {
        if (err.status === 422) {
          title = 'Validation Error';
          isRetryable = false;
        } else if (err.status === 404) {
          title = 'Patient Not Found';
          isRetryable = false;
        } else if (err.status === 409) {
          title = 'Timestamp Conflict';
          isRetryable = false;
        } else if (err.status >= 500) {
          title = 'Internal Server Error';
          isRetryable = true;
        } else {
          title = `Request Error (HTTP ${err.status})`;
          isRetryable = true;
        }
        message = err.message;
      } else if (err?.name === 'TypeError' || err?.message?.toLowerCase().includes('fetch') || !navigator.onLine) {
        title = 'Network Disconnect';
        message = 'Failed to connect to the backend server. Please verify your connection and retry.';
        isRetryable = true;
      } else if (err?.message) {
        message = err.message;
      }

      setFormError({ title, message, isRetryable });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex flex-col justify-between space-y-4 text-white">
      {/* Prominent Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Symptom Tracker</h1>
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
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-700 text-white flex items-center justify-between text-xs sm:text-sm shrink-0">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {formError && (
        <div className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-700 text-white flex items-center justify-between text-xs sm:text-sm shrink-0">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{formError.message}</span>
          </div>
          <div className="flex items-center space-x-2">
            {formError.isRetryable && (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={submitting}
                className="px-2.5 py-1 rounded-lg bg-white text-black font-bold text-xs hover:bg-neutral-200"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Spacious, Generous Form Card */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 min-h-0 bg-neutral-900/80 rounded-2xl p-6 sm:p-8 border border-neutral-800 shadow-md flex flex-col justify-between space-y-6"
      >
        {/* Field 1: Symptom Description + Voice Input */}
        <div className="flex-1 min-h-0 flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="symptom-desc" className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Symptom Description <span className="text-white">*</span>
            </label>
            <span className="text-xs text-neutral-500 font-mono">
              {description.length} chars
            </span>
          </div>

          <div className="relative flex-1 min-h-[240px] flex flex-col">
            <textarea
              id="symptom-desc"
              ref={textareaRef}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFormError(null);
              }}
              placeholder="Describe your symptoms in detail or click the microphone to dictate with SraVaani voice-to-text..."
              className="w-full flex-1 min-h-[240px] text-base p-4 sm:p-5 rounded-xl border border-neutral-800 bg-neutral-950 text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white transition-colors resize-none leading-relaxed pb-16"
            />

            <div className="absolute right-4 bottom-4">
              <MicrophoneButton onTranscript={handleTranscript} />
            </div>
          </div>
        </div>

        {/* Field 2: Severity Rating (1 to 10) */}
        <div className="space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Severity Rating (1 to 10) <span className="text-white">*</span>
            </label>
            <SeverityBadge severity={severity} />
          </div>

          <div className="grid grid-cols-10 gap-2 sm:gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
              const isSelected = severity === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSeverity(num)}
                  className={`h-14 sm:h-16 rounded-xl text-base sm:text-lg font-extrabold transition-all ${
                    isSelected
                      ? 'bg-white text-black shadow-md ring-2 ring-white scale-[1.02]'
                      : 'bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Field 3: Optional Timestamp & Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-neutral-800/80 shrink-0">
          <div className="flex items-center space-x-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 whitespace-nowrap">
              Timestamp:
            </label>
            <input
              type="datetime-local"
              value={customTimestamp}
              onChange={(e) => setCustomTimestamp(e.target.value)}
              className="text-xs sm:text-sm px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-white transition-colors"
            />
            {customTimestamp && (
              <button
                type="button"
                onClick={() => setCustomTimestamp('')}
                className="text-xs text-neutral-400 hover:text-white underline font-medium"
              >
                Reset to Now
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2.5 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setDescription('');
                setSeverity(5);
                setCustomTimestamp('');
                setFormError(null);
              }}
              disabled={submitting}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white hover:bg-neutral-200 text-black shadow-md transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Record Symptom'}</span>
            </button>
          </div>
        </div>
      </form>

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
