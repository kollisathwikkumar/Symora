import React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ChevronDown,
  BarChart3,
  Cpu,
  ShieldCheck,
  Activity
} from 'lucide-react';
import { GradientWave } from '@/components/ui/gradient-wave';
import { FloatingPathsBackground } from '@/components/ui/floating-paths';
import { AlqemistHowItWorks } from '@/components/ui/alqemist-how-it-works';
import { LiquidMetalButton } from '@/components/ui/liquid-metal-button';
import { Button } from '@/components/ui/button';
import { SymoraWordmark } from '@/components/SymoraWordmark';

export interface AboutPageProps {
  onNavigate?: (page: 'landing' | 'dashboard' | 'form' | 'history') => void;
}

export const LandingPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { scrollY } = useScroll();

  // Smooth compositor-driven parallax & fade-out for hero elements as user scrolls up
  const heroContentOpacity = useTransform(scrollY, [0, 380], [1, 0]);
  const heroContentY = useTransform(scrollY, [0, 380], [0, -50]);
  const heroContentScale = useTransform(scrollY, [0, 380], [1, 0.94]);
  const scrollIndicatorOpacity = useTransform(scrollY, [0, 160], [1, 0]);

  const handleScrollDown = () => {
    const el = document.getElementById('ecosystem-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-black text-white overflow-x-hidden font-outfit">
      
      {/* ---------------- 1. STARTING HERO SECTION: BLACK/WHITE GRADIENT WAVE ---------------- */}
      <section className="relative z-20 h-screen min-h-screen w-full flex flex-col justify-center items-center text-center px-6 overflow-hidden bg-black">
        {/* WebGL Gradient Wave with Black & White Monochromatic Palette */}
        <GradientWave
          colors={["#000000", "#121212", "#262626", "#404040", "#737373", "#ffffff"]}
          deform={{ incline: 0.35, noiseAmp: 240, noiseFlow: 3.5 }}
          shadowPower={1.8}
          className="opacity-95"
        />

        {/* Center Content: Logo and "Symora" with clean scroll parallax fade */}
        <motion.div
          style={{
            opacity: heroContentOpacity,
            y: heroContentY,
            scale: heroContentScale,
          }}
          className="relative z-10 flex flex-col items-center justify-center space-y-6 will-change-transform"
        >
          {/* Logo with inverted monochrome filter */}
          <motion.img
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            src="/logo.png"
            alt="Symora Logo"
            className="w-28 h-28 sm:w-36 sm:h-36 object-contain filter invert drop-shadow-[0_0_35px_rgba(255,255,255,0.45)] transition-transform duration-500 hover:scale-105"
          />

          {/* Brand Wordmark styled after the geometric staggered placement in moody */}
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="drop-shadow-[0_4px_35px_rgba(255,255,255,0.45)] text-white flex justify-center items-center"
          >
            <SymoraWordmark size="hero" animated={true} />
          </motion.h1>
        </motion.div>

        {/* Minimal Scroll Down Trigger (fades as user initiates scroll) */}
        <motion.div
          style={{ opacity: scrollIndicatorOpacity }}
          className="absolute bottom-10 left-0 right-0 z-10 flex justify-center pointer-events-auto"
        >
          <button
            onClick={handleScrollDown}
            className="group flex flex-col items-center text-neutral-400 hover:text-white transition-colors duration-300 focus:outline-none"
            aria-label="Scroll down to explore how Symora works"
          >
            <span className="text-xs font-bold tracking-widest uppercase mb-1 opacity-80 group-hover:opacity-100 transition-opacity">
              Scroll to explore
            </span>
            <ChevronDown className="w-5 h-5 text-white animate-bounce" />
          </button>
        </motion.div>
      </section>

      {/* ---------------- 2. SCROLLED CONTENT: FLOATING PATHS WITH CLEAN REVEAL ---------------- */}
      <FloatingPathsBackground
        fixed={true}
        className="relative z-10 w-full min-h-screen bg-transparent text-white border-t border-neutral-900"
      >
        <div id="ecosystem-section">
          
          {/* Ecosystem Overview Section: Cinematic staggered reveal */}
          <section className="py-20 md:py-28 px-6 max-w-6xl mx-auto">
            {/* Top Pill Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full border border-neutral-800 bg-neutral-950/80 text-xs font-semibold tracking-wider text-neutral-300 mb-8 shadow-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span>Clinical Telemetry & Voice Architecture</span>
            </motion.div>

            <div className="grid gap-10 md:grid-cols-2 md:gap-16 items-start">
              <div>
                <motion.h2
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-[1.15] tracking-tight"
                >
                  Accurate Health Documentation <br />
                  <span className="text-white">Made Effortless.</span>
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-5 text-neutral-400 font-semibold text-lg sm:text-xl leading-relaxed"
                >
                  The Symora ecosystem connects on-device voice capture, calibrated severity quantification, and chronological records.
                </motion.p>
              </div>

              <div className="space-y-6 text-neutral-300 text-base md:text-lg leading-relaxed">
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="font-medium"
                >
                  When dealing with health symptoms, patients frequently forget when discomfort began, how intense it was, or how it fluctuated day to day.
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="text-neutral-400 text-sm md:text-base leading-relaxed"
                >
                  Symora solves this by providing an on-device voice workflow to record observations in seconds, standardize severity on a calibrated 1 to 10 scale, and build an ascending chronological timeline you can inspect with your physician.
                </motion.p>
                
                {/* Action Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="pt-2 flex flex-wrap items-center gap-4"
                >
                  <LiquidMetalButton
                    label="Record Symptom"
                    onClick={() => onNavigate?.('form')}
                  />
                  <Button
                    variant="outline"
                    onClick={() => onNavigate?.('dashboard')}
                    className="rounded-full border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800 font-semibold text-sm h-[46px] px-6 shadow-sm"
                  >
                    <BarChart3 className="w-4 h-4 mr-2 text-white" />
                    <span>View Dashboard</span>
                  </Button>
                </motion.div>
              </div>
            </div>

            {/* Live Telemetry Feature Strip (3 Pillars) */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 border-t border-neutral-900"
            >
              <div className="flex items-center space-x-3.5 p-4 rounded-xl bg-neutral-950/70 border border-neutral-800/80 shadow-sm hover:border-neutral-700 transition-colors">
                <div className="p-2.5 rounded-lg bg-neutral-900 text-white shrink-0">
                  <Cpu className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase tracking-wider">
                    16kHz Client Audio
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">
                    Zero raw audio transmitted to external cloud
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3.5 p-4 rounded-xl bg-neutral-950/70 border border-neutral-800/80 shadow-sm hover:border-neutral-700 transition-colors">
                <div className="p-2.5 rounded-lg bg-neutral-900 text-white shrink-0">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase tracking-wider">
                    1–10 Severity Matrix
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">
                    Calibrated objective baseline quantification
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3.5 p-4 rounded-xl bg-neutral-950/70 border border-neutral-800/80 shadow-sm hover:border-neutral-700 transition-colors">
                <div className="p-2.5 rounded-lg bg-neutral-900 text-white shrink-0">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase tracking-wider">
                    Ascending UTC Ledger
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">
                    Eliminates retrospective patient recall bias
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* ---------------- 3. HOW SYMORA WORKS SECTION ---------------- */}
          <section className="w-full bg-transparent border-t border-neutral-900">
            <AlqemistHowItWorks />
          </section>

          {/* ---------------- 4. CLEAR-CUT PRACTICAL VALUE SECTION (SOLID CRUST CARDS) ---------------- */}
          <section className="py-20 md:py-28 px-6 max-w-6xl mx-auto border-t border-neutral-900">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl mb-14 space-y-3"
            >
              <span className="rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-xs font-semibold tracking-wider text-neutral-300 inline-block">
                Longitudinal Impact
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                Clinical Utility for Patients & Doctors
              </h3>
              <p className="text-neutral-400 text-base sm:text-lg font-medium">
                Eliminating vague recollections with structured, chronological evidence.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Box 1: Patient Consultation Utility */}
              <motion.article
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="rounded-xl border border-neutral-800 bg-neutral-900/90 p-6 shadow-sm hover:border-neutral-700 transition-colors duration-200 flex flex-col justify-between"
              >
                <div>
                  <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-black inline-block">
                    Patient Utility
                  </span>
                  <h4 className="mt-5 text-xl font-bold text-white tracking-tight">
                    Ending the Guesswork at Every Doctor Visit
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400 font-medium">
                    When a physician asks when your symptoms began and how severe they felt, memory is frequently biased and imprecise. Symora gives you an exact chronological log of dates, severity scores, and notes captured in the moment.
                  </p>
                </div>
              </motion.article>

              {/* Box 2: Clinician Progression Telemetry */}
              <motion.article
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="rounded-xl border border-neutral-800 bg-neutral-900/90 p-6 shadow-sm hover:border-neutral-700 transition-colors duration-200 flex flex-col justify-between"
              >
                <div>
                  <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-black inline-block">
                    Clinical Telemetry
                  </span>
                  <h4 className="mt-5 text-xl font-bold text-white tracking-tight">
                    Continuous Progression Trends Over Snapshots
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400 font-medium">
                    A 15-minute appointment only captures how a patient feels at that single moment. Symora delivers longitudinal telemetry—computing rolling 30-day averages and recovery trajectories to measure whether a treatment is working.
                  </p>
                </div>
              </motion.article>

              {/* Box 3: Privacy & Zero-Cloud Architecture */}
              <motion.article
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="rounded-xl border border-neutral-800 bg-neutral-900/90 p-6 shadow-sm hover:border-neutral-700 transition-colors duration-200 flex flex-col justify-between"
              >
                <div>
                  <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-black inline-block">
                    Zero-Cloud Privacy
                  </span>
                  <h4 className="mt-5 text-xl font-bold text-white tracking-tight">
                    Local SraVaani Engine with Zero Cloud Audio
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400 font-medium">
                    Health observations are personal and private. Audio processing executes entirely within your browser via the local SraVaani speech model. No audio streams are ever transmitted to third-party ad brokers or external cloud APIs.
                  </p>
                </div>
              </motion.article>

            </div>
          </section>

        </div>
      </FloatingPathsBackground>

    </div>
  );
};

export default LandingPage;
