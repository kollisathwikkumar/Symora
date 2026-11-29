import React from 'react';
import { motion } from 'framer-motion';

export interface SymoraWordmarkProps {
  /**
   * Preset sizes:
   * 'hero': Extra large for landing page hero
   * 'large': Section headers
   * 'nav': Navbar size
   * 'footer': Footer size
   * 'inline': Standard body size
   */
  size?: 'hero' | 'large' | 'nav' | 'footer' | 'inline';
  /**
   * Additional custom CSS classes
   */
  className?: string;
  /**
   * Enable spring micro-interaction on mount & hover
   */
  animated?: boolean;
  /**
   * Whether to capitalize the first letter 'S' (default: false to match the geometric lowercase aesthetic of the moody logo)
   */
  capitalize?: boolean;
}

export const SymoraWordmark: React.FC<SymoraWordmarkProps> = ({
  size = 'hero',
  className = '',
  animated = true,
  capitalize = false,
}) => {
  const sizeClasses = {
    hero: 'text-6xl sm:text-7xl md:text-8xl lg:text-9xl tracking-tight',
    large: 'text-4xl sm:text-5xl md:text-6xl tracking-tight',
    nav: 'text-xl sm:text-2xl tracking-normal',
    footer: 'text-lg sm:text-xl tracking-normal',
    inline: 'text-base tracking-normal',
  }[size];

  const firstLetter = capitalize ? 'S' : 's';

  return (
    <span
      className={`font-brand font-bold inline-flex items-baseline select-none text-current ${sizeClasses} ${className}`}
      style={{ fontFamily: "'Comfortaa', 'Fredoka', 'Outfit', sans-serif" }}
      aria-label="Symora"
    >
      <span className="inline-block transition-transform duration-200 hover:scale-105 text-current">
        {firstLetter}
      </span>
      <span className="inline-block transition-transform duration-200 hover:scale-105 text-current">
        y
      </span>
      <span className="inline-block transition-transform duration-200 hover:scale-105 text-current">
        m
      </span>
      {animated ? (
        <motion.span
          className="inline-block origin-bottom cursor-pointer text-current"
          initial={{ y: 0 }}
          animate={{ y: '-0.24em' }}
          transition={{
            type: 'spring',
            stiffness: 280,
            damping: 18,
            delay: 0.35,
          }}
          whileHover={{
            y: '-0.34em',
            scale: 1.12,
            transition: { duration: 0.2 },
          }}
          style={{
            transform: 'translateY(-0.24em)',
            marginLeft: '0.015em',
            marginRight: '0.015em',
          }}
        >
          o
        </motion.span>
      ) : (
        <span
          className="inline-block origin-bottom text-current"
          style={{
            transform: 'translateY(-0.24em)',
            marginLeft: '0.015em',
            marginRight: '0.015em',
          }}
        >
          o
        </span>
      )}
      <span className="inline-block transition-transform duration-200 hover:scale-105 text-current">
        r
      </span>
      <span className="inline-block transition-transform duration-200 hover:scale-105 text-current">
        a
      </span>
    </span>
  );
};
