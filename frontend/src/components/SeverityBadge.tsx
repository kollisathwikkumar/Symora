import React from 'react';

interface SeverityBadgeProps {
  severity: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center space-x-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-950 font-mono font-medium text-neutral-700 dark:text-neutral-300 transition-colors ${sizeClasses[size]}`}
    >
      <span className="text-neutral-500 font-sans text-[10px] uppercase tracking-wider">Sev</span>
      <span className="text-neutral-950 dark:text-white font-bold">{severity}</span>
      <span className="text-neutral-400 dark:text-neutral-600">/</span>
      <span className="text-neutral-500">10</span>
    </span>
  );
};
