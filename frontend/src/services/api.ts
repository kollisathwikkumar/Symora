import {
  Patient,
  Symptom,
  SymptomCreateInput,
  PatientAnalytics,
  VoiceTranscriptionResult,
  TranslationResult,
} from '../types';

const API_BASE = '/api';
const DEFAULT_DEV_TOKEN = 'symora-dev-clinician-secret-token-2026';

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

function getAuthToken(): string {
  try {
    const saved = localStorage.getItem('symora_auth_token');
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // localStorage not accessible
  }
  return DEFAULT_DEV_TOKEN;
}

function getHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return {
    ...customHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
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
  setAuthToken(token: string) {
    try {
      localStorage.setItem('symora_auth_token', token);
    } catch {
      // ignore
    }
  },

  getAuthToken(): string {
    return getAuthToken();
  },

  async getHealth(): Promise<{ status: string; database: string }> {
    const res = await fetch('/health');
    return handleResponse(res);
  },

  async getPatients(): Promise<Patient[]> {
    const res = await fetch(`${API_BASE}/patients`, {
      headers: getHeaders(),
    });
    return handleResponse<Patient[]>(res);
  },

  async createPatient(name: string, id?: string): Promise<Patient> {
    const res = await fetch(`${API_BASE}/patients`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ name, id }),
    });
    return handleResponse<Patient>(res);
  },

  async getPatient(patientId: string): Promise<Patient> {
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}`, {
      headers: getHeaders(),
    });
    return handleResponse<Patient>(res);
  },

  async getSymptoms(patientId: string, limit?: number, offset?: number): Promise<Symptom[]> {
    let url = `${API_BASE}/symptoms?patient_id=${encodeURIComponent(patientId)}`;
    if (limit !== undefined) url += `&limit=${encodeURIComponent(limit)}`;
    if (offset !== undefined) url += `&offset=${encodeURIComponent(offset)}`;
    const res = await fetch(url, {
      headers: getHeaders(),
    });
    return handleResponse<Symptom[]>(res);
  },

  async getRecentSymptoms(patientId: string, limit = 5): Promise<Symptom[]> {
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}/recent?limit=${encodeURIComponent(limit)}`, {
      headers: getHeaders(),
    });
    return handleResponse<Symptom[]>(res);
  },

  async getAnalytics(patientId: string, days = 30): Promise<PatientAnalytics> {
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`, {
      headers: getHeaders(),
    });
    return handleResponse<PatientAnalytics>(res);
  },

  async getTrends(patientId?: string, days = 30): Promise<PatientAnalytics> {
    const url = patientId
      ? `${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`
      : `${API_BASE}/analytics?days=${encodeURIComponent(days)}`;
    const res = await fetch(url, {
      headers: getHeaders(),
    });
    return handleResponse<PatientAnalytics>(res);
  },

  async createSymptom(input: SymptomCreateInput): Promise<{ success: boolean; message: string; data: Symptom }> {
    const res = await fetch(`${API_BASE}/symptoms`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(input),
    });
    return handleResponse<{ success: boolean; message: string; data: Symptom }>(res);
  },

  async transcribeVoice(audioBlob: Blob): Promise<VoiceTranscriptionResult> {
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.wav');

    const res = await fetch(`${API_BASE}/voice/transcribe`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData,
    });
    return handleResponse<VoiceTranscriptionResult>(res);
  },

  async translateText(text: string, srcLang?: string): Promise<TranslationResult> {
    const res = await fetch(`${API_BASE}/voice/translate`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text, src_lang: srcLang }),
    });
    return handleResponse<TranslationResult>(res);
  },
};
