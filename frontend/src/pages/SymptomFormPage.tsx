import React, { useState, useRef } from 'react';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Clock,
  Sparkles,
  Layers,
  RefreshCw
} from 'lucide-react';
import { apiService, ApiError } from '../services/api';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { SeverityBadge } from '../components/SeverityBadge';
import { PatientSelector } from '../components/PatientSelector';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';
import { SymptomTrendChart } from '../components/SymptomTrendChart';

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
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState<number>(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleTranscript = (transcript: string) => {
    // If user already has text in the field, append with spacing. Never silently replace!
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

    // Frontend validation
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
        setSuccessMessage('Symptom recorded successfully! Live history table updated below.');
        setDescription('');
        setSeverity(5);
        setCustomTimestamp('');
        // Instantly refresh the embedded history table on this unified page
        setHistoryRefreshTrigger((prev) => prev + 1);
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

  const getSeverityHelper = (sev: number) => {
    if (sev <= 3) return 'Mild: Noticeable discomfort, does not interfere with daily activities.';
    if (sev <= 6) return 'Moderate: Uncomfortable symptom, somewhat interferes with regular focus or tasks.';
    if (sev <= 8) return 'Severe: Significant pain/discomfort, substantially impairs activities.';
    return 'Very Severe: Debilitating discomfort, urgent attention or rest required.';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Page Title & Unified Interface Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Symptom Tracker & Live Log
            </h1>
            <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
              <Layers className="w-3.5 h-3.5" />
              <span>Unified Single-Page View</span>
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Log symptoms with voice or text and review your full chronological history on a single combined interface.
          </p>
        </div>
      </div>

      {/* Patient Selection Card */}
      <PatientSelector
        patients={patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={onSelectPatient}
        onRefreshPatients={onRefreshPatients}
      />

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-bold">{successMessage}</p>
              <p className="text-xs text-emerald-700">Chronological integrity maintained in database.</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('dashboard')}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-medium hover:bg-emerald-50 transition-colors"
          >
            Go to Dashboard Analytics
          </button>
        </div>
      )}

      {/* Error Notification with Dynamic Title & Direct Retry Button */}
      {formError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">{formError.title}</p>
              <p className="text-xs text-rose-700 mt-0.5">{formError.message}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 self-start sm:self-auto shrink-0">
            {formError.isRetryable && (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={submitting}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
                <span>{submitting ? 'Retrying...' : 'Retry Submission'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Form Card (Top Section of Unified View) */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Record New Observation</h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            For: <span className="font-semibold text-slate-700">{patients.find(p => p.id === selectedPatientId)?.name || selectedPatientId.slice(0, 8) + '...'}</span>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Field: Symptom Description + Voice Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="symptom-desc" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Symptom Description <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">
                {description.length} characters
              </span>
            </div>

            <div className="relative">
              <textarea
                id="symptom-desc"
                ref={textareaRef}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setFormError(null);
                }}
                rows={4}
                placeholder="Describe your symptoms in detail (e.g. 'Dull throbbing tension headache in temporal area for the past 2 hours')..."
                className="w-full text-sm sm:text-base px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors resize-y"
              />

              <div className="absolute right-3 bottom-3">
                <MicrophoneButton onTranscript={handleTranscript} />
              </div>
            </div>

            <p className="text-xs text-slate-400">
              💡 Tip: Click the microphone to dictate using local SraVaani voice-to-text without sending audio to external servers.
            </p>
          </div>

          {/* Field: Severity Rating 1–10 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Severity Rating (1 to 10) <span className="text-rose-500">*</span>
              </label>
              <SeverityBadge severity={severity} />
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const isSelected = severity === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSeverity(num)}
                    className={`h-11 rounded-xl text-sm font-bold transition-all ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-md scale-105 ring-2 ring-slate-900 ring-offset-2'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 italic">
              {getSeverityHelper(severity)}
            </p>
          </div>

          {/* Field: Observation Timestamp (Optional Custom/Back-dated) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Observation Timestamp (Optional)
            </label>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-xs text-slate-600">
                  <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    {customTimestamp
                      ? 'Using custom / back-dated observation timestamp.'
                      : 'Leave blank to automatically record current UTC time upon saving.'}
                  </span>
                </div>
                {customTimestamp && (
                  <button
                    type="button"
                    onClick={() => setCustomTimestamp('')}
                    className="text-xs text-brand-600 hover:text-brand-800 font-semibold self-start sm:self-auto"
                  >
                    Clear (Use Current Time)
                  </button>
                )}
              </div>
              <input
                type="datetime-local"
                value={customTimestamp}
                onChange={(e) => setCustomTimestamp(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
              />
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="pt-4 flex items-center justify-end space-x-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setDescription('');
                setSeverity(5);
                setCustomTimestamp('');
                setFormError(null);
              }}
              disabled={submitting}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/25 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? 'Recording...' : 'Record Symptom'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Live Longitudinal Symptom Severity Trend Line Chart */}
      <SymptomTrendChart
        patientId={selectedPatientId}
        patientName={patients.find((p) => p.id === selectedPatientId)?.name}
        refreshTrigger={historyRefreshTrigger}
        onNavigateToForm={() => textareaRef.current?.focus()}
      />

      {/* Live Symptom History Table (Directly Beneath on the Same Unified Page) */}
      <div className="pt-2">
        <SymptomHistoryTable
          patientId={selectedPatientId}
          refreshTrigger={historyRefreshTrigger}
          showTitle={true}
        />
      </div>
    </div>
  );
};
