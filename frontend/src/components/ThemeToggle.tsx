import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  size = 'md',
}) => {
  const { theme, toggleTheme, isDark } = useTheme();

  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const buttonPadding = size === 'sm' ? 'p-1.5' : 'p-2';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      className={`rounded-full border transition-all duration-200 flex items-center justify-center focus:outline-none focus:ring-1 focus:ring-neutral-400 dark:focus:ring-white ${buttonPadding} ${
        isDark
          ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 hover:text-black border-neutral-300 shadow-xs'
      } ${className}`}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <motion.div
        key={theme}
        initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
        transition={{ duration: 0.2 }}
      >
        {isDark ? (
          <Sun className={`${iconSize} text-amber-300 drop-shadow-[0_0_6px_rgba(252,211,77,0.5)]`} />
        ) : (
          <Moon className={`${iconSize} text-neutral-700`} />
        )}
      </motion.div>
    </motion.button>
  );
};
