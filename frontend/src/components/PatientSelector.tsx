import React, { useState } from 'react';
import { Patient } from '../types';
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
          className="text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white px-3 py-1.5 rounded-lg border border-neutral-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-white transition-colors"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id} className="bg-neutral-950 text-white">
              {p.name} ({p.id.slice(0, 8)}...)
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId} className="bg-neutral-950 text-white">
              Custom ID ({selectedPatientId.slice(0, 8)}...)
            </option>
          )}
          <option value="__custom__" className="bg-neutral-950 text-white">Custom Patient ID...</option>
          <option value="__new__" className="bg-neutral-950 text-white">New Patient...</option>
        </select>
      </div>
    );
  }

  return (
    <div className="bg-neutral-900/90 p-5 rounded-xl border border-neutral-800 shadow-sm space-y-4 text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Selected Patient
          </div>
          <div className="text-lg font-bold text-white mt-0.5">
            {selectedPatient ? selectedPatient.name : 'Custom Patient'}
          </div>
          <div className="text-xs text-neutral-400 font-mono mt-0.5">
            ID: {selectedPatientId}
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
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 transition-colors"
          >
            Custom ID
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCustomId(false);
              setIsCreating(!isCreating);
              setActionError(null);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-neutral-200 text-black transition-colors"
          >
            New Patient
          </button>
        </div>
      </div>

      {/* Switch Patient Dropdown */}
      <div className="pt-3 border-t border-neutral-800 flex flex-col sm:flex-row sm:items-center gap-2">
        <label className="text-xs font-semibold text-neutral-400 whitespace-nowrap">
          Switch Patient:
        </label>
        <select
          value={selectedPatientId}
          onChange={(e) => onSelectPatient(e.target.value)}
          className="flex-1 text-xs sm:text-sm px-3 py-2 bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 rounded-lg text-white font-medium focus:outline-none focus:ring-1 focus:ring-white transition-colors"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id} className="bg-neutral-950 text-white">
              {p.name} ({p.id})
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId} className="bg-neutral-950 text-white">
              {selectedPatientId}
            </option>
          )}
        </select>
      </div>

      {/* Action Error Notice */}
      {actionError && (
        <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-700 text-white text-xs font-medium">
          {actionError}
        </div>
      )}

      {/* Custom ID Form */}
      {isCustomId && (
        <form onSubmit={handleApplyCustomId} className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg space-y-2">
          <label className="block text-xs font-bold text-white">
            Enter Patient UUID:
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={customIdInput}
              onChange={(e) => setCustomIdInput(e.target.value)}
              placeholder="e.g. 00000000-0000-0000-0000-000000000001"
              className="flex-1 text-xs px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white font-mono"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-colors"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setIsCustomId(false)}
              className="px-3 py-2 rounded-lg text-xs text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* New Patient Form */}
      {isCreating && (
        <form onSubmit={handleCreatePatient} className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg space-y-2">
          <label className="block text-xs font-bold text-white">
            Patient Name:
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
              placeholder="e.g. Eleanor Vance"
              disabled={creatingLoading}
              className="flex-1 text-xs px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-white"
            />
            <button
              type="submit"
              disabled={creatingLoading}
              className="px-3.5 py-2 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200 disabled:opacity-50 transition-colors"
            >
              {creatingLoading ? 'Saving...' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-3 py-2 rounded-lg text-xs text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
