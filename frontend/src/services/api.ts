import {
  Patient,
  Symptom,
  SymptomCreateInput,
  PatientAnalytics,
  VoiceTranscriptionResult,
  TranslationResult,
} from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorMsg = `HTTP Error ${res.status}`;
    let errData: any = null;
    try {
      errData = await res.json();
      if (errData && errData.message) {
        errorMsg = errData.message;
      } else if (errData && errData.detail) {
        errorMsg = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
      }
    } catch {
      // Ignore json parse error
    }
    throw new ApiError(errorMsg, res.status, errData);
  }
  return res.json();
}

export const apiService = {
  async getHealth(): Promise<{ status: string; database: string }> {
    const res = await fetch('/health');
    return handleResponse(res);
  },

  async getPatients(): Promise<Patient[]> {
    const res = await fetch(`${API_BASE}/patients`);
    return handleResponse<Patient[]>(res);
  },

  async createPatient(name: string, id?: string): Promise<Patient> {
    const res = await fetch(`${API_BASE}/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, id }),
    });
    return handleResponse<Patient>(res);
  },

  async getPatient(patientId: string): Promise<Patient> {
    const res = await fetch(`${API_BASE}/patients/${patientId}`);
    return handleResponse<Patient>(res);
  },

  async getSymptoms(patientId: string, limit?: number, offset?: number): Promise<Symptom[]> {
    let url = `${API_BASE}/symptoms?patient_id=${patientId}`;
    if (limit !== undefined) url += `&limit=${limit}`;
    if (offset !== undefined) url += `&offset=${offset}`;
    const res = await fetch(url);
    return handleResponse<Symptom[]>(res);
  },

  async getRecentSymptoms(patientId: string, limit = 5): Promise<Symptom[]> {
    const res = await fetch(`${API_BASE}/patients/${patientId}/recent?limit=${limit}`);
    return handleResponse<Symptom[]>(res);
  },

  async getAnalytics(patientId: string, days = 30): Promise<PatientAnalytics> {
    const res = await fetch(`${API_BASE}/patients/${patientId}/analytics?days=${days}`);
    return handleResponse<PatientAnalytics>(res);
  },

  async getTrends(patientId?: string, days = 30): Promise<PatientAnalytics> {
    const url = patientId
      ? `${API_BASE}/patients/${patientId}/analytics?days=${days}`
      : `${API_BASE}/analytics?days=${days}`;
    const res = await fetch(url);
    return handleResponse<PatientAnalytics>(res);
  },

  async createSymptom(input: SymptomCreateInput): Promise<{ success: boolean; message: string; data: Symptom }> {
    const res = await fetch(`${API_BASE}/symptoms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });
    return handleResponse<{ success: boolean; message: string; data: Symptom }>(res);
  },

  async transcribeVoice(audioBlob: Blob): Promise<VoiceTranscriptionResult> {
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.wav');

    const res = await fetch(`${API_BASE}/voice/transcribe`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<VoiceTranscriptionResult>(res);
  },

  async translateText(text: string, srcLang?: string): Promise<TranslationResult> {
    const res = await fetch(`${API_BASE}/voice/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, src_lang: srcLang }),
    });
    return handleResponse<TranslationResult>(res);
  },
};
