// Built using Hyperiux Vault: https://vault.hyperiux.com
"use client";

import {
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function useGSAP(
  callback: () => void | (() => void),
  options?: {
    dependencies?: unknown[];
    scope?: { current: Element | null } | Element | null;
  }
) {
  const deps = options?.dependencies ?? [];
  const scope = options?.scope;
  const ctxRef = useRef<gsap.Context | null>(null);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    const el =
      scope && typeof scope === "object" && "current" in scope
        ? scope.current
        : (scope as Element | null);
    ctxRef.current = gsap.context(() => {}, el ?? undefined);
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = undefined;
      ctxRef.current?.revert();
      ctxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!ctxRef.current) return;
    cleanupRef.current?.();
    const ret = ctxRef.current.add(callback);
    cleanupRef.current = typeof ret === "function" ? ret : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type JourneyItem = {
  id: string;
  step: string;
  title: string;
  content: string;
};

export type TimelineProps = {
  title?: string;
  periodLabel?: string;
  textColor?: string;
  mutedTextColor?: string;
  activeColor?: string;
  backgroundColor?: string;
  imageUrl?: string;
  imageAlt?: string;
  duration?: number;
  scrollDuration?: number;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQueryList.addEventListener("change", callback);
  return () => mediaQueryList.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function getServerReducedMotionSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
}

const topJourneyData: JourneyItem[] = [
  {
    id: "step-1",
    step: "Step 01",
    title: "Voice Ingestion",
    content: "Describe symptoms naturally in ordinary words; on-device SraVaani transcribes audio at 16kHz with 0ms network latency.",
  },
  {
    id: "step-2",
    step: "Step 02",
    title: "Calibrated Severity",
    content: "Quantify subjective discomfort on a calibrated 1 to 10 scale (Mild 1–3, Moderate 4–6, Severe 7–10).",
  },
  {
    id: "step-3",
    step: "Step 03",
    title: "Chronological Ledger",
    content: "Entries are permanently recorded with microsecond UTC timestamps in strictly ascending historical order.",
  },
  {
    id: "step-4",
    step: "Step 04",
    title: "Longitudinal Trends",
    content: "Rolling 30-day moving averages highlight flare-up peaks and recovery curves ready for physician review.",
  },
];

const bottomJourneyData: JourneyItem[] = [
  {
    id: "foundation-1",
    step: "Privacy",
    title: "100% On-Device",
    content: "Audio streams never leave the client; zero raw voice data transmitted to external cloud servers or ad brokers.",
  },
  {
    id: "foundation-2",
    step: "Isolation",
    title: "Data Segregation",
    content: "Patient-segregated relational partitions in Supabase guarantee strict clinical confidentiality.",
  },
  {
    id: "foundation-3",
    step: "Clarity",
    title: "Zero Recall Bias",
    content: "Eradicates hazy patient memory during visits with concrete, timestamped symptom evidence.",
  },
];

export default function Timeline({
  title = "How Symora Works",
  periodLabel = "From Spoken Words to Structured Clinical Telemetry",
  textColor = "#0f172a",
  activeColor = "#0284c7",
  backgroundColor = "#ffffff",
  imageUrl = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
  imageAlt = "Clinical health telemetry documentation",
}: TimelineProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const wholeSliderRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const sectionStyle: CSSProperties = {
    color: textColor,
    backgroundColor,
  };
  const activeStyle: CSSProperties = {
    backgroundColor: activeColor,
  };

  useGSAP(() => {
    const section = sectionRef.current;
    const slider = wholeSliderRef.current;

    if (!section || !slider) return;

    if (reducedMotion) {
      gsap.set(".journey-line", { width: "100%" });
      return;
    }

    const isMobile = window.innerWidth < 768;
    // Calculate slide percentage so all 4 steps glide through without vanishing
    const slidePercent = isMobile ? -75 : -48;

    // Main horizontal sliding animation
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
      },
    });

    tl.to(slider, {
      xPercent: slidePercent,
      ease: "none",
    });

    // Fill the horizontal connecting line as you scroll
    tl.to(
      ".journey-progress-line",
      {
        width: "100%",
        ease: "none",
      },
      0
    );

    // Pulse highlight active milestones as they reach the viewport center
    [...topJourneyData, ...bottomJourneyData].forEach((item, index) => {
      const isTop = topJourneyData.some((t) => t.id === item.id);
      const dotSelector = `.jd-${item.id}`;
      const stemSelector = `.jl-${item.id}`;
      const cardSelector = `.card-${item.id}`;

      // Smooth highlight timeline synced to scroll
      const stepStart = 0.05 + index * 0.12;
      const stepDuration = 0.2;

      tl.to(
        [dotSelector, stemSelector],
        {
          backgroundColor: activeColor,
          scale: 1.15,
          duration: stepDuration,
          ease: "power2.out",
        },
        stepStart
      ).to(
        cardSelector,
        {
          opacity: 1,
          y: isTop ? -4 : 4,
          duration: stepDuration,
          ease: "power2.out",
        },
        stepStart
      );
    });

    const handleResize = () => {
      ScrollTrigger.refresh();
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, { dependencies: [reducedMotion], scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="h-[220vh] max-[768px]:h-[300vh] w-full relative bg-white"
      style={sectionStyle}
    >
      {/* Pinned Sticky Stage - Stays fixed while horizontal track slides */}
      <div className="h-screen w-full sticky top-0 flex items-center overflow-hidden">
        <div
          ref={wholeSliderRef}
          className="flex h-[36vw] items-center gap-[4vw] px-[5vw] max-[768px]:h-[80vh] max-[768px]:w-[500vw] max-[768px]:px-[6vw] will-change-transform"
          style={{ width: "195vw" }}
        >
          {/* Visual Clinical Workspace Card */}
          <div className="h-full w-[24vw] overflow-hidden rounded-3xl max-[768px]:h-[60vw] max-[768px]:w-[80vw] shadow-xl border border-slate-200 shrink-0 bg-slate-100">
            <img
              src={imageUrl}
              alt={imageAlt}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Connected Timeline Track Container */}
          <div className="relative h-full flex-1 min-w-[155vw]">
            
            {/* Continuous Horizontal Timeline Connecting Rail */}
            <div className="w-full absolute left-0 top-[49%] -translate-y-1/2 flex items-center h-fit z-0">
              <div
                className="h-[0.9vw] w-[0.9vw] max-[768px]:h-[2vw] max-[768px]:w-[2vw] rounded-full shrink-0 shadow-sm"
                style={activeStyle}
              />
              <div className="h-[2px] w-full bg-neutral-800 relative overflow-hidden">
                <div
                  className="h-full journey-progress-line bg-white rounded-full"
                  style={{ width: "15%" }}
                />
              </div>
              <div
                className="h-[0.9vw] w-[0.9vw] max-[768px]:h-[2vw] max-[768px]:w-[2vw] rounded-full shrink-0 shadow-sm"
                style={activeStyle}
              />
            </div>

            {/* Top Half: 4 Clinical Progression Steps */}
            <div className="flex h-1/2 w-full items-end justify-start gap-[1vw] pb-[1vw]">
              
              {/* Title Pillar */}
              <div className="h-full w-[20vw] pt-[1vw] shrink-0 flex flex-col justify-end">
                <span className="text-[0.9vw] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Workflow Architecture
                </span>
                <h2 className="text-[2.6vw] font-black leading-[1.0] text-white tracking-tight">
                  {title}
                </h2>
              </div>

              {/* 4 Top Steps (Clearly visible with no invisible opacity masking) */}
              <div className="flex h-full gap-x-[5vw] ml-[3vw]">
                {topJourneyData.map((item) => (
                  <div
                    key={`top-${item.id}`}
                    className={`relative h-full w-[24vw] px-[1.5vw] flex flex-col justify-end shrink-0 card-${item.id} transition-transform duration-300`}
                  >
                    {/* Vertical Stem Line & Dot */}
                    <div className="w-full absolute left-0 bottom-0 top-0 h-full pointer-events-none">
                      <div
                        className={`size-[1vw] max-[768px]:size-[2.5vw] -translate-x-1/2 relative aspect-square rounded-full bg-white jd-${item.id} shadow-sm`}
                      />
                      <div
                        className={`h-[92%] w-[2px] origin-bottom rounded-full bg-neutral-400 jl-${item.id}`}
                      />
                    </div>

                    {/* Step Card Content */}
                    <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-sm mb-2 backdrop-blur-sm text-white">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[0.85vw] font-mono font-bold text-white">
                          {item.step}
                        </span>
                        <span className="text-[0.8vw] font-semibold text-neutral-400">
                          Milestone
                        </span>
                      </div>
                      <h4 className="text-[1.3vw] font-extrabold text-white tracking-tight leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-[0.9vw] text-neutral-400 font-medium leading-relaxed mt-1.5">
                        {item.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Half: 3 Architectural Foundations */}
            <div className="h-1/2 flex items-start justify-start w-full pt-[1vw]">
              
              {/* Period Label Pillar */}
              <div className="w-[20vw] pt-[1vw] shrink-0">
                <span className="text-[0.85vw] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Foundation
                </span>
                <p className="text-[1.1vw] font-bold text-neutral-300 leading-snug">
                  {periodLabel}
                </p>
              </div>

              {/* 3 Bottom Pillars (Clearly visible and connected) */}
              <div className="flex h-full gap-x-[7vw] ml-[3vw]">
                {bottomJourneyData.map((item) => (
                  <div
                    key={`bottom-${item.id}`}
                    className={`relative h-full w-[24vw] px-[1.5vw] shrink-0 card-${item.id} transition-transform duration-300`}
                  >
                    {/* Vertical Stem Line & Dot */}
                    <div className="w-full absolute left-0 top-0 h-full pointer-events-none">
                      <div
                        className={`h-[92%] origin-top w-[2px] rounded-full bg-neutral-400 jl-${item.id}`}
                      />
                      <div
                        className={`size-[1vw] max-[768px]:size-[2.5vw] -translate-x-1/2 relative aspect-square rounded-full bg-white jd-${item.id} shadow-sm`}
                      />
                    </div>

                    {/* Pillar Card Content */}
                    <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-sm mt-2 text-white">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[0.85vw] font-mono font-bold text-white">
                          {item.step}
                        </span>
                        <span className="text-[0.8vw] font-semibold text-neutral-400">
                          Architecture
                        </span>
                      </div>
                      <h4 className="text-[1.3vw] font-extrabold text-white tracking-tight leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-[0.9vw] text-slate-600 font-medium leading-relaxed mt-1.5">
                        {item.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}

export { Timeline };
