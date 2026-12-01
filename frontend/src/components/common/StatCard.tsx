import React from 'react';
import { GlassCard } from './GlassCard';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  subtext?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  colorAccent?: 'indigo' | 'violet' | 'cyan' | 'amber' | 'emerald' | 'rose';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtext,
  trend,
  colorAccent = 'indigo',
}) => {
  return (
    <GlassCard hoverEffect className={`stat-glass-card accent-${colorAccent}`}>
      <div className="stat-card-inner">
        <div className={`stat-icon-wrapper bg-accent-${colorAccent}`}>
          {icon}
        </div>
        <div className="stat-content">
          <div className="stat-label">{label}</div>
          <div className="stat-value">{value}</div>
          {(subtext || trend) && (
            <div className="stat-footer">
              {trend && (
                <span className={`stat-trend ${trend.isPositive ? 'trend-up' : 'trend-down'}`}>
                  {trend.value}
                </span>
              )}
              {subtext && <span className="stat-subtext">{subtext}</span>}
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
};
