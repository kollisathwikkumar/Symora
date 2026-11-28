import React from 'react';

interface SeverityBadgeProps {
  severity: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  size = 'md',
  showLabel = true,
}) => {
  const getStyle = (sev: number) => {
    if (sev <= 3) {
      return {
        bg: 'bg-neutral-900',
        text: 'text-neutral-300',
        border: 'border-neutral-800',
        dot: 'bg-neutral-400',
        label: 'Mild',
      };
    } else if (sev <= 6) {
      return {
        bg: 'bg-neutral-800',
        text: 'text-white',
        border: 'border-neutral-700',
        dot: 'bg-neutral-300',
        label: 'Moderate',
      };
    } else if (sev <= 8) {
      return {
        bg: 'bg-neutral-800',
        text: 'text-white',
        border: 'border-neutral-600',
        dot: 'bg-white',
        label: 'Severe',
      };
    } else {
      return {
        bg: 'bg-white',
        text: 'text-black',
        border: 'border-white',
        dot: 'bg-black',
        label: 'Very Severe',
      };
    }
  };

  const style = getStyle(severity);

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center space-x-1.5 rounded-full border font-medium ${style.bg} ${style.text} ${style.border} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      <span>
        {severity} / 10{showLabel && ` (${style.label})`}
      </span>
    </span>
  );
};
