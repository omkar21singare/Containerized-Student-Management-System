import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Shield, GraduationCap, UserCheck, CheckCircle2, AlertCircle, LogOut, LogIn, User } from 'lucide-react';
import { fetchHealth, HealthResponse } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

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

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <Shield size={12} /> Admin
          </span>
        );
      case 'teacher':
        return (
          <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <UserCheck size={12} /> Teacher
          </span>
        );
      default:
        return (
          <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <GraduationCap size={12} /> Student
          </span>
        );
    }
  };

  const displayName = user
    ? user.profile
      ? `${user.profile.firstName} ${user.profile.lastName}`
      : user.email.split('@')[0]
    : '';

  const initial = user?.profile?.firstName
    ? user.profile.firstName.charAt(0).toUpperCase()
    : user?.email
    ? user.email.charAt(0).toUpperCase()
    : '';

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

        {/* User Auth Section */}
        {isAuthenticated && user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                }}
              >
                {initial || <User size={14} />}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.85rem' }}>{displayName}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{user.email}</span>
              </div>
              {getRoleBadge(user.role)}
            </div>

            <button
              onClick={handleLogout}
              className="btn btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              title="Sign Out"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="btn btn-primary"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
};
