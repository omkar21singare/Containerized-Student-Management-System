import React from 'react';

export type BackgroundVariant = 'login' | 'student' | 'teacher' | 'admin' | 'default';

interface AnimatedBackgroundProps {
  variant?: BackgroundVariant;
  className?: string;
}

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({
  variant = 'default',
  className = '',
}) => {
  return (
    <div
      className={`animated-bg-root variant-${variant} ${className}`}
      aria-hidden="true"
    >
      <div className="bg-canvas" />
      <div className="gradient-orb orb-1" />
      <div className="gradient-orb orb-2" />
      <div className="gradient-orb orb-3" />
      <div className="gradient-orb orb-4" />
      <div className="ambient-mesh" />
    </div>
  );
};
