import React, { useState } from 'react';
import {
  ChevronDown,
  UserPlus,
  Hash,
  X,
  AlertCircle,
  Copy,
  Check,
  Key
} from 'lucide-react';
import { Patient } from '../types';
import { apiService } from '../services/api';

export interface PatientSelectorProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onRefreshPatients?: () => void;
  compact?: boolean;
  userRole?: string;
}

export const PatientSelector: React.FC<PatientSelectorProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  onRefreshPatients,
  compact = false,
  userRole,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isCustomId, setIsCustomId] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [customIdInput, setCustomIdInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [creatingLoading, setCreatingLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [createdAccessKey, setCreatedAccessKey] = useState<{ id: string; name: string; key: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const activeRole = userRole || apiService.getUserRole();
  const isClinicianOrAdminSession = activeRole === 'clinician' || activeRole === 'admin';

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const handleCopyId = () => {
    navigator.clipboard.writeText(selectedPatientId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
      if (created.access_key) {
        setCreatedAccessKey({ id: created.id, name: created.name, key: created.access_key });
      }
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
    if (!isClinicianOrAdminSession) {
      setActionError('Arbitrary patient ID selection requires clinician or admin privileges.');
      return;
    }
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
      <div className="relative inline-flex items-center w-full min-w-0">
        <select
          value={selectedPatientId}
          onChange={(e) => {
            if (e.target.value === '__custom__') {
              if (isClinicianOrAdminSession) {
                setIsCustomId(true);
              }
            } else if (e.target.value === '__new__') {
              setIsCreating(true);
            } else {
              onSelectPatient(e.target.value);
            }
          }}
          className="w-full min-w-0 max-w-full truncate text-xs font-semibold bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-white px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition-colors"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
              {p.name} ({p.id.slice(0, 8)}...{p.id.slice(-4)})
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
              {isClinicianOrAdminSession
                ? `Custom ID (${selectedPatientId.slice(0, 8)}...${selectedPatientId.slice(-4)})`
                : `${selectedPatientId.slice(0, 8)}...`}
            </option>
          )}
          {isClinicianOrAdminSession && (
            <option value="__custom__" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">Custom Patient ID...</option>
          )}
          <option value="__new__" className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">New Patient...</option>
        </select>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-neutral-900 dark:text-white w-full min-w-0 transition-colors duration-200">
      {/* Active Patient Details Card */}
      <div className="bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800/80 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Active Patient
            </span>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {isClinicianOrAdminSession && (
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setIsCustomId(!isCustomId);
                  setActionError(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 ${
                  isCustomId
                    ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-600'
                    : 'bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800 hover:text-black dark:hover:text-white'
                }`}
              >
                <Hash className="w-3 h-3" />
                <span>Custom ID</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsCustomId(false);
                setIsCreating(!isCreating);
                setActionError(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 ${
                isCreating
                  ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-white border border-neutral-300 dark:border-neutral-600'
                  : 'bg-neutral-950 text-white dark:bg-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200'
              }`}
            >
              <UserPlus className="w-3 h-3" />
              <span>New Patient</span>
            </button>
          </div>
        </div>

        <div>
          <h4 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white tracking-tight truncate">
            {selectedPatient ? selectedPatient.name : 'Custom Patient'}
          </h4>
          <div className="flex items-center space-x-1.5 mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-mono text-neutral-400 dark:text-neutral-500">ID:</span>
            <span className="font-mono text-neutral-700 dark:text-neutral-300 truncate select-all">
              {selectedPatientId}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white p-0.5 rounded transition-colors"
              title="Copy patient ID"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>

      {/* Switch Patient Dropdown Section */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          Switch Patient
        </label>
        <div className="relative w-full min-w-0">
          <select
            value={selectedPatientId}
            onChange={(e) => onSelectPatient(e.target.value)}
            className="w-full min-w-0 max-w-full text-xs sm:text-sm px-3.5 py-2.5 pr-9 bg-neutral-50 dark:bg-neutral-950 hover:bg-neutral-100 dark:hover:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition-colors truncate appearance-none cursor-pointer"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
                {p.name} ({p.id.slice(0, 8)}...{p.id.slice(-4)})
              </option>
            ))}
            {!patients.some((p) => p.id === selectedPatientId) && (
              <option value={selectedPatientId} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
                Custom ({selectedPatientId.slice(0, 8)}...{selectedPatientId.slice(-4)})
              </option>
            )}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-500 dark:text-neutral-400">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Action Error Notice */}
      {actionError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-red-950/40 border border-rose-200 dark:border-red-900/50 text-rose-700 dark:text-red-300 text-xs font-medium flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-500 dark:text-red-400 shrink-0" />
          <span className="truncate">{actionError}</span>
        </div>
      )}

      {/* Newly Created Patient Key Banner */}
      {createdAccessKey && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
              <Key className="w-3.5 h-3.5" />
              <span>Patient Created: Verified Access Key</span>
            </div>
            <button
              type="button"
              onClick={() => setCreatedAccessKey(null)}
              className="text-emerald-600 hover:text-black dark:text-emerald-400 dark:hover:text-white p-0.5 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
            Key saved in local storage. Use this key to authenticate as {createdAccessKey.name}:
          </p>
          <div className="flex items-center space-x-2 bg-white dark:bg-neutral-900 border border-emerald-200 dark:border-emerald-800/80 px-2.5 py-1.5 rounded-lg">
            <code className="text-[11px] font-mono text-emerald-900 dark:text-emerald-100 flex-1 truncate select-all">
              {createdAccessKey.key}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(createdAccessKey.key);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 2000);
              }}
              className="text-xs text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 flex items-center space-x-1"
            >
              {copiedKey ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Custom ID Form - only shown for clinician or admin sessions */}
      {isClinicianOrAdminSession && isCustomId && (
        <form onSubmit={handleApplyCustomId} className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-neutral-900 dark:text-white flex items-center space-x-1.5">
              <Hash className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              <span>Enter Custom Patient UUID:</span>
            </label>
            <button
              type="button"
              onClick={() => setIsCustomId(false)}
              className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white p-0.5 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={customIdInput}
              onChange={(e) => setCustomIdInput(e.target.value)}
              placeholder="00000000-0000-0000-0000-000000000001"
              className="flex-1 min-w-0 text-xs px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shrink-0"
            >
              Apply
            </button>
          </div>
        </form>
      )}

      {/* New Patient Form */}
      {isCreating && (
        <form onSubmit={handleCreatePatient} className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-neutral-900 dark:text-white flex items-center space-x-1.5">
              <UserPlus className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              <span>Register New Patient:</span>
            </label>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white p-0.5 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
              placeholder="Full Patient Name"
              disabled={creatingLoading}
              className="flex-1 min-w-0 text-xs px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
            />
            <button
              type="submit"
              disabled={creatingLoading}
              className="px-4 py-2 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors shrink-0"
            >
              {creatingLoading ? 'Saving...' : 'Register'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export interface PatientHeaderControlProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onRefreshPatients?: () => void;
  userRole?: string;
}

export const PatientHeaderControl: React.FC<PatientHeaderControlProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  onRefreshPatients,
  userRole,
}) => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <div className="flex items-center space-x-1.5">
        <select
          value={selectedPatientId}
          onChange={(e) => {
            if (e.target.value === '__manage__') {
              setShowModal(true);
            } else {
              onSelectPatient(e.target.value);
            }
          }}
          className="bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-200 text-xs sm:text-sm rounded-xl px-2.5 py-1.5 font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition-colors max-w-[160px] sm:max-w-[220px] truncate shadow-xs"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
              {p.name}
            </option>
          ))}
          {!patients.some((p) => p.id === selectedPatientId) && (
            <option value={selectedPatientId} className="bg-white text-neutral-900 dark:bg-neutral-950 dark:text-white">
              {selectedPatientId.slice(0, 8)}...
            </option>
          )}
          <option value="__manage__" className="bg-white text-neutral-600 dark:bg-neutral-950 dark:text-neutral-400">
            + Manage Patients...
          </option>
        </select>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="p-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors shadow-xs"
          title="Add or manage patients"
          aria-label="Add or manage patients"
        >
          <UserPlus className="w-3.5 h-3.5" />
        </button>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 max-w-md sm:max-w-lg w-full shadow-2xl relative text-neutral-900 dark:text-white space-y-4 overflow-hidden transition-colors duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-bold text-sm sm:text-base text-neutral-950 dark:text-white">Select or Register Patient</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Close patient modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PatientSelector
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatient={(id) => {
                onSelectPatient(id);
                setShowModal(false);
              }}
              onRefreshPatients={onRefreshPatients}
              userRole={userRole}
            />
          </div>
        </div>
      )}
    </>
  );
};
