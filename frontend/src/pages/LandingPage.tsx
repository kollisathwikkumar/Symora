import React from 'react';
import {
  Mic,
  LineChart,
  ShieldCheck,
  Clock,
  ArrowRight,
  HeartPulse,
  Lock,
  Layers,
  ChevronRight
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 md:pt-20">
        <div className="max-w-4xl mx-auto text-center px-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Digital Symptom Intelligence • Voice AI</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
            Understand your health, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-teal-600">
              one day at a time.
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Record your symptoms, track changes over time, and maintain a clear health history.
            Use voice or text to document how you feel.
          </p>

          {/* Primary & Secondary Actions */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onNavigate('dashboard')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3.5 rounded-xl font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all text-base group"
            >
              <span>Start Tracking</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('form')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-3.5 rounded-xl font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 shadow-sm transition-all text-base"
            >
              <Mic className="w-5 h-5 text-brand-600" />
              <span>Record a Symptom</span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-center space-x-6 text-xs text-slate-500">
            <span className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Local Voice Recognition</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <Lock className="w-4 h-4 text-brand-600" />
              <span>Private & Patient-Isolated</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-slate-600" />
              <span>Chronological History</span>
            </span>
          </div>
        </div>
      </section>

      {/* Product Boundary Disclaimer */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 text-amber-900 text-xs sm:text-sm flex items-start space-x-3">
          <HeartPulse className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Important Medical Boundary:</span> Symora is a digital health
            symptom-recording and monitoring application. It does not diagnose diseases, prescribe medication, or replace
            professional medical advice. Always consult a qualified healthcare provider regarding symptoms or medical conditions.
          </div>
        </div>
      </section>

      {/* Four Core Capabilities Section */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Designed for Simplicity and Reliability
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Everything you need to document, organize, and inspect your daily physical health observations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
              <Mic className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Local Voice Input</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Speak your symptoms naturally. Powered by the local SraVaani streaming model running directly on your machine.
            </p>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-xs text-brand-600 font-semibold">
              <span>Zero audio sent to third parties</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
              <LineChart className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Severity Patterns</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Track intensity on a validated 1 to 10 scale. Visualize 30-day severity trends and daily averages computed from real entries.
            </p>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-xs text-teal-600 font-semibold">
              <span>No synthetic zero-severity days</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Chronological Ledger</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Full chronological timeline of observations ordered from earliest to latest. Indexed by precise UTC timestamps.
            </p>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-xs text-indigo-600 font-semibold">
              <span>Ascending historical fidelity</span>
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Patient Privacy</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              You maintain total control. Review and edit any speech transcript before saving. Strict patient-specific database isolation.
            </p>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-xs text-amber-600 font-semibold">
              <span>Explicit user confirmation</span>
            </div>
          </div>
        </div>
      </section>

      {/* Four Main Pages Guide */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-400">
              Application Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2 mb-4">
              Four Core Workspaces
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mb-8 max-w-xl">
              Symora provides a structured, multi-page health environment backed by FastAPI and PostgreSQL/Supabase.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => onNavigate('dashboard')}
                className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-brand-500 cursor-pointer transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white group-hover:text-brand-400 transition-colors">
                    Dashboard
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-xs text-slate-400">
                  Patient statistics, recent entries, and 30-day severity trend charts.
                </p>
              </div>

              <div
                onClick={() => onNavigate('form')}
                className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-brand-500 cursor-pointer transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white group-hover:text-brand-400 transition-colors">
                    Symptom Form
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-xs text-slate-400">
                  Voice-to-text input, severity rating 1-10, and server timestamp generation.
                </p>
              </div>

              <div
                onClick={() => onNavigate('history')}
                className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-brand-500 cursor-pointer transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white group-hover:text-brand-400 transition-colors">
                    Symptom History
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-xs text-slate-400">
                  Complete chronological records ordered oldest-to-newest with filtering.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-300">
                    FastAPI + Supabase
                  </span>
                  <Layers className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-400">
                  Robust relational schema, parameterized queries, and Alembic migrations.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
