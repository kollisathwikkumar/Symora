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

function getStoredPatients(): Patient[] {
  try {
    const raw = localStorage.getItem('symora_known_patients');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveStoredPatients(patients: Patient[]): void {
  try {
    localStorage.setItem('symora_known_patients', JSON.stringify(patients));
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
  const [patients, setPatients] = useState<Patient[]>(getStoredPatients);

  const loadPatients = async (targetId?: string) => {
    const activeId = targetId || selectedPatientId;
    try {
      await apiService.ensureAuthToken(activeId);
      const data = await apiService.getPatients();

      let targetPatient: Patient | null = null;
      if (activeId) {
        targetPatient = await apiService.getPatient(activeId).catch(() => null);
      }

      setPatients((prev) => {
        const map = new Map<string, Patient>();
        getStoredPatients().forEach((p) => map.set(p.id, p));
        prev.forEach((p) => map.set(p.id, p));
        data.forEach((p) => map.set(p.id, p));
        if (targetPatient) {
          map.set(targetPatient.id, targetPatient);
        }
        const merged = Array.from(map.values());
        saveStoredPatients(merged);
        return merged;
      });
    } catch (err) {
      console.error('Failed to fetch patients list:', err);
    }
  };

  const handleSelectPatient = async (patientId: string) => {
    setSelectedPatientId(patientId);
    try {
      localStorage.setItem('symora_selected_patient_id', patientId);
      await apiService.switchPatient(patientId);
      await loadPatients(patientId);
    } catch (err) {
      console.warn('Patient session switch warning:', err);
    }
  };

  useEffect(() => {
    const initApp = async () => {
      await apiService.ensureAuthToken(selectedPatientId);
      await loadPatients(selectedPatientId);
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
