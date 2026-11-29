import {
  Patient,
  Symptom,
  SymptomCreateInput,
  SymptomUpdate,
  SymptomUpdateInput,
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

function getAuthToken(): string {
  try {
    const saved = localStorage.getItem('symora_auth_token');
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // localStorage not accessible
  }
  return '';
}

function parseJwtRole(token: string): string {
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const parsed = JSON.parse(jsonPayload);
      if (parsed.role) return String(parsed.role).toLowerCase();
      if (parsed.user_metadata?.role) return String(parsed.user_metadata.role).toLowerCase();
    }
  } catch {
    // ignore
  }
  return '';
}

export function getUserRole(): string {
  try {
    const storedRole = localStorage.getItem('symora_user_role');
    if (storedRole) return storedRole.toLowerCase();
  } catch {
    // ignore
  }
  const token = getAuthToken();
  if (!token) return 'patient';
  const role = parseJwtRole(token);
  return role || 'patient';
}

export function isClinicianOrAdmin(): boolean {
  const role = getUserRole();
  return role === 'clinician' || role === 'admin';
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
  setAuthToken(token: string, role?: string) {
    try {
      localStorage.setItem('symora_auth_token', token);
      if (role) {
        localStorage.setItem('symora_user_role', role);
      }
    } catch {
      // ignore
    }
  },

  getAuthToken(): string {
    return getAuthToken();
  },

  getUserRole(): string {
    return getUserRole();
  },

  isClinicianOrAdmin(): boolean {
    return isClinicianOrAdmin();
  },

  async requestToken(role: 'patient' | 'clinician' = 'patient', patientId?: string): Promise<string> {
    try {
      const res = await fetch(`${API_BASE}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, patient_id: patientId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.access_token) {
          this.setAuthToken(data.access_token, data.role);
          return data.access_token;
        }
      }
    } catch (err) {
      console.warn('Failed to dynamically request session token:', err);
    }
    return '';
  },

  async ensureAuthToken(): Promise<string> {
    const existing = getAuthToken();
    if (existing) {
      return existing;
    }
    return await this.requestToken('patient');
  },

  async getHealth(): Promise<{ status: string; database: string }> {
    const res = await fetch('/health');
    return handleResponse(res);
  },

  async getPatients(): Promise<Patient[]> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/patients`, {
      headers: getHeaders(),
    });
    return handleResponse<Patient[]>(res);
  },

  async createPatient(name: string, id?: string): Promise<Patient> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/patients`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ name, id }),
    });
    return handleResponse<Patient>(res);
  },

  async getPatient(patientId: string): Promise<Patient> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}`, {
      headers: getHeaders(),
    });
    return handleResponse<Patient>(res);
  },

  async getSymptoms(patientId: string, limit?: number, offset?: number): Promise<Symptom[]> {
    await this.ensureAuthToken();
    let url = `${API_BASE}/symptoms?patient_id=${encodeURIComponent(patientId)}`;
    if (limit !== undefined) url += `&limit=${encodeURIComponent(limit)}`;
    if (offset !== undefined) url += `&offset=${encodeURIComponent(offset)}`;
    const res = await fetch(url, {
      headers: getHeaders(),
    });
    return handleResponse<Symptom[]>(res);
  },

  async getRecentSymptoms(patientId: string, limit = 5): Promise<Symptom[]> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}/recent?limit=${encodeURIComponent(limit)}`, {
      headers: getHeaders(),
    });
    return handleResponse<Symptom[]>(res);
  },

  async getAnalytics(patientId: string, days = 30): Promise<PatientAnalytics> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`, {
      headers: getHeaders(),
    });
    return handleResponse<PatientAnalytics>(res);
  },

  async getTrends(patientId?: string, days = 30): Promise<PatientAnalytics> {
    await this.ensureAuthToken();
    const url = patientId
      ? `${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`
      : `${API_BASE}/analytics?days=${encodeURIComponent(days)}`;
    const res = await fetch(url, {
      headers: getHeaders(),
    });
    return handleResponse<PatientAnalytics>(res);
  },

  async createSymptom(input: SymptomCreateInput): Promise<{ success: boolean; message: string; data: Symptom }> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/symptoms`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(input),
    });
    return handleResponse<{ success: boolean; message: string; data: Symptom }>(res);
  },

  async deleteSymptom(symptomId: string): Promise<{ success: boolean; message: string; id: string }> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/symptoms/${encodeURIComponent(symptomId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse<{ success: boolean; message: string; id: string }>(res);
  },

  async addSymptomUpdate(
    symptomId: string,
    input: SymptomUpdateInput
  ): Promise<{ success: boolean; message: string; data: SymptomUpdate }> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/symptoms/${encodeURIComponent(symptomId)}/updates`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(input),
    });
    return handleResponse<{ success: boolean; message: string; data: SymptomUpdate }>(res);
  },

  async getSymptomUpdates(symptomId: string): Promise<SymptomUpdate[]> {
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/symptoms/${encodeURIComponent(symptomId)}/updates`, {
      headers: getHeaders(),
    });
    return handleResponse<SymptomUpdate[]>(res);
  },

  async transcribeVoice(audioBlob: Blob): Promise<VoiceTranscriptionResult> {
    await this.ensureAuthToken();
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
    await this.ensureAuthToken();
    const res = await fetch(`${API_BASE}/voice/translate`, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text, src_lang: srcLang }),
    });
    return handleResponse<TranslationResult>(res);
  },
};
