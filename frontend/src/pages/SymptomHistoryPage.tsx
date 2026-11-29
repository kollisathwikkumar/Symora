import React, { useState } from 'react';
import {
  PlusCircle,
  LayoutDashboard,
  Download,
} from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID, Symptom } from '../types';
import { PatientHeaderControl } from '../components/PatientSelector';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';
import { DownloadReportModal } from '../components/DownloadReportModal';

interface SymptomHistoryPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const SymptomHistoryPage: React.FC<SymptomHistoryPageProps> = ({
  onNavigate,
  selectedPatientId = DEFAULT_PATIENT_ID,
  onSelectPatient = () => {},
  patients = [],
  onRefreshPatients,
}) => {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [symptomsCache, setSymptomsCache] = useState<Symptom[]>([]);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-3.5 text-neutral-900 dark:text-white transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white tracking-tight">History</h1>
          <div className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 hidden sm:block" />

          <PatientHeaderControl
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={onSelectPatient}
            onRefreshPatients={onRefreshPatients}
          />
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-white font-semibold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-xs inline-flex items-center space-x-2 transition-all"
            title="Download symptom notes report"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-white font-semibold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-xs inline-flex items-center space-x-2 transition-all"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="rounded-full bg-neutral-950 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-black font-bold text-xs sm:text-sm h-9 px-4 sm:px-5 shadow-sm inline-flex items-center space-x-2 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Symptom</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col">
        <SymptomHistoryTable
          patientId={selectedPatientId}
          onSymptomsLoaded={setSymptomsCache}
          onOpenReport={() => setIsReportModalOpen(true)}
          onRefresh={onRefreshPatients}
        />
      </div>

      <DownloadReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        patientId={selectedPatientId}
        patientName={selectedPatient?.name}
        initialSymptoms={symptomsCache}
      />
    </div>
  );
};
