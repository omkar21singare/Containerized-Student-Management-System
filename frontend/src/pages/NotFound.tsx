import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home as HomeIcon } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
      <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', backgroundColor: '#fee2e2', color: '#dc2626', marginBottom: '1.5rem' }}>
        <AlertTriangle size={48} />
      </div>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>404 - Page Not Found</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto 2rem' }}>
        The page you are looking for does not exist in the Student Management System portal.
      </p>
      <Link to="/" className="btn btn-primary">
        <HomeIcon size={16} /> Return to System Overview
      </Link>
    </div>
  );
};
