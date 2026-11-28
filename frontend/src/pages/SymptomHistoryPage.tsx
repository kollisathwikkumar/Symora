import React from 'react';
import {
  PlusCircle,
  ShieldCheck,
  FileSpreadsheet
} from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { PatientSelector } from '../components/PatientSelector';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';
import { GridPulse } from '../components/ui/grid-pulse';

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
  const activePatient = patients.find((p) => p.id === selectedPatientId);

  return (
    <div className="relative min-h-[calc(100vh-80px)] w-full overflow-hidden">
      <GridPulse className="opacity-70" />
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-6 text-white">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-neutral-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-white/10 text-white">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Detailed Health Record Ledger
              </h1>
            </div>
            <p className="text-sm text-neutral-400 mt-1">
              Complete chronological audit trail for{' '}
              <span className="font-semibold text-white">{activePatient?.name || 'Alex Johnson'}</span>.
              Records are sorted from earliest to latest with live search and severity filtering.
            </p>
          </div>

          <button
            onClick={() => onNavigate('form')}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white hover:bg-neutral-200 text-black shadow-sm transition-colors self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Record New Symptom</span>
          </button>
        </div>

        {/* Patient Selector */}
        <PatientSelector
          patients={patients}
          selectedPatientId={selectedPatientId}
          onSelectPatient={onSelectPatient}
          onRefreshPatients={onRefreshPatients}
        />

        {/* Ledger Assurance Banner */}
        <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800 text-xs text-neutral-400 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              All symptom records are timestamped in UTC and stored in isolated relational database tables.
            </span>
          </div>
          <span className="text-[11px] text-neutral-500 font-mono hidden md:inline">
            ASCENDING_TIMESTAMPS
          </span>
        </div>

        {/* Full Chronological History Table */}
        <SymptomHistoryTable
          patientId={selectedPatientId}
          showTitle={true}
        />
      </div>
    </div>
  );
};
