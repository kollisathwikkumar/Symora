import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { SymptomFormPage } from './pages/SymptomFormPage';
import { SymptomHistoryPage } from './pages/SymptomHistoryPage';
import { RemindersPage } from './pages/RemindersPage';
import { GridPulse } from './components/ui/grid-pulse';
import { apiService } from './services/api';
import { Patient, DEFAULT_PATIENT_ID } from './types';

type Page = 'landing' | 'dashboard' | 'form' | 'history' | 'reminders';

function getStoredPatientId(): string {
  try {
    const stored = localStorage.getItem('symora_selected_patient_id');
    if (stored && stored.trim()) {
      return stored.trim();
    }
  } catch {
    // ignore
  }
  return DEFAULT_PATIENT_ID;
}

function clearCachedPatientList(): void {
  try {
    localStorage.removeItem('symora_known_patients');
  } catch {
    // ignore
  }
}

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>(() => {
    const rawHash = window.location.hash.replace('#', '').split('?')[0] as Page;
    if (['landing', 'dashboard', 'form', 'history', 'reminders'].includes(rawHash)) {
      return rawHash;
    }
    return 'landing';
  });

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(getStoredPatientId);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadPatients = async (targetId?: string) => {
    const activeId = targetId || selectedPatientId;
    try {
      // Strictly clear any stale cross-patient cache from localStorage
      clearCachedPatientList();
      const token = await apiService.ensureAuthToken(activeId);
      if (!token) {
        return;
      }

      const data = await apiService.getPatients();

      // Enforce strict tenant isolation: patients state must come exclusively from backend
      if (!apiService.isClinicianOrAdmin()) {
        setPatients(data);
        if (data.length > 0 && !data.some((p) => p.id.toLowerCase() === activeId.toLowerCase())) {
          const boundId = data[0].id;
          setSelectedPatientId(boundId);
          try {
            localStorage.setItem('symora_selected_patient_id', boundId);
          } catch {
            // ignore
          }
        }
        return;
      }

      // Clinicians/admins can inspect all patients returned by backend
      let targetPatient: Patient | null = null;
      if (activeId && !data.some((p) => p.id.toLowerCase() === activeId.toLowerCase())) {
        targetPatient = await apiService.getPatient(activeId).catch(() => null);
      }

      const map = new Map<string, Patient>();
      data.forEach((p) => map.set(p.id, p));
      if (targetPatient) {
        map.set(targetPatient.id, targetPatient);
      }
      setPatients(Array.from(map.values()));
    } catch (err) {
      console.error('Failed to fetch patients list:', err);
    }
  };

  const handleSelectPatient = async (patientId: string) => {
    try {
      const token = await apiService.switchPatient(patientId);
      if (!token && !apiService.isClinicianOrAdmin()) {
        console.warn(`Unauthorized patient switch blocked for patient '${patientId}'.`);
        return;
      }
      setSelectedPatientId(patientId);
      localStorage.setItem('symora_selected_patient_id', patientId);
      await loadPatients(patientId);
    } catch (err) {
      console.warn('Patient session switch warning:', err);
    }
  };

  useEffect(() => {
    const initApp = async () => {
      clearCachedPatientList();
      const existingToken = apiService.getAuthToken();
      let initialId = selectedPatientId;

      if (existingToken && !apiService.isClinicianOrAdmin()) {
        const boundPatientId = apiService.getTokenPatientId();
        if (boundPatientId && boundPatientId !== initialId.toLowerCase()) {
          initialId = boundPatientId;
          setSelectedPatientId(boundPatientId);
          try {
            localStorage.setItem('symora_selected_patient_id', boundPatientId);
          } catch {
            // ignore
          }
        }
      }

      const token = await apiService.ensureAuthToken(initialId);
      if (!token && initialId !== DEFAULT_PATIENT_ID) {
        // Selected patient could not be authenticated in this session; reset to default sandbox patient
        initialId = DEFAULT_PATIENT_ID;
        setSelectedPatientId(DEFAULT_PATIENT_ID);
        try {
          localStorage.setItem('symora_selected_patient_id', DEFAULT_PATIENT_ID);
        } catch {
          // ignore
        }
        await apiService.ensureAuthToken(DEFAULT_PATIENT_ID);
      }

      await loadPatients(initialId);
    };
    initApp();
  }, []);

  const navigate = (page: Page) => {
    setCurrentPage(page);
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleHashChange = () => {
      const rawHash = window.location.hash.replace('#', '').split('?')[0] as Page;
      if (['landing', 'dashboard', 'form', 'history', 'reminders'].includes(rawHash)) {
        setCurrentPage(rawHash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await apiService.getHealth();
        setBackendOnline(res.status === 'online');
      } catch {
        setBackendOnline(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const isLanding = currentPage === 'landing';

  return (
    <div className="min-h-screen relative flex flex-col bg-black text-white selection:bg-white selection:text-black overflow-hidden">
      <GridPulse className="opacity-75 z-0 pointer-events-none" />

      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        backendOnline={backendOnline}
        selectedPatientId={selectedPatientId}
        onSelectPatient={handleSelectPatient}
        patients={patients}
        onRefreshPatients={() => loadPatients(selectedPatientId)}
      />

      <main
        className={`flex-1 min-h-0 relative z-10 ${
          isLanding
            ? ''
            : 'pt-20 pb-4 px-4 sm:px-6 lg:px-8 flex flex-col overflow-hidden'
        }`}
      >
        {currentPage === 'landing' && <LandingPage onNavigate={navigate} />}
        {currentPage === 'dashboard' && (
          <DashboardPage
            onNavigate={navigate}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            patients={patients}
            onRefreshPatients={() => loadPatients(selectedPatientId)}
          />
        )}
        {currentPage === 'form' && (
          <SymptomFormPage
            onNavigate={navigate}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            patients={patients}
            onRefreshPatients={() => loadPatients(selectedPatientId)}
          />
        )}
        {currentPage === 'history' && (
          <SymptomHistoryPage
            onNavigate={navigate}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            patients={patients}
            onRefreshPatients={() => loadPatients(selectedPatientId)}
          />
        )}
        {currentPage === 'reminders' && (
          <RemindersPage
            onNavigate={navigate}
            selectedPatientId={selectedPatientId}
            onSelectPatient={handleSelectPatient}
            patients={patients}
            onRefreshPatients={() => loadPatients(selectedPatientId)}
          />
        )}
      </main>

      <footer className="bg-black border-t border-neutral-900 text-neutral-400 mt-auto py-2.5 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center space-x-2">
              <img src="/logo.png" alt="Symora Logo" className="w-5 h-5 object-contain filter invert" />
              <span className="font-semibold text-white">Symora Health Platform</span>
              <span>•</span>
              <span className="text-neutral-500">FastAPI & Supabase Architecture</span>
            </div>

            <div className="flex items-center space-x-4 text-neutral-400">
              <span>SraVaani Speech Engine</span>
              <span>•</span>
              <span>Patient Telemetry</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
