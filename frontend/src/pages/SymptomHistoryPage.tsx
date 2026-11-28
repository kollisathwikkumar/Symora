import React from 'react';
import {
  History as HistoryIcon,
  PlusCircle
} from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { PatientSelector } from '../components/PatientSelector';
import { SymptomHistoryTable } from '../components/SymptomHistoryTable';
import { SymptomTrendChart } from '../components/SymptomTrendChart';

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
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <HistoryIcon className="w-7 h-7 text-brand-600" />
            <span>Symptom Observation History</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete chronological database logs for the currently selected patient.
          </p>
        </div>

        <button
          onClick={() => onNavigate('form')}
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Go to Unified Logger</span>
        </button>
      </div>

      {/* Patient Selector */}
      <PatientSelector
        patients={patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={onSelectPatient}
        onRefreshPatients={onRefreshPatients}
      />

      {/* Longitudinal Symptom Severity Trend Line Chart */}
      <SymptomTrendChart
        patientId={selectedPatientId}
        patientName={patients.find((p) => p.id === selectedPatientId)?.name}
        onNavigateToForm={() => onNavigate('form')}
      />

      {/* Full Chronological History Table */}
      <SymptomHistoryTable
        patientId={selectedPatientId}
        showTitle={true}
      />
    </div>
  );
};
