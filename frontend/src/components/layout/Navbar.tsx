import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Shield, GraduationCap, UserCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchHealth, HealthResponse } from '../../services/api';

export const Navbar: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    fetchHealth()
      .then((data) => {
        if (mounted) {
          setHealth(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          console.warn('API health check error:', err.message);
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--primary)' }}>
          <GraduationCap size={24} />
          <span>EduCloud SMS</span>
        </Link>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', borderLeft: '1px solid var(--surface-border)', paddingLeft: '0.75rem' }}>
          GKE Autopilot Edition
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* API Health Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          {loading ? (
            <span className="badge badge-warning">
              <Activity size={12} className="animate-spin" /> Checking API...
            </span>
          ) : health?.status === 'ok' ? (
            <span className="badge badge-success" title={`DB: ${health.database.message}`}>
              <CheckCircle2 size={12} /> API Online {health.database.connected ? '(DB Connected)' : '(DB Disconnected)'}
            </span>
          ) : (
            <span className="badge badge-danger">
              <AlertCircle size={12} /> API Offline
            </span>
          )}
        </div>

        {/* Quick Role Switcher for Phase 1 Navigation */}
        <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: 'var(--radius-sm)' }}>
          <Link
            to="/student"
            className={`btn ${location.pathname.startsWith('/student') ? 'btn-primary' : 'btn-outline'}`}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            <GraduationCap size={14} /> Student
          </Link>
          <Link
            to="/teacher"
            className={`btn ${location.pathname.startsWith('/teacher') ? 'btn-primary' : 'btn-outline'}`}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            <UserCheck size={14} /> Teacher
          </Link>
          <Link
            to="/admin"
            className={`btn ${location.pathname.startsWith('/admin') ? 'btn-primary' : 'btn-outline'}`}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            <Shield size={14} /> Admin
          </Link>
        </div>
      </div>
    </header>
  );
};
