"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";

export interface FloatingPathsBackgroundProps {
  position?: number;
  className?: string;
  children?: React.ReactNode;
  fixed?: boolean;
}

export function FloatingPathsBackground({
  className,
  children,
  fixed = true,
}: FloatingPathsBackgroundProps) {
  // Generate 28 balanced, organic contour waves spanning the entire 1440x900 viewport
  const paths = useMemo(() => {
    const list: Array<{
      id: string;
      d: string;
      width: number;
      opacity: number;
      delay: number;
      duration: number;
      dashArray: string;
    }> = [];

    // Upper & Middle flowing wave band (14 paths)
    for (let i = 0; i < 14; i++) {
      const y1 = 40 + i * 48;
      const y2 = 240 + i * 42;
      const cp1x = 360 + i * 18;
      const cp1y = y1 + 160 + (i % 3) * 15;
      const cp2x = 920 - i * 16;
      const cp2y = y2 - 140 - (i % 4) * 15;

      list.push({
        id: `u-${i}`,
        d: `M -80 ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, 1520 ${y2}`,
        width: 1.2 + (i % 4) * 0.25,
        opacity: 0.35 + (i % 5) * 0.05,
        delay: (i * 0.4) % 4,
        duration: 18 + (i % 4) * 3,
        dashArray: `${140 + i * 20} ${70 + i * 15}`,
      });
    }

    // Lower flowing wave band (14 paths)
    for (let i = 0; i < 14; i++) {
      const y1 = 380 + i * 42;
      const y2 = 600 + i * 36;
      const cp1x = 460 - i * 14;
      const cp1y = y1 + 140 - (i % 3) * 15;
      const cp2x = 980 + i * 18;
      const cp2y = y2 - 120 + (i % 4) * 15;

      list.push({
        id: `l-${i}`,
        d: `M -80 ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, 1520 ${y2}`,
        width: 1.1 + (i % 4) * 0.25,
        opacity: 0.30 + (i % 5) * 0.05,
        delay: (i * 0.5 + 2) % 5,
        duration: 20 + (i % 4) * 3,
        dashArray: `${160 + i * 18} ${80 + i * 12}`,
      });
    }

    return list;
  }, []);

  return (
    <div className={cn("w-full relative bg-black text-white", className)}>
      {/* 
        Monochrome Black & White GPU Composited Background:
        - Pure white contour waves on deep black
        - Pure CSS animations on compositor thread
      */}
      <div
        className={cn(
          fixed ? "fixed inset-0" : "absolute inset-0",
          "pointer-events-none z-0 overflow-hidden bg-black"
        )}
      >
        <svg
          className="w-full h-full"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          style={{ willChange: "transform" }}
        >
          <defs>
            <linearGradient id="symoraContourWhite" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.90" />
              <stop offset="50%" stopColor="#d4d4d8" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="symoraContourSilver" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#71717a" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#a1a1aa" stopOpacity="0.70" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.90" />
            </linearGradient>
            <style>{`
              @keyframes pathFlowAnim {
                0% {
                  stroke-dashoffset: 0;
                }
                100% {
                  stroke-dashoffset: -1200;
                }
              }
              @keyframes gentleLatticeDrift {
                0%, 100% {
                  transform: translateY(0px);
                }
                50% {
                  transform: translateY(-10px);
                }
              }
              .contour-path-flow {
                animation: pathFlowAnim linear infinite;
              }
              .contour-group-drift {
                animation: gentleLatticeDrift 14s ease-in-out infinite;
                transform-origin: center;
              }
            `}</style>
          </defs>

          <g className="contour-group-drift">
            {paths.map((p, idx) => (
              <path
                key={p.id}
                d={p.d}
                stroke={idx % 2 === 0 ? "url(#symoraContourWhite)" : "url(#symoraContourSilver)"}
                strokeWidth={p.width}
                strokeOpacity={p.opacity}
                strokeDasharray={p.dashArray}
                strokeLinecap="round"
                className="contour-path-flow"
                style={{
                  animationDuration: `${p.duration}s`,
                  animationDelay: `-${p.delay}s`,
                }}
              />
            ))}
          </g>
        </svg>
      </div>

      {/* Foreground Content */}
      {children && <div className="relative z-10 w-full">{children}</div>}
    </div>
  );
}

export default FloatingPathsBackground;
