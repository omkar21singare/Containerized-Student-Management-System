import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: Array<'admin' | 'teacher' | 'student'>;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <Loader2 size={36} color="var(--primary)" className="animate-spin" />
        <p style={{ color: 'var(--text-muted)' }}>Verifying credentials and security session...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role authorization
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const authorizedPath = `/${user.role}`;

    return (
      <div style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '540px', margin: '0 auto' }}>
        <div
          style={{
            display: 'inline-flex',
            padding: '1rem',
            borderRadius: '50%',
            backgroundColor: 'rgba(244, 63, 94, 0.16)',
            border: '1px solid rgba(244, 63, 94, 0.35)',
            color: '#fda4af',
            marginBottom: '1.25rem',
          }}
        >
          <ShieldAlert size={48} />
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>403 - Access Forbidden</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          Your account is registered as <strong>{user.role.toUpperCase()}</strong>. You do not possess the required permissions to access this administrative portal.
        </p>
        <Link to={authorizedPath} className="btn btn-primary">
          Return to My {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
        </Link>
      </div>
    );
  }

  return children ? <>{children}</> : null;
};
