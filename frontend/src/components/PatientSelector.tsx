import React, { useState } from 'react';
import { User, UserPlus, KeyRound, AlertCircle } from 'lucide-react';
import { Patient, DEFAULT_PATIENT_ID } from '../types';
import { apiService } from '../services/api';

export interface PatientSelectorProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onRefreshPatients?: () => void;
  compact?: boolean;
}

export const PatientSelector: React.FC<PatientSelectorProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  onRefreshPatients,
  compact = false,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isCustomId, setIsCustomId] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [customIdInput, setCustomIdInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [creatingLoading, setCreatingLoading] = useState(false);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPatientName.trim();
    if (!trimmed) {
      setActionError('Patient name cannot be empty.');
      return;
    }

    try {
      setCreatingLoading(true);
      setActionError(null);
      const created = await apiService.createPatient(trimmed);
      if (onRefreshPatients) {
        await onRefreshPatients();
      }
      onSelectPatient(created.id);
      setNewPatientName('');
      setIsCreating(false);
    } catch (err: any) {
      setActionError(err.message || 'Failed to create new patient.');
    } finally {
      setCreatingLoading(false);
    }
  };

  const handleApplyCustomId = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customIdInput.trim();
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(trimmed)) {
      setActionError('Invalid UUID format. Example: 00000000-0000-0000-0000-000000000001');
      return;
    }
    setActionError(null);
    onSelectPatient(trimmed);
    setIsCustomId(false);
    setCustomIdInput('');
  };

  if (compact) {
    return (
      <div className="relative inline-flex items-center">
        <select
          value={selectedPatientId}
          onChange={(e) => {
            if (e.target.value === '__custom__') {
              setIsCustomId(true);
            } else if (e.target.value === '__new__') {
              setIsCreating(true);
            } else {
              onSelectPatient(e.target.value);
            }
          }}
          className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.id.slice(0, 8)}...)
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId}>
              Custom ID ({selectedPatientId.slice(0, 8)}...)
            </option>
          )}
          <option value="__custom__">⚙️ Enter Custom Patient ID...</option>
          <option value="__new__">➕ Register New Patient...</option>
        </select>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center font-bold">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold text-slate-900">
                {selectedPatient ? selectedPatient.name : 'Custom / Unregistered Patient'}
              </span>
              {selectedPatientId === DEFAULT_PATIENT_ID && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-brand-50 text-brand-700 rounded-full border border-brand-200">
                  Default
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              ID: {selectedPatientId}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setIsCustomId(!isCustomId);
              setActionError(null);
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Custom ID</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCustomId(false);
              setIsCreating(!isCreating);
              setActionError(null);
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>New Patient</span>
          </button>
        </div>
      </div>

      {/* Dropdown Selector */}
      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
        <label className="text-xs font-medium text-slate-600 whitespace-nowrap">
          Switch Patient:
        </label>
        <select
          value={selectedPatientId}
          onChange={(e) => onSelectPatient(e.target.value)}
          className="flex-1 text-xs sm:text-sm px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — ({p.id})
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId}>
              Custom Patient ID: {selectedPatientId}
            </option>
          )}
        </select>
      </div>

      {/* Error Message */}
      {actionError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Form: Enter Custom Patient UUID */}
      {isCustomId && (
        <form onSubmit={handleApplyCustomId} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Specify Custom Patient UUID:
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={customIdInput}
              onChange={(e) => setCustomIdInput(e.target.value)}
              placeholder="e.g. 11111111-2222-3333-4444-555555555555"
              className="flex-1 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setIsCustomId(false)}
              className="px-2.5 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Form: Create New Patient */}
      {isCreating && (
        <form onSubmit={handleCreatePatient} className="p-3 bg-brand-50/50 border border-brand-200 rounded-xl space-y-2">
          <label className="block text-xs font-bold text-brand-900">
            Register New Patient Name:
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
              placeholder="e.g. Eleanor Vance"
              disabled={creatingLoading}
              className="flex-1 text-xs px-3 py-2 bg-white border border-brand-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={creatingLoading}
              className="px-3.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 disabled:opacity-50 transition-colors"
            >
              {creatingLoading ? 'Saving...' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-2.5 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
