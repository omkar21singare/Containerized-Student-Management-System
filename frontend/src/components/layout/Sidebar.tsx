import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  UserCheck,
  Shield,
  BookOpen,
  CalendarCheck,
  Award,
  Bell,
  Users,
  Server,
  FolderKanban,
  LogIn,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen = false,
  onClose,
}) => {
  const { user, isAuthenticated } = useAuth();

  const handleLinkClick = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(56, 189, 248, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--neon-blue)',
            }}
          >
            <Server size={18} />
          </div>
          <span>SMS Portal</span>
        </div>

        {/* Mobile close button */}
        {onClose && (
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close sidebar"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {(!isAuthenticated || user?.role === 'admin') && (
          <NavLink
            to="/"
            end
            onClick={handleLinkClick}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            <span>System Overview</span>
          </NavLink>
        )}

        {/* If unauthenticated, show prompt to sign in */}
        {!isAuthenticated && (
          <div
            style={{
              padding: '1rem',
              margin: '1rem 0.25rem',
              backgroundColor: 'rgba(30, 41, 59, 0.6)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--glass-border)',
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: 1.4 }}>
              Sign in with academic credentials to access your role-specific dashboard.
            </p>
            <Link
              to="/login"
              onClick={handleLinkClick}
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', width: '100%', justifyContent: 'center' }}
            >
              <LogIn size={14} /> Sign In
            </Link>
          </div>
        )}

        {/* Student Section - visible when authenticated as student */}
        {isAuthenticated && user?.role === 'student' && (
          <>
            <div className="nav-section-title">Student Portal</div>
            <NavLink
              to="/student"
              onClick={handleLinkClick}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <GraduationCap size={18} />
              <span>Student Dashboard</span>
            </NavLink>
            <div style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <NavLink
                to="/student#courses"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <BookOpen size={15} /> My Courses
              </NavLink>
              <NavLink
                to="/student#attendance"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <CalendarCheck size={15} /> Attendance
              </NavLink>
              <NavLink
                to="/student#marks"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <Award size={15} /> Marks & Results
              </NavLink>
            </div>
          </>
        )}

        {/* Teacher Section - visible when authenticated as teacher */}
        {isAuthenticated && user?.role === 'teacher' && (
          <>
            <div className="nav-section-title">Faculty Portal</div>
            <NavLink
              to="/teacher"
              onClick={handleLinkClick}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <UserCheck size={18} />
              <span>Teacher Dashboard</span>
            </NavLink>
            <div style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <NavLink
                to="/teacher#classes"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <FolderKanban size={15} /> Assigned Courses
              </NavLink>
              <NavLink
                to="/teacher#attendance"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <CalendarCheck size={15} /> Take Attendance
              </NavLink>
              <NavLink
                to="/teacher#assessments"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <Award size={15} /> Gradebook
              </NavLink>
            </div>
          </>
        )}

        {/* Admin Section - visible when authenticated as admin */}
        {isAuthenticated && user?.role === 'admin' && (
          <>
            <div className="nav-section-title">Administration</div>
            <NavLink
              to="/admin"
              onClick={handleLinkClick}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Shield size={18} />
              <span>Admin Console</span>
            </NavLink>
            <div style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <NavLink
                to="/admin#students"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <GraduationCap size={15} /> Students Directory
              </NavLink>
              <NavLink
                to="/admin#teachers"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <Users size={15} /> Faculty Directory
              </NavLink>
              <NavLink
                to="/admin#courses"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <BookOpen size={15} /> Courses Catalog
              </NavLink>
              <NavLink
                to="/admin#enrollments"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <FolderKanban size={15} /> Enrollments
              </NavLink>
              <NavLink
                to="/admin#notices"
                onClick={handleLinkClick}
                className="nav-item"
                style={{ fontSize: '0.825rem', opacity: 0.8 }}
              >
                <Bell size={15} /> Campus Notices
              </NavLink>
            </div>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div>SMS Cloud Platform v1.0.0</div>
        <div style={{ color: 'var(--text-dim)', marginTop: '0.25rem' }}>Docker & GKE Autopilot</div>
      </div>
    </aside>
  );
};
