export interface Patient {
  id: string;
  name: string;
  created_at: string;
  access_key?: string;
}

export interface Medication {
  id: string;
  symptom_id: string;
  name: string;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
  created_at: string;
}

export interface MedicationInput {
  name: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
}

export type HealthState = 'improving' | 'worsening' | 'resolved' | 'stable' | 'cured' | 'unchanged' | string;

export interface SymptomUpdate {
  id: string;
  symptom_id: string;
  health_state: string;
  severity: number;
  notes?: string | null;
  medication_name?: string | null;
  medication_dosage?: string | null;
  timestamp: string;
  created_at: string;
}

export interface SymptomUpdateInput {
  health_state: string;
  severity: number;
  notes?: string;
  medication_name?: string;
  medication_dosage?: string;
  timestamp?: string;
}

export interface Symptom {
  id: string;
  patient_id: string;
  symptom_description: string;
  original_transcript?: string | null;
  detected_language?: string | null;
  severity: number;
  timestamp: string;
  created_at: string;
  medications?: Medication[];
  updates?: SymptomUpdate[];
}

export interface SymptomCreateInput {
  patient_id: string;
  symptom_description: string;
  severity: number;
  timestamp?: string;
  original_transcript?: string;
  detected_language?: string;
  medications?: MedicationInput[];
}

export interface DailyAverage {
  date: string;
  average_severity: number;
  entry_count: number;
}

export interface SeverityBreakdown {
  mild_count: number;
  moderate_count: number;
  severe_count: number;
  mild_pct: number;
  moderate_pct: number;
  severe_pct: number;
}

export interface PatientAnalytics {
  patient_id: string;
  total_entries: number;
  average_severity: number | null;
  highest_severity: number | null;
  lowest_severity: number | null;
  recorded_days_count: number;
  most_recent_date: string | null;
  daily_averages: DailyAverage[];
  severity_breakdown?: SeverityBreakdown | null;
}

export interface TranslationResult {
  success: boolean;
  translated_text: string;
  detected_language: string;
  detected_language_name: string;
  original_text: string;
  message?: string | null;
}

export interface VoiceTranscriptionResult {
  success: boolean;
  transcript: string;
  translated_transcript?: string | null;
  detected_language?: string | null;
  language?: string | null;
  message?: string | null;
}

export type MicrophoneState =
  | 'idle'
  | 'permission_required'
  | 'recording'
  | 'processing'
  | 'ready'
  | 'error';

export const DEFAULT_PATIENT_ID = "00000000-0000-0000-0000-000000000001";

export interface Reminder {
  id: string;
  patient_id: string;
  medicine_name: string;
  dosage?: string | null;
  reminder_time: string;
  frequency: string;
  instructions?: string | null;
  is_active: boolean;
  created_at: string;
  qr_data?: string | null;
}

export interface ReminderCreateInput {
  patient_id: string;
  medicine_name: string;
  dosage?: string;
  reminder_time: string;
  frequency?: string;
  instructions?: string;
  is_active?: boolean;
}

