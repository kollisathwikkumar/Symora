import React, { useState } from 'react';
import {
  PlusCircle,
  LayoutDashboard,
  UserPlus,
  X
} from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { PatientSelector } from '../components/PatientSelector';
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
  const [showPatientModal, setShowPatientModal] = useState<boolean>(false);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-3.5 text-white">
      {/* Prominent Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80 shrink-0">
        <div className="flex items-center space-x-3.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">History</h1>
          <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

          {/* Inline Patient Selector */}
          <div className="flex items-center space-x-2">
            <select
              value={selectedPatientId}
              onChange={(e) => {
                if (e.target.value === '__manage__') {
                  setShowPatientModal(true);
                } else {
                  onSelectPatient(e.target.value);
                }
              }}
              className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-xs sm:text-sm rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-white transition-colors max-w-[160px] sm:max-w-[220px] truncate"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id} className="bg-neutral-950 text-white">
                  {p.name}
                </option>
              ))}
              {!patients.some((p) => p.id === selectedPatientId) && (
                <option value={selectedPatientId} className="bg-neutral-950 text-white">
                  {selectedPatientId.slice(0, 8)}...
                </option>
              )}
              <option value="__manage__" className="bg-neutral-950 text-neutral-400">
                + Manage Patients...
              </option>
            </select>

            <button
              type="button"
              onClick={() => setShowPatientModal(true)}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white transition-colors"
              title="Add or manage patients"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Controls */}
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

      {/* Main Full-Height History Table (Zero window scrolling) */}
      <div className="flex-1 min-h-0 flex flex-col">
        <SymptomHistoryTable
          patientId={selectedPatientId}
        />
      </div>

      {/* Patient Management Modal (Zero footprint unless opened) */}
      {showPatientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 max-w-md sm:max-w-lg w-full shadow-2xl relative text-white space-y-4 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <h3 className="font-bold text-sm sm:text-base text-white">Select or Register Patient</h3>
              <button
                type="button"
                onClick={() => setShowPatientModal(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PatientSelector
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatient={(id) => {
                onSelectPatient(id);
                setShowPatientModal(false);
              }}
              onRefreshPatients={onRefreshPatients}
            />
          </div>
        </div>
      )}
    </div>
  );
};
