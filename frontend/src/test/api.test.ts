import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiService, ApiError, getUserRole, isClinicianOrAdmin } from '../services/api';

function makeTestJwt(payload: Record<string, any>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.mocksignature`;
}

describe('API Service and Auth Helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('Token & Role Management', () => {
    it('returns empty string when no auth token is stored', () => {
      expect(apiService.getAuthToken()).toBe('');
      expect(getUserRole()).toBe('patient');
      expect(isClinicianOrAdmin()).toBe(false);
    });

    it('stores and retrieves token in localStorage', () => {
      apiService.setAuthToken('my-test-token', 'clinician');
      expect(apiService.getAuthToken()).toBe('my-test-token');
      expect(localStorage.getItem('symora_auth_token')).toBe('my-test-token');
      expect(localStorage.getItem('symora_user_role')).toBe('clinician');
      expect(getUserRole()).toBe('clinician');
      expect(isClinicianOrAdmin()).toBe(true);
    });

    it('parses role from JWT token payload when not explicitly set', () => {
      const token = makeTestJwt({
        sub: '00000000-0000-0000-0000-000000000001',
        role: 'admin',
      });
      apiService.setAuthToken(token);
      expect(getUserRole()).toBe('admin');
      expect(isClinicianOrAdmin()).toBe(true);
    });

    it('parses role from Supabase user_metadata if role claim not at root', () => {
      const token = makeTestJwt({
        sub: '00000000-0000-0000-0000-000000000002',
        user_metadata: { role: 'clinician' },
      });
      apiService.setAuthToken(token);
      expect(getUserRole()).toBe('clinician');
      expect(isClinicianOrAdmin()).toBe(true);
    });

    it('defaults to patient role if token is malformed or unparseable', () => {
      apiService.setAuthToken('not-a-valid-jwt');
      expect(getUserRole()).toBe('patient');
      expect(isClinicianOrAdmin()).toBe(false);
    });
  });

  describe('ensureAuthToken and switchPatient', () => {
    it('requests new patient session token when none exists', async () => {
      const mockToken = makeTestJwt({
        sub: '11111111-1111-1111-1111-111111111111',
        role: 'patient',
        patient_id: '11111111-1111-1111-1111-111111111111',
      });

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: mockToken,
          role: 'patient',
          token_type: 'bearer',
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const token = await apiService.ensureAuthToken('11111111-1111-1111-1111-111111111111');
      expect(token).toBe(mockToken);
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/token', expect.objectContaining({
        method: 'POST',
      }));
    });

    it('reuses clinician token without requesting new token across different patients', async () => {
      const clinicianToken = makeTestJwt({
        sub: '99999999-9999-9999-9999-999999999999',
        role: 'clinician',
      });
      apiService.setAuthToken(clinicianToken, 'clinician');

      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      const token = await apiService.ensureAuthToken('any-patient-id');
      expect(token).toBe(clinicianToken);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('reuses existing patient token when target patient matches', async () => {
      const patientId = '00000000-0000-0000-0000-000000000001';
      const patientToken = makeTestJwt({
        sub: patientId,
        role: 'patient',
        patient_id: patientId,
      });
      apiService.setAuthToken(patientToken, 'patient');

      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      const token = await apiService.ensureAuthToken(patientId);
      expect(token).toBe(patientToken);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('requests new token when switching to a different patient ID', async () => {
      const patientId1 = '00000000-0000-0000-0000-000000000001';
      const patientId2 = '00000000-0000-0000-0000-000000000002';

      const token1 = makeTestJwt({ sub: patientId1, role: 'patient', patient_id: patientId1 });
      const token2 = makeTestJwt({ sub: patientId2, role: 'patient', patient_id: patientId2 });

      apiService.setAuthToken(token1, 'patient');

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: token2,
          role: 'patient',
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await apiService.switchPatient(patientId2);
      expect(res).toBe(token2);
      expect(apiService.getAuthToken()).toBe(token2);
    });

    it('never sends hardcoded admin_key or predictable sym_pk_<id> when requesting patient token without key', async () => {
      const targetPatientId = '22222222-2222-2222-2222-222222222222';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Patient identity verification required' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await apiService.requestToken('patient', targetPatientId);
      expect(res).toBe('');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody).toEqual({ role: 'patient', patient_id: targetPatientId });
      expect(sentBody.admin_key).toBeUndefined();
      expect(sentBody.patient_key).toBeUndefined();
    });
  });

  describe('API Requests & Error Handling', () => {
    it('throws ApiError with detail message on non-ok response', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 400,
          json: async () => ({ detail: 'Invalid symptom description' }),
        })
      );

      await expect(apiService.getSymptoms('test-patient')).rejects.toThrow(ApiError);
      try {
        await apiService.getSymptoms('test-patient');
      } catch (err: any) {
        expect(err.name).toBe('ApiError');
        expect(err.status).toBe(400);
        expect(err.message).toBe('Invalid symptom description');
      }
    });

    it('retries once with refreshed token when encountering 403 authorization challenge', async () => {
      const patientId = '00000000-0000-0000-0000-000000000001';
      const initialToken = makeTestJwt({ sub: patientId, role: 'patient', patient_id: patientId });
      const refreshedToken = makeTestJwt({ sub: patientId, role: 'patient', patient_id: patientId, refreshed: true });
      apiService.setAuthToken(initialToken, 'patient');

      let callCount = 0;
      const fetchMock = vi.fn().mockImplementation(async (url: string) => {
        callCount++;
        if (url.includes('/api/auth/token')) {
          return {
            ok: true,
            json: async () => ({ access_token: refreshedToken, role: 'patient' }),
          };
        }
        if (url.includes('/api/symptoms') && callCount === 1) {
          return {
            ok: false,
            status: 403,
            json: async () => ({ detail: 'Forbidden: token expired or mismatched tenant.' }),
          };
        }
        return {
          ok: true,
          json: async () => [{ id: 'symptom-1', symptom_description: 'Headache', severity: 5 }],
        };
      });
      vi.stubGlobal('fetch', fetchMock);

      const symptoms = await apiService.getSymptoms(patientId);
      expect(symptoms).toHaveLength(1);
      expect(symptoms[0].symptom_description).toBe('Headache');
    });

    it('handles createSymptom and passes Authorization header', async () => {
      const token = makeTestJwt({ sub: 'p1', role: 'clinician' });
      apiService.setAuthToken(token, 'clinician');

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Created',
          data: { id: 'sym-1', symptom_description: 'Cough', severity: 3 },
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await apiService.createSymptom({
        patient_id: 'p1',
        symptom_description: 'Cough',
        severity: 3,
      });

      expect(result.success).toBe(true);
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/symptoms',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('transcribes voice audio blob by attaching it to FormData', async () => {
      const blob = new Blob(['dummy-audio'], { type: 'audio/wav' });
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          transcript: 'I have severe chest pain',
          detected_language: 'en',
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const result = await apiService.transcribeVoice(blob);
      expect(result.success).toBe(true);
      expect(result.transcript).toBe('I have severe chest pain');
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/voice/transcribe',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
        })
      );
    });
  });
});
