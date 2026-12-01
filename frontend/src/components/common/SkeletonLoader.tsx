import React from 'react';

interface SkeletonLoaderProps {
  lines?: number;
  type?: 'card' | 'table-row' | 'stat-grid' | 'text';
  className?: string;
  style?: React.CSSProperties;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  lines = 3,
  type = 'text',
  className = '',
  style,
}) => {
  if (type === 'stat-grid') {
    return (
      <div className={`skeleton-stat-grid ${className}`} style={style}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton-stat-card skeleton-pulse" />
        ))}
      </div>
    );
  }

  if (type === 'card') {
    return (
      <div className={`skeleton-card skeleton-pulse ${className}`} style={style}>
        <div className="skeleton-line skeleton-title" />
        <div className="skeleton-line skeleton-body" />
        <div className="skeleton-line skeleton-short" />
      </div>
    );
  }

  if (type === 'table-row') {
    return (
      <div className={`skeleton-table-wrapper ${className}`} style={style}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="skeleton-table-row skeleton-pulse">
            <div className="skeleton-cell" />
            <div className="skeleton-cell cell-wide" />
            <div className="skeleton-cell" />
            <div className="skeleton-cell cell-badge" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`skeleton-text-block ${className}`} style={style}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton-line skeleton-pulse"
          style={{ width: i === lines - 1 ? '60%' : '100%' }}
        />
      ))}
    </div>
  );
};
