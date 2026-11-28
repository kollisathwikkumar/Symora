import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { Patient } from '../types';
import { SymoraWordmark } from './SymoraWordmark';
import { ThemeToggle } from './ThemeToggle';

export interface NavbarProps {
  currentPage: 'landing' | 'dashboard' | 'form' | 'history';
  onNavigate: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
  backendOnline?: boolean | null;
  selectedPatientId?: string;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  onRefreshPatients?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  backendOnline,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const heroThreshold = window.innerHeight * 0.75;
      setScrolledPastHero(window.scrollY > heroThreshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems: Array<{ id: 'landing' | 'dashboard' | 'form' | 'history'; label: string }> = [
    { id: 'landing', label: 'Overview' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'form', label: 'Symptom Tracker' },
    { id: 'history', label: 'History' },
  ];

  const toggleMenu = () => setIsOpen(!isOpen);
  const isHiddenOnLanding = currentPage === 'landing' && !scrolledPastHero;

  return (
    <header
      className={`fixed top-5 left-0 right-0 z-50 flex justify-center w-full px-4 transition-all duration-300 ease-out pointer-events-none ${
        isHiddenOnLanding
          ? 'opacity-0 -translate-y-12'
          : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Compact, floating pill with light & dark mode support */}
      <div className="inline-flex items-center gap-4 sm:gap-6 px-4 sm:px-5 py-2.5 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-xl border border-neutral-200 dark:border-neutral-800 rounded-full shadow-lg dark:shadow-2xl relative z-10 pointer-events-auto transition-colors duration-200">
        
        {/* Left Side: Logo Button */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center cursor-pointer p-0.5 rounded-full focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-white"
          title="Symora Home"
          aria-label="Symora Home"
        >
          <motion.div
            className="w-7 h-7 flex items-center justify-center"
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            whileHover={{ rotate: 12, scale: 1.1 }}
            transition={{ duration: 0.3 }}
          >
            <img
              src="/logo.png"
              alt="Symora Logo"
              className="w-6 h-6 object-contain dark:filter dark:invert drop-shadow-sm dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.4)] transition-all"
            />
          </motion.div>
        </button>

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden md:flex items-center space-x-6 lg:space-x-7" aria-label="Main Navigation">
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                whileHover={{ scale: 1.05 }}
              >
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`text-sm tracking-tight transition-all duration-200 font-medium ${
                    isActive
                      ? 'text-neutral-950 dark:text-white font-bold drop-shadow-sm dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]'
                      : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </button>
              </motion.div>
            );
          })}
        </nav>

        {/* Backend Status Indicator */}
        {backendOnline !== null && backendOnline !== undefined && (
          <div
            className="hidden sm:flex items-center space-x-1.5 pl-1 text-[11px] font-medium"
            title={backendOnline ? 'Backend service online' : 'Backend service unreachable'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className="text-neutral-500 dark:text-neutral-400 text-[10px]">
              {backendOnline ? 'Live' : 'Offline'}
            </span>
          </div>
        )}

        {/* Theme Toggle Button */}
        <div className="flex items-center pl-0.5">
          <ThemeToggle size="sm" />
        </div>

        {/* Mobile Menu Button */}
        <motion.button
          className="md:hidden flex items-center p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white focus:outline-none"
          onClick={toggleMenu}
          whileTap={{ scale: 0.9 }}
          aria-label="Toggle navigation menu"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </div>

      {/* Mobile Menu Drawer Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 bg-white/95 dark:bg-black/95 backdrop-blur-2xl z-50 pt-20 px-6 md:hidden pointer-events-auto flex flex-col justify-start text-neutral-900 dark:text-white transition-colors duration-200"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="flex items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  onNavigate('landing');
                  setIsOpen(false);
                }}
                className="flex items-center space-x-3 cursor-pointer text-left focus:outline-none"
                aria-label="Symora Home"
              >
                <img src="/logo.png" alt="Symora Logo" className="w-8 h-8 object-contain dark:filter dark:invert" />
                <SymoraWordmark size="nav" animated={false} />
              </button>
              <div className="flex items-center space-x-2">
                <ThemeToggle size="md" />
                <motion.button
                  className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white"
                  onClick={toggleMenu}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Close navigation menu"
                >
                  <X className="h-6 w-6" />
                </motion.button>
              </div>
            </div>

            <div className="flex flex-col space-y-5 pt-8">
              {navItems.map((item, i) => {
                const isActive = currentPage === item.id;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 + 0.1 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <button
                      type="button"
                      className={`text-lg font-semibold tracking-tight text-left w-full py-2 transition-colors ${
                        isActive
                          ? 'text-neutral-950 dark:text-white font-bold'
                          : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                      }`}
                      onClick={() => {
                        onNavigate(item.id);
                        setIsOpen(false);
                      }}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      {item.label}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
