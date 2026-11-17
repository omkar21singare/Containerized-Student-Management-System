import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  // Determine current active role context
  const isStudent = currentPath.startsWith('/student');
  const isTeacher = currentPath.startsWith('/teacher');
  const isAdmin = currentPath.startsWith('/admin');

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

        {/* Student Section */}
        <div className="nav-section-title">Student Portal</div>
        <NavLink
          to="/student"
          className={`nav-item ${isStudent ? 'active' : ''}`}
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

        {/* Teacher Section */}
        <div className="nav-section-title">Faculty Portal</div>
        <NavLink
          to="/teacher"
          className={`nav-item ${isTeacher ? 'active' : ''}`}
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

        {/* Admin Section */}
        <div className="nav-section-title">Administration</div>
        <NavLink
          to="/admin"
          className={`nav-item ${isAdmin ? 'active' : ''}`}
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
