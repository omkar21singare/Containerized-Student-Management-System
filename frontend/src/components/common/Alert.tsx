import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export type AlertType = 'info' | 'success' | 'warning' | 'danger';

interface AlertProps {
  type?: AlertType;
  title?: string;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  type = 'info',
  title,
  children,
  onClose,
  className = '',
}) => {
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} className="alert-icon-svg" />;
      case 'warning':
        return <AlertTriangle size={18} className="alert-icon-svg" />;
      case 'danger':
        return <AlertCircle size={18} className="alert-icon-svg" />;
      default:
        return <Info size={18} className="alert-icon-svg" />;
    }
  };

  return (
    <div className={`glass-alert alert-${type} ${className}`} role="alert">
      <div className="alert-icon">{getIcon()}</div>
      <div className="alert-body">
        {title && <h4 className="alert-title">{title}</h4>}
        <div className="alert-message">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="alert-close-btn"
          aria-label="Dismiss notification"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};
