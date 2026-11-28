import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { SymptomFormPage } from './pages/SymptomFormPage';
import { SymptomHistoryPage } from './pages/SymptomHistoryPage';
import { GridPulse } from './components/ui/grid-pulse';
import { apiService } from './services/api';
import { Patient, DEFAULT_PATIENT_ID } from './types';

type Page = 'landing' | 'dashboard' | 'form' | 'history';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>(() => {
    const hash = window.location.hash.replace('#', '') as Page;
    if (['landing', 'dashboard', 'form', 'history'].includes(hash)) {
      return hash;
    }
    return 'landing';
  });

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(DEFAULT_PATIENT_ID);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadPatients = async () => {
    try {
      const data = await apiService.getPatients();
      setPatients(data);
    } catch (err) {
      console.error('Failed to fetch patients list:', err);
    }
  };

  useEffect(() => {
    const initApp = async () => {
      await apiService.ensureAuthToken();
      await loadPatients();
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
      const hash = window.location.hash.replace('#', '') as Page;
      if (['landing', 'dashboard', 'form', 'history'].includes(hash)) {
        setCurrentPage(hash);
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
    <ThemeProvider>
      <div className="min-h-screen relative flex flex-col bg-neutral-50 dark:bg-black text-neutral-900 dark:text-white selection:bg-neutral-900 selection:text-white dark:selection:bg-white dark:selection:text-black overflow-hidden transition-colors duration-200">
        <GridPulse className="opacity-40 dark:opacity-75 z-0 pointer-events-none" />

        <Navbar
          currentPage={currentPage}
          onNavigate={navigate}
          backendOnline={backendOnline}
          selectedPatientId={selectedPatientId}
          onSelectPatient={setSelectedPatientId}
          patients={patients}
          onRefreshPatients={loadPatients}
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
              onSelectPatient={setSelectedPatientId}
              patients={patients}
              onRefreshPatients={loadPatients}
            />
          )}
          {currentPage === 'form' && (
            <SymptomFormPage
              onNavigate={navigate}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              patients={patients}
              onRefreshPatients={loadPatients}
            />
          )}
          {currentPage === 'history' && (
            <SymptomHistoryPage
              onNavigate={navigate}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              patients={patients}
              onRefreshPatients={loadPatients}
            />
          )}
        </main>

        <footer className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-900 text-neutral-500 dark:text-neutral-400 mt-auto py-2.5 shrink-0 transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
              <div className="flex items-center space-x-2">
                <img src="/logo.png" alt="Symora Logo" className="w-5 h-5 object-contain dark:filter dark:invert transition-all" />
                <span className="font-semibold text-neutral-900 dark:text-white">Symora Health Platform</span>
                <span>•</span>
                <span className="text-neutral-500">FastAPI & Supabase Architecture</span>
              </div>

              <div className="flex items-center space-x-4 text-neutral-500 dark:text-neutral-400">
                <span>SraVaani Speech Engine</span>
                <span>•</span>
                <span>Patient Telemetry</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
};

export default App;
