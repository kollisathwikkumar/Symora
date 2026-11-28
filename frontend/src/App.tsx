import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { SymptomFormPage } from './pages/SymptomFormPage';
import { SymptomHistoryPage } from './pages/SymptomHistoryPage';
import { apiService } from './services/api';
import { Patient, DEFAULT_PATIENT_ID } from './types';
import { ShieldCheck, HeartPulse } from 'lucide-react';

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
    loadPatients();
  }, []);

  // Synchronize hash with current page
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

  // Periodic health check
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Navigation Bar */}
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        backendOnline={backendOnline}
        selectedPatientId={selectedPatientId}
        onSelectPatient={setSelectedPatientId}
        patients={patients}
        onRefreshPatients={loadPatients}
      />

      {/* Main Content View */}
      <main className="flex-1">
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

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center space-x-2">
              <img src="/logo.png" alt="Symora Logo" className="w-5 h-5 object-contain" />
              <span className="font-semibold text-slate-800">Symora Health Platform</span>
              <span>•</span>
              <span>FastAPI & Supabase Architecture</span>
            </div>

            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>SraVaani-0.5-live Speech Engine</span>
              </span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <HeartPulse className="w-3.5 h-3.5 text-brand-600" />
                <span>Patient Telemetry</span>
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
