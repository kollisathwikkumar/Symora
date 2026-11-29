import React from 'react';
import { motion, MotionValue } from 'framer-motion';

export interface HeroAnimatedBlueGradientProps {
  opacity?: MotionValue<number>;
  className?: string;
}

export const HeroAnimatedBlueGradient: React.FC<HeroAnimatedBlueGradientProps> = ({
  opacity,
  className = '',
}) => {
  return (
    <motion.div
      style={opacity ? { opacity } : undefined}
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 ${className}`}
      aria-hidden="true"
    >
      {/* 1. Base Ambient Radial Gradient Wash */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% 50%, rgba(2, 132, 199, 0.28) 0%, rgba(14, 165, 233, 0.16) 30%, rgba(30, 58, 138, 0.1) 55%, transparent 75%)',
        }}
      />

      {/* 2. Rotating Conic Mesh Sheen */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] sm:w-[950px] sm:h-[950px] rounded-full opacity-65 mix-blend-screen blur-[90px] sm:blur-[120px]"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, rgba(56, 189, 248, 0.24) 0deg, rgba(3, 105, 161, 0.08) 90deg, rgba(37, 99, 235, 0.28) 180deg, rgba(14, 165, 233, 0.12) 270deg, rgba(56, 189, 248, 0.24) 360deg)',
        }}
      />

      {/* 3. Central Luminous Breathing Orb (Backlit Core) */}
      <motion.div
        animate={{
          scale: [1, 1.22, 0.94, 1],
          opacity: [0.7, 0.95, 0.65, 0.7],
        }}
        transition={{
          duration: 7.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[300px] sm:w-[560px] sm:h-[420px] rounded-full blur-[80px] sm:blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, rgba(2, 132, 199, 0.3) 42%, rgba(29, 78, 216, 0.14) 70%, transparent 100%)',
        }}
      />

      {/* 4. Secondary Drifting Orb (Cyan / Sky Flow) */}
      <motion.div
        animate={{
          x: [-40, 50, -25, -40],
          y: [-25, 35, -20, -25],
          scale: [0.92, 1.18, 0.98, 0.92],
        }}
        transition={{
          duration: 11,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[42%] left-[45%] -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] rounded-full blur-[90px] sm:blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(14, 165, 233, 0.36) 0%, rgba(3, 105, 161, 0.2) 50%, transparent 80%)',
        }}
      />

      {/* 5. Counter-Drifting Deep Royal Blue Orb */}
      <motion.div
        animate={{
          x: [45, -45, 30, 45],
          y: [30, -35, 15, 30],
          scale: [1.14, 0.92, 1.08, 1.14],
        }}
        transition={{
          duration: 13,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[52%] left-[55%] -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[500px] sm:h-[500px] rounded-full blur-[95px] sm:blur-[125px]"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.34) 0%, rgba(29, 78, 216, 0.18) 55%, transparent 80%)',
        }}
      />

      {/* 6. Soft Vignette to guarantee 100% seamless feathering into black */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          background:
            'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.5) 75%, #000000 100%)',
        }}
      />
    </motion.div>
  );
};
