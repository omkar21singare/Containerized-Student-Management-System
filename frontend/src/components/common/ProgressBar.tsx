import React from 'react';

interface ProgressBarProps {
  value: number; // 0 to 100
  max?: number;
  label?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'auto' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  showPercentage = true,
  size = 'md',
  variant = 'auto',
  className = '',
}) => {
  const percentage = Math.min(Math.max(Math.round((value / max) * 100), 0), 100);

  // Auto color coding for attendance / academic marks: >=75 green, >=60 yellow, <60 red
  let resolvedVariant = variant;
  if (variant === 'auto') {
    if (percentage >= 75) resolvedVariant = 'success';
    else if (percentage >= 60) resolvedVariant = 'warning';
    else resolvedVariant = 'danger';
  }

  return (
    <div className={`progress-bar-wrapper ${className}`}>
      {(label || showPercentage) && (
        <div className="progress-header">
          {label && <span className="progress-label">{label}</span>}
          {showPercentage && <span className={`progress-percentage color-${resolvedVariant}`}>{percentage}%</span>}
        </div>
      )}
      <div className={`progress-track size-${size}`}>
        <div
          className={`progress-fill bg-${resolvedVariant}`}
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        />
      </div>
    </div>
  );
};
