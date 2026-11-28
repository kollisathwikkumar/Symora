import React from 'react';
import { PlusCircle, LayoutDashboard, History, CheckCircle2, AlertCircle } from 'lucide-react';
import { Patient } from '../types';
import { PatientSelector } from './PatientSelector';

interface NavbarProps {
  currentPage: 'landing' | 'dashboard' | 'form' | 'history';
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
  backendOnline: boolean | null;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  backendOnline,
  selectedPatientId,
  onSelectPatient,
  patients = [],
  onRefreshPatients,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div
            onClick={() => onNavigate('landing')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center p-1.5 shadow-sm group-hover:scale-105 transition-transform">
              <img
                src="/logo.png"
                alt="Symora Logo"
                className="w-full h-full object-contain filter invert"
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                  Symora
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold uppercase tracking-wider bg-brand-50 text-brand-700 rounded-full border border-brand-200">
                  Health
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">Digital Symptom Tracking</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => onNavigate('landing')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'landing'
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Overview
            </button>

            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'dashboard'
                  ? 'bg-brand-50 text-brand-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => onNavigate('form')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'form'
                  ? 'bg-brand-600 text-white shadow-sm font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              title="Unified Symptom Input & Live History Table"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Symptom Tracker</span>
            </button>

            <button
              onClick={() => onNavigate('history')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'history'
                  ? 'bg-brand-50 text-brand-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <History className="w-4 h-4" />
              <span>History</span>
            </button>
          </nav>

          {/* Patient Switcher & Status Indicators */}
          <div className="hidden lg:flex items-center space-x-3">
            {selectedPatientId && onSelectPatient && (
              <div className="flex items-center space-x-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Patient:</span>
                <PatientSelector
                  patients={patients}
                  selectedPatientId={selectedPatientId}
                  onSelectPatient={onSelectPatient}
                  onRefreshPatients={onRefreshPatients}
                  compact={true}
                />
              </div>
            )}

            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Voice AI Live</span>
            </div>

            {backendOnline === true && (
              <div className="flex items-center space-x-1 text-xs text-emerald-600 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Online</span>
              </div>
            )}
            {backendOnline === false && (
              <div className="flex items-center space-x-1 text-xs text-rose-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Offline</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
