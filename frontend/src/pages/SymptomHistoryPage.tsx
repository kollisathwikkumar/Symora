import React from 'react';
import {
  PlusCircle,
  LayoutDashboard,
} from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { PatientHeaderControl } from '../components/PatientSelector';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';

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
  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-3.5 text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">History</h1>
          <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

          <PatientHeaderControl
            patients={patients}
            selectedPatientId={selectedPatientId}
            onSelectPatient={onSelectPatient}
            onRefreshPatients={onRefreshPatients}
          />
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl font-bold bg-white hover:bg-neutral-200 text-black text-xs sm:text-sm transition-colors shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Symptom</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col">
        <SymptomHistoryTable
          patientId={selectedPatientId}
        />
      </div>
    </div>
  );
};
