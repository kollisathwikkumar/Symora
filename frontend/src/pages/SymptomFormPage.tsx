import React, { useState, useRef } from 'react';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  LayoutDashboard,
  History,
  X,
  Languages,
  Loader2,
  Plus,
} from 'lucide-react';
import { apiService, ApiError } from '../services/api';
import { Patient, DEFAULT_PATIENT_ID, SymptomCreateInput, MedicationInput } from '../types';
import { getLanguageName } from '../lib/languages';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { SeverityBadge } from '../components/SeverityBadge';
import { PatientHeaderControl } from '../components/PatientSelector';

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
  const [originalTranscript, setOriginalTranscript] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [detectedLanguageName, setDetectedLanguageName] = useState<string | null>(null);
  const [translating, setTranslating] = useState<boolean>(false);
  const [severity, setSeverity] = useState<number>(5);
  const [customTimestamp, setCustomTimestamp] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<FormErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [medications, setMedications] = useState<MedicationInput[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const addMedicationRow = (initialData?: Partial<MedicationInput>) => {
    setMedications((prev) => [
      ...prev,
      {
        name: initialData?.name || '',
        dosage: initialData?.dosage || '',
        frequency: initialData?.frequency || '',
        duration: initialData?.duration || '',
      },
    ]);
  };

  const updateMedicationRow = (index: number, field: keyof MedicationInput, value: string) => {
    setMedications((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeMedicationRow = (index: number) => {
    setMedications((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTranslate = async () => {
    const textToTranslate = description.trim();
    if (!textToTranslate) return;

    try {
      setTranslating(true);
      setFormError(null);
      const res = await apiService.translateText(textToTranslate);
      if (res.success) {
        if (res.detected_language === 'eng_Latn') {
          setSuccessMessage('Input text is already in English.');
          setTimeout(() => setSuccessMessage(null), 3000);
        } else {
          setOriginalTranscript(textToTranslate);
          setDetectedLanguage(res.detected_language);
          setDetectedLanguageName(res.detected_language_name);
          setDescription(res.translated_text);
          setSuccessMessage(`Translated from ${res.detected_language_name} to English.`);
          setTimeout(() => setSuccessMessage(null), 3500);
        }
      }
    } catch (err: any) {
      console.error('Translation error:', err);
      setFormError({
        title: 'Translation Failed',
        message: err.message || 'Could not translate Indic text to English.',
        isRetryable: true,
      });
    } finally {
      setTranslating(false);
    }
  };

  const handleRevertTranslation = () => {
    if (originalTranscript) {
      setDescription(originalTranscript);
      setOriginalTranscript(null);
      setDetectedLanguage(null);
      setDetectedLanguageName(null);
    }
  };

  const handleTranscript = (transcript: string, translatedTranscript?: string | null, detectedLang?: string | null) => {
    if (translatedTranscript && translatedTranscript !== transcript) {
      setOriginalTranscript(transcript);
      setDetectedLanguage(detectedLang || null);
      setDetectedLanguageName(detectedLang ? getLanguageName(detectedLang) : 'Indic');
      setDescription((prev) => {
        const textToAppend = translatedTranscript.trim();
        const combined = !prev || !prev.trim() ? textToAppend : `${prev.trim()} ${textToAppend}`;
        return combined.slice(0, 2000);
      });
      setSuccessMessage(`Voice input auto-translated from ${detectedLang ? getLanguageName(detectedLang) : 'Indic'} to English.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } else {
      setDescription((prev) => {
        const textToAppend = transcript.trim();
        const combined = !prev || !prev.trim() ? textToAppend : `${prev.trim()} ${textToAppend}`;
        return combined.slice(0, 2000);
      });
    }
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

    if (trimmed.length > 2000) {
      setFormError({
        title: 'Validation Error',
        message: 'Symptom description exceeds maximum limit of 2000 characters.',
        isRetryable: false,
      });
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

    // Validate medication rows
    const filledMeds: MedicationInput[] = [];
    for (let i = 0; i < medications.length; i++) {
      const med = medications[i];
      const hasName = Boolean(med.name && med.name.trim());
      const hasOther = Boolean(
        (med.dosage && med.dosage.trim()) ||
        (med.frequency && med.frequency.trim()) ||
        (med.duration && med.duration.trim())
      );

      if (!hasName && hasOther) {
        setFormError({
          title: 'Validation Error',
          message: `Medication #${i + 1} has dosage/frequency/duration details but no medication name. Please enter the medicine name or remove the item.`,
          isRetryable: false,
        });
        return;
      }

      if (hasName) {
        filledMeds.push({
          name: med.name.trim(),
          dosage: med.dosage?.trim() || undefined,
          frequency: med.frequency?.trim() || undefined,
          duration: med.duration?.trim() || undefined,
        });
      }
    }

    try {
      setSubmitting(true);
      const payload: SymptomCreateInput = {
        patient_id: selectedPatientId,
        symptom_description: trimmed,
        severity: severity,
        original_transcript: originalTranscript || undefined,
        detected_language: detectedLanguage || undefined,
        medications: filledMeds.length > 0 ? filledMeds : undefined,
      };
      if (customTimestamp) {
        payload.timestamp = new Date(customTimestamp).toISOString();
      }

      const res = await apiService.createSymptom(payload);

      if (res.success) {
        setSuccessMessage('Symptom recorded successfully in the database.');
        setDescription('');
        setOriginalTranscript(null);
        setDetectedLanguage(null);
        setDetectedLanguageName(null);
        setSeverity(5);
        setCustomTimestamp('');
        setMedications([]);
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
    <div className="w-full max-w-4xl mx-auto flex flex-col space-y-3.5 text-neutral-900 dark:text-white transition-colors duration-200">
      {/* Balanced Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3">
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white tracking-tight">Symptom Tracker</h1>
          <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 hidden sm:block" />

          <PatientHeaderControl
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={onSelectPatient}
            onRefreshPatients={onRefreshPatients}
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors shadow-xs"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white border border-neutral-200 dark:border-neutral-800 transition-colors shadow-xs"
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-neutral-900 border border-emerald-200 dark:border-neutral-700 text-emerald-900 dark:text-white flex items-center justify-between text-xs sm:text-sm shrink-0 shadow-xs">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {formError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-neutral-900 border border-rose-200 dark:border-neutral-700 text-rose-900 dark:text-white flex items-center justify-between text-xs sm:text-sm shrink-0 shadow-xs">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{formError.message}</span>
          </div>
          <div className="flex items-center space-x-2">
            {formError.isRetryable && (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={submitting}
                className="px-2.5 py-1 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-black font-bold text-xs hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Balanced, In-Between Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-neutral-900/80 rounded-2xl p-6 sm:p-7 border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col space-y-4 transition-colors duration-200"
      >
        {/* Field 1: Symptom Description + Voice Input + Translation */}
        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="symptom-desc" className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Symptom Description <span className="text-neutral-900 dark:text-white">*</span>
            </label>
            <div className="flex items-center space-x-2.5">
              <button
                type="button"
                onClick={handleTranslate}
                disabled={translating || !description.trim()}
                className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-950 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-sky-600 dark:text-sky-400 border border-neutral-200 dark:border-neutral-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                title="Translate Indic speech/text (Telugu, Hindi, etc.) to English via IndicTrans2"
              >
                {translating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                    <span>Translating...</span>
                  </>
                ) : (
                  <>
                    <Languages className="w-3.5 h-3.5" />
                    <span>Translate to English</span>
                  </>
                )}
              </button>
              <span className="text-xs text-neutral-400 dark:text-neutral-500 font-mono">
                {description.length} / 2000
              </span>
            </div>
          </div>

          <div className="relative">
            <textarea
              id="symptom-desc"
              ref={textareaRef}
              value={description}
              maxLength={2000}
              onChange={(e) => {
                setDescription(e.target.value);
                setFormError(null);
              }}
              placeholder="Describe your symptoms in detail or click the microphone to dictate with SraVaani voice-to-text..."
              className="w-full h-36 sm:h-44 text-sm sm:text-base p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors resize-none leading-relaxed pb-12"
            />

            <div className="absolute right-3.5 bottom-3.5">
              <MicrophoneButton onTranscript={handleTranscript} />
            </div>
          </div>

          {/* Translation Revert Banner */}
          {originalTranscript && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-sky-200 dark:border-sky-900/50 text-xs text-neutral-700 dark:text-neutral-300 shadow-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="font-semibold text-neutral-900 dark:text-white whitespace-nowrap">
                  Translated from {detectedLanguageName || 'Indic'}:
                </span>
                <span className="italic text-neutral-500 dark:text-neutral-400 truncate max-w-sm sm:max-w-md" title={originalTranscript}>
                  &ldquo;{originalTranscript}&rdquo;
                </span>
              </div>
              <button
                type="button"
                onClick={handleRevertTranslation}
                className="ml-3 inline-flex items-center space-x-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Revert to original</span>
              </button>
            </div>
          )}
        </div>

        {/* Field 2: Severity Rating (1 to 10) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Severity Rating (1 to 10) <span className="text-neutral-900 dark:text-white">*</span>
            </label>
            <SeverityBadge severity={severity} />
          </div>

          <div className="grid grid-cols-10 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
              const isSelected = severity === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSeverity(num)}
                  className={`h-11 sm:h-12 rounded-xl text-sm font-bold transition-all ${
                    isSelected
                      ? 'bg-neutral-950 dark:bg-white text-white dark:text-black shadow-md ring-2 ring-neutral-950 dark:ring-white scale-[1.02]'
                      : 'bg-neutral-100 dark:bg-neutral-950 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Field 3: Medication Section (Consumed While Facing Issue) */}
        <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800/80">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Medications (Optional)
            </label>

            <button
              type="button"
              onClick={() => addMedicationRow()}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-700 transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Medication</span>
            </button>
          </div>

          {medications.length > 0 && (
            <div className="space-y-2.5">
              {medications.map((med, idx) => (
                <div
                  key={idx}
                  className="relative p-3.5 sm:p-4 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => removeMedicationRow(idx)}
                    className="absolute top-3 right-3 p-1 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    title="Remove medication"
                    aria-label="Remove medication"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pr-8">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                        Medicine Name <span className="text-neutral-900 dark:text-white">*</span>
                      </label>
                      <input
                        type="text"
                        value={med.name}
                        onChange={(e) => updateMedicationRow(idx, 'name', e.target.value)}
                        placeholder="e.g. Ibuprofen"
                        className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                        Dosage
                      </label>
                      <input
                        type="text"
                        value={med.dosage || ''}
                        onChange={(e) => updateMedicationRow(idx, 'dosage', e.target.value)}
                        placeholder="e.g. 400 mg"
                        className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                        Frequency
                      </label>
                      <input
                        type="text"
                        value={med.frequency || ''}
                        onChange={(e) => updateMedicationRow(idx, 'frequency', e.target.value)}
                        placeholder="e.g. Twice daily"
                        className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={med.duration || ''}
                        onChange={(e) => updateMedicationRow(idx, 'duration', e.target.value)}
                        placeholder="e.g. 3 days"
                        className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Field 4: Optional Timestamp & Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800/80">
          <div className="flex items-center space-x-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
              Timestamp:
            </label>
            <input
              type="datetime-local"
              value={customTimestamp}
              onChange={(e) => setCustomTimestamp(e.target.value)}
              className="text-xs px-3 py-1.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors"
            />
            {customTimestamp && (
              <button
                type="button"
                onClick={() => setCustomTimestamp('')}
                className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white underline font-medium"
              >
                Reset
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setDescription('');
                setSeverity(5);
                setCustomTimestamp('');
                setMedications([]);
                setFormError(null);
              }}
              disabled={submitting}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black shadow-sm transition-all disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving...' : 'Record Symptom'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
