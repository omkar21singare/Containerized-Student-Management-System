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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Server size={22} color="#38bdf8" />
        <span>SMS Portal</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <LayoutDashboard size={18} />
          <span>System Overview</span>
        </NavLink>

        {/* If unauthenticated, show prompt to sign in */}
        {!isAuthenticated && (
          <div style={{ padding: '1rem', margin: '1rem 0.25rem', backgroundColor: '#1e293b', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.75rem', lineHeight: 1.4 }}>
              Sign in with academic credentials to access your portal.
            </p>
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', width: '100%', justifyContent: 'center' }}
            >
              <LogIn size={14} /> Sign In
            </Link>
          </div>
        )}

        {/* Student Section - visible when student */}
        {isAuthenticated && user?.role === 'student' && (
          <>
            <div className="nav-section-title">Student Portal</div>
            <NavLink
              to="/student"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <GraduationCap size={18} />
              <span>Student Dashboard</span>
            </NavLink>
            <div style={{ paddingLeft: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <BookOpen size={14} /> My Courses
              </span>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <CalendarCheck size={14} /> Attendance
              </span>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <Award size={14} /> Grades & Marks
              </span>
            </div>
          </>
        )}

        {/* Teacher Section - visible when teacher */}
        {isAuthenticated && user?.role === 'teacher' && (
          <>
            <div className="nav-section-title">Faculty Portal</div>
            <NavLink
              to="/teacher"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <UserCheck size={18} />
              <span>Teacher Dashboard</span>
            </NavLink>
            <div style={{ paddingLeft: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <FolderKanban size={14} /> Assigned Classes
              </span>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <CalendarCheck size={14} /> Mark Attendance
              </span>
            </div>
          </>
        )}

        {/* Admin Section - visible when admin */}
        {isAuthenticated && user?.role === 'admin' && (
          <>
            <div className="nav-section-title">Administration</div>
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Shield size={18} />
              <span>Admin Dashboard</span>
            </NavLink>
            <div style={{ paddingLeft: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <Users size={14} /> Manage Students
              </span>
              <span className="nav-item" style={{ fontSize: '0.8rem', opacity: 0.7, padding: '0.35rem 0.5rem' }}>
                <Bell size={14} /> Publish Notices
              </span>
            </div>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div><strong>Deployment:</strong> GKE Autopilot</div>
        <div style={{ fontSize: '0.7rem', marginTop: '0.25rem', color: '#94a3b8' }}>
          Docker Containers • MySQL 8.0
        </div>
      </div>
    </aside>
  );
};
