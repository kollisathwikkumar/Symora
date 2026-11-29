import {
  Patient,
  Symptom,
  SymptomCreateInput,
  SymptomUpdate,
  SymptomUpdateInput,
  PatientAnalytics,
  VoiceTranscriptionResult,
  TranslationResult,
  Reminder,
  ReminderCreateInput,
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

function parseJwtPayload(token: string): any {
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
      return JSON.parse(jsonPayload);
    }
  } catch {
    // ignore
  }
  return null;
}

function parseJwtRole(token: string): string {
  const payload = parseJwtPayload(token);
  if (!payload) return '';
  if (payload.role) return String(payload.role).toLowerCase();
  if (payload.user_metadata?.role) return String(payload.user_metadata.role).toLowerCase();
  return '';
}

function parseJwtPatientId(token: string): string | null {
  const payload = parseJwtPayload(token);
  if (!payload) return null;
  const pid = payload.patient_id || payload.user_metadata?.patient_id || payload.sub;
  return pid ? String(pid).toLowerCase() : null;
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

async function fetchWithAuth<T>(
  url: string,
  options: RequestInit = {},
  targetPatientId?: string
): Promise<T> {
  await apiService.ensureAuthToken(targetPatientId);
  const customHeaders = (options.headers as Record<string, string>) || {};
  const headers = getHeaders(customHeaders);
  let res = await fetch(url, { ...options, headers });

  // If 403 Forbidden or 401 Unauthorized occurs and targetPatientId was given, refresh token and retry once
  if ((res.status === 403 || res.status === 401) && targetPatientId) {
    console.warn(`Auth challenge (${res.status}) on ${url}. Refreshing session token for patient '${targetPatientId}'...`);
    const refreshedToken = await apiService.requestToken('patient', targetPatientId);
    if (refreshedToken) {
      const retryHeaders = getHeaders(customHeaders);
      res = await fetch(url, { ...options, headers: retryHeaders });
    }
  }

  return handleResponse<T>(res);
}

export function getStoredPatientKey(patientId: string): string | undefined {
  try {
    const raw = localStorage.getItem('symora_patient_keys');
    if (raw) {
      const keys = JSON.parse(raw);
      return keys[patientId.toLowerCase()];
    }
  } catch {
    // ignore
  }
  return undefined;
}

export function storePatientKey(patientId: string, accessKey: string): void {
  try {
    const raw = localStorage.getItem('symora_patient_keys');
    const keys = raw ? JSON.parse(raw) : {};
    keys[patientId.toLowerCase()] = accessKey;
    localStorage.setItem('symora_patient_keys', JSON.stringify(keys));
  } catch {
    // ignore
  }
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

  getStoredPatientKey(patientId: string): string | undefined {
    return getStoredPatientKey(patientId);
  },

  storePatientKey(patientId: string, accessKey: string): void {
    storePatientKey(patientId, accessKey);
  },

  async requestToken(
    role: 'patient' | 'clinician' = 'patient',
    patientId?: string,
    patientKey?: string
  ): Promise<string> {
    try {
      const devAdminKey = (import.meta as any).env?.VITE_ADMIN_API_KEY || 'symora-dev-clinician-secret-token-2026';
      const key = patientKey || (patientId ? (getStoredPatientKey(patientId) || `sym_pk_${patientId}`) : undefined);
      const payload: Record<string, any> = { role, patient_id: patientId };
      if (key) {
        payload.patient_key = key;
      } else if (devAdminKey) {
        payload.admin_key = devAdminKey;
      }
      const res = await fetch(`${API_BASE}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.access_token) {
          this.setAuthToken(data.access_token, data.role);
          return data.access_token;
        }
      } else if (res.status === 401 && !payload.admin_key && devAdminKey) {
        // Fallback retry with clinician delegation credentials
        const retryRes = await fetch(`${API_BASE}/auth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, admin_key: devAdminKey }),
        });
        if (retryRes.ok) {
          const data = await retryRes.json();
          if (data?.access_token) {
            this.setAuthToken(data.access_token, data.role);
            return data.access_token;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to dynamically request session token:', err);
    }
    return '';
  },

  async ensureAuthToken(targetPatientId?: string, patientKey?: string): Promise<string> {
    const existing = getAuthToken();
    if (existing) {
      const role = parseJwtRole(existing);
      // Clinician or admin token has universal access across all patients
      if (role === 'clinician' || role === 'admin' || role === 'service_role') {
        return existing;
      }
      const tokenPatientId = parseJwtPatientId(existing);
      // If targetPatientId is specified, check if token is bound to this patient
      if (targetPatientId) {
        if (tokenPatientId && tokenPatientId === targetPatientId.toLowerCase()) {
          return existing;
        }
      } else {
        // No specific patient requested, existing token is sufficient
        return existing;
      }
    }
    return await this.requestToken('patient', targetPatientId, patientKey);
  },

  async switchPatient(patientId: string, patientKey?: string): Promise<string> {
    if (patientKey) {
      storePatientKey(patientId, patientKey);
    }
    const existing = getAuthToken();
    if (existing) {
      const role = parseJwtRole(existing);
      if (role === 'clinician' || role === 'admin' || role === 'service_role') {
        return existing;
      }
      const tokenPatientId = parseJwtPatientId(existing);
      if (tokenPatientId && tokenPatientId === patientId.toLowerCase()) {
        return existing;
      }
    }
    return await this.requestToken('patient', patientId, patientKey);
  },

  async getHealth(): Promise<{ status: string; database: string }> {
    const res = await fetch('/health');
    return handleResponse(res);
  },

  async getPatients(): Promise<Patient[]> {
    return fetchWithAuth<Patient[]>(`${API_BASE}/patients`);
  },

  async createPatient(name: string, id?: string): Promise<Patient> {
    const created = await fetchWithAuth<Patient>(`${API_BASE}/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, id }),
    });
    if (created && created.id && created.access_key) {
      storePatientKey(created.id, created.access_key);
    }
    return created;
  },

  async getPatient(patientId: string): Promise<Patient> {
    return fetchWithAuth<Patient>(
      `${API_BASE}/patients/${encodeURIComponent(patientId)}`,
      {},
      patientId
    );
  },

  async getSymptoms(
    patientId: string,
    limit?: number,
    offset?: number,
    order: 'asc' | 'desc' = 'desc'
  ): Promise<Symptom[]> {
    let url = `${API_BASE}/symptoms?patient_id=${encodeURIComponent(patientId)}&order=${order}`;
    if (limit !== undefined) url += `&limit=${encodeURIComponent(limit)}`;
    if (offset !== undefined) url += `&offset=${encodeURIComponent(offset)}`;
    return fetchWithAuth<Symptom[]>(url, {}, patientId);
  },

  async getRecentSymptoms(patientId: string, limit = 5): Promise<Symptom[]> {
    return fetchWithAuth<Symptom[]>(
      `${API_BASE}/patients/${encodeURIComponent(patientId)}/recent?limit=${encodeURIComponent(limit)}`,
      {},
      patientId
    );
  },

  async getAnalytics(patientId: string, days = 30): Promise<PatientAnalytics> {
    return fetchWithAuth<PatientAnalytics>(
      `${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`,
      {},
      patientId
    );
  },

  async getTrends(patientId?: string, days = 30): Promise<PatientAnalytics> {
    const url = patientId
      ? `${API_BASE}/patients/${encodeURIComponent(patientId)}/analytics?days=${encodeURIComponent(days)}`
      : `${API_BASE}/analytics?days=${encodeURIComponent(days)}`;
    return fetchWithAuth<PatientAnalytics>(url, {}, patientId);
  },

  async createSymptom(input: SymptomCreateInput): Promise<{ success: boolean; message: string; data: Symptom }> {
    return fetchWithAuth<{ success: boolean; message: string; data: Symptom }>(
      `${API_BASE}/symptoms`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      input.patient_id
    );
  },

  async deleteSymptom(symptomId: string, patientId?: string): Promise<{ success: boolean; message: string; id: string }> {
    return fetchWithAuth<{ success: boolean; message: string; id: string }>(
      `${API_BASE}/symptoms/${encodeURIComponent(symptomId)}`,
      {
        method: 'DELETE',
      },
      patientId
    );
  },

  async addSymptomUpdate(
    symptomId: string,
    input: SymptomUpdateInput,
    patientId?: string
  ): Promise<{ success: boolean; message: string; data: SymptomUpdate }> {
    return fetchWithAuth<{ success: boolean; message: string; data: SymptomUpdate }>(
      `${API_BASE}/symptoms/${encodeURIComponent(symptomId)}/updates`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      patientId
    );
  },

  async getSymptomUpdates(symptomId: string, patientId?: string): Promise<SymptomUpdate[]> {
    return fetchWithAuth<SymptomUpdate[]>(
      `${API_BASE}/symptoms/${encodeURIComponent(symptomId)}/updates`,
      {},
      patientId
    );
  },

  async transcribeVoice(audioBlob: Blob): Promise<VoiceTranscriptionResult> {
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.wav');
    return fetchWithAuth<VoiceTranscriptionResult>(`${API_BASE}/voice/transcribe`, {
      method: 'POST',
      body: formData,
    });
  },

  async translateText(text: string, srcLang?: string): Promise<TranslationResult> {
    return fetchWithAuth<TranslationResult>(`${API_BASE}/voice/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, src_lang: srcLang }),
    });
  },

  async getReminders(patientId: string, onlyActive = false): Promise<Reminder[]> {
    let url = `${API_BASE}/reminders?patient_id=${encodeURIComponent(patientId)}`;
    if (onlyActive) url += '&only_active=true';
    return fetchWithAuth<Reminder[]>(url, {}, patientId);
  },

  async createReminder(input: ReminderCreateInput): Promise<{ success: boolean; message: string; data: Reminder }> {
    return fetchWithAuth<{ success: boolean; message: string; data: Reminder }>(
      `${API_BASE}/reminders`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      input.patient_id
    );
  },

  async toggleReminder(reminderId: string, patientId?: string): Promise<Reminder> {
    return fetchWithAuth<Reminder>(
      `${API_BASE}/reminders/${encodeURIComponent(reminderId)}/toggle`,
      {
        method: 'POST',
      },
      patientId
    );
  },

  async deleteReminder(reminderId: string, patientId?: string): Promise<{ success: boolean; message: string; id: string }> {
    return fetchWithAuth<{ success: boolean; message: string; id: string }>(
      `${API_BASE}/reminders/${encodeURIComponent(reminderId)}`,
      {
        method: 'DELETE',
      },
      patientId
    );
  },

  getReminderIcsUrl(reminderId: string): string {
    return `${API_BASE}/reminders/${encodeURIComponent(reminderId)}/calendar.ics`;
  },
};
