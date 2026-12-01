import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Shield,
  GraduationCap,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  LogOut,
  LogIn,
  Menu,
  X,
} from 'lucide-react';
import { fetchHealth, HealthResponse } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../common/Badge';

interface NavbarProps {
  onToggleMobileSidebar?: () => void;
  isMobileSidebarOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleMobileSidebar,
  isMobileSidebarOpen = false,
}) => {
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
          <Badge variant="danger" icon={<Shield size={12} />}>
            Admin
          </Badge>
        );
      case 'teacher':
        return (
          <Badge variant="warning" icon={<UserCheck size={12} />}>
            Faculty
          </Badge>
        );
      default:
        return (
          <Badge variant="primary" icon={<GraduationCap size={12} />}>
            Student
          </Badge>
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
    : 'U';

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Mobile Sidebar Toggle Button */}
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMobileSidebar}
          aria-label={isMobileSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {isMobileSidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            fontSize: '1.05rem',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, #6366f1, #38bdf8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}
          >
            <GraduationCap size={18} />
          </div>
          <span>EduCloud SMS</span>
        </Link>

        <span
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-dim)',
            borderLeft: '1px solid var(--glass-border)',
            paddingLeft: '0.75rem',
          }}
          className="d-none-sm"
        >
          GKE Edition
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* API & Database Health Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          {loading ? (
            <Badge variant="warning" icon={<Activity size={12} className="animate-spin" />}>
              Connecting...
            </Badge>
          ) : health?.status === 'ok' ? (
            <Badge
              variant={health.database.connected ? 'success' : 'warning'}
              icon={<CheckCircle2 size={12} />}
            >
              API Online {health.database.connected ? '(DB Connected)' : '(DB Offline)'}
            </Badge>
          ) : (
            <Badge variant="danger" icon={<AlertCircle size={12} />}>
              API Offline
            </Badge>
          )}
        </div>

        {/* User Session Profile / Authentication Controls */}
        {isAuthenticated && user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {getRoleBadge(user.role)}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.3rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--glass-border)',
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                }}
              >
                {initial}
              </div>
              <span
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  maxWidth: '120px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayName}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="btn btn-outline"
              title="Sign Out"
              style={{
                padding: '0.4rem 0.75rem',
                fontSize: '0.8rem',
              }}
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="btn btn-primary"
            style={{ padding: '0.4rem 0.875rem', fontSize: '0.85rem' }}
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
};
