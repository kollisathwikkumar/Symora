import React, { useState, useRef } from 'react';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  User,
  Clock
} from 'lucide-react';
import { apiService, ApiError } from '../services/api';
import { DEMO_PATIENT_ID } from '../types';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { SeverityBadge } from '../components/SeverityBadge';

interface SymptomFormPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
}

export const SymptomFormPage: React.FC<SymptomFormPageProps> = ({ onNavigate }) => {
  const [description, setDescription] = useState<string>('');
  const [severity, setSeverity] = useState<number>(5);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleTranscript = (transcript: string) => {
    // Specification Requirement:
    // If user already has text in the field, insert transcript at cursor or append with appropriate spacing.
    // Never silently replace existing text!
    setDescription((prev) => {
      if (!prev || !prev.trim()) {
        return transcript;
      }
      return `${prev.trim()} ${transcript.trim()}`;
    });
    setClientError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);
    setSuccessMessage(null);

    // Frontend validation
    const trimmed = description.trim();
    if (!trimmed) {
      setClientError('Symptom description is required. Please type or use the voice input.');
      textareaRef.current?.focus();
      return;
    }

    if (!Number.isInteger(severity) || severity < 1 || severity > 10) {
      setClientError('Severity must be an integer between 1 and 10.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiService.createSymptom({
        patient_id: DEMO_PATIENT_ID,
        symptom_description: trimmed,
        severity: severity,
      });

      if (res.success) {
        setSuccessMessage('Symptom recorded successfully in database!');
        setDescription('');
        setSeverity(5);
      }
    } catch (err: any) {
      console.error('Error submitting symptom:', err);
      if (err instanceof ApiError) {
        setClientError(err.message);
      } else {
        setClientError(err.message || 'An unexpected error occurred while saving symptom.');
      }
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
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Document Symptom
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Record your symptoms using keyboard input or the local SraVaani speech recognition engine.
        </p>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-fade-in">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-bold">{successMessage}</p>
              <p className="text-xs text-emerald-700">Timestamp assigned by server in UTC.</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onNavigate('history')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              View in History
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-medium hover:bg-emerald-50 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Error Notification */}
      {clientError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start space-x-3 shadow-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold">Validation Error</p>
            <p className="text-xs text-rose-700 mt-0.5">{clientError}</p>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        {/* Field A: Patient Identifier */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Patient Association
          </label>
          <div className="flex items-center space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm">
            <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <span className="font-semibold text-slate-900">Alex Johnson</span>
              <span className="ml-2 text-xs text-slate-500 font-mono">({DEMO_PATIENT_ID})</span>
            </div>
            <span className="px-2.5 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-800 rounded-full">
              Active Demo Patient
            </span>
          </div>
        </div>

        {/* Field B: Symptom Description (with Voice Mic) */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <label htmlFor="description" className="block text-sm font-bold text-slate-900">
              Symptom Description <span className="text-rose-500">*</span>
            </label>
            {/* Microphone Button */}
            <MicrophoneButton onTranscript={handleTranscript} disabled={submitting} />
          </div>

          <div className="relative">
            <textarea
              id="description"
              ref={textareaRef}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Throbbing tension headache localized around temples, sensitive to bright screen light..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-sm text-slate-900 placeholder-slate-400 resize-y transition-all"
              disabled={submitting}
            />
          </div>
          <p className="text-xs text-slate-500">
            Type directly or click the microphone button. Spoken words will be converted to text locally by SraVaani and inserted into this field for your review.
          </p>
        </div>

        {/* Field C: Severity Selector (1 to 10) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-slate-900">
              Severity Intensity (1–10) <span className="text-rose-500">*</span>
            </label>
            <SeverityBadge severity={severity} size="lg" />
          </div>

          {/* 10-point selector buttons */}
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

        {/* Field D: Timestamp Notification */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center space-x-2">
          <Clock className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            <strong>Timestamp:</strong> Recorded automatically by the backend in UTC upon saving. Chronological integrity is maintained without manual timestamp overrides.
          </span>
        </div>

        {/* Form Action Buttons */}
        <div className="pt-4 flex items-center justify-end space-x-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setDescription('');
              setSeverity(5);
              setClientError(null);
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
            <span>{submitting ? 'Saving to Database...' : 'Save Symptom'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
