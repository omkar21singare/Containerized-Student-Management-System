import React from 'react';
import { BookOpen, CalendarCheck, Award, Bell, Clock, FileText } from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <span className="badge badge-primary" style={{ marginBottom: '0.5rem' }}>Student Portal</span>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
          Welcome back, Omkar Deshmukh!
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Enrollment No: <strong>ENR-2024-1001</strong> • Semester: <strong>5</strong> • Department: <strong>Computer Engineering</strong>
        </p>
      </div>

      {/* Summary Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <BookOpen size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">4</div>
            <div className="stat-label">Enrolled Courses</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            <CalendarCheck size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">92.5%</div>
            <div className="stat-label">Overall Attendance</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
            <Award size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">9.4</div>
            <div className="stat-label">Current CGPA</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fae8ff', color: '#a855f7' }}>
            <Bell size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">3</div>
            <div className="stat-label">Active Notices</div>
          </div>
        </div>
      </div>

      {/* Enrolled Courses Table */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Enrolled Courses (Fall 2026)</h2>
          <span className="badge badge-success">Active Term</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Course Code</th>
                <th>Course Name</th>
                <th>Faculty</th>
                <th>Credits</th>
                <th>Attendance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>CS-501</strong></td>
                <td>Cloud Computing & DevOps</td>
                <td>Prof. Robert Langdon</td>
                <td>4</td>
                <td><span className="badge badge-success">95%</span></td>
                <td><span className="badge badge-primary">Enrolled</span></td>
              </tr>
              <tr>
                <td><strong>CS-502</strong></td>
                <td>Distributed Database Systems</td>
                <td>Prof. Sarah Connor</td>
                <td>3</td>
                <td><span className="badge badge-success">90%</span></td>
                <td><span className="badge badge-primary">Enrolled</span></td>
              </tr>
              <tr>
                <td><strong>CS-503</strong></td>
                <td>Software Engineering & Agile</td>
                <td>Prof. Robert Langdon</td>
                <td>3</td>
                <td><span className="badge badge-success">92%</span></td>
                <td><span className="badge badge-primary">Enrolled</span></td>
              </tr>
              <tr>
                <td><strong>CS-504</strong></td>
                <td>Network Security & Cryptography</td>
                <td>Prof. Sarah Connor</td>
                <td>4</td>
                <td><span className="badge badge-warning">88%</span></td>
                <td><span className="badge badge-primary">Enrolled</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity & Notices Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} /> Recent Academic Updates
            </h3>
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
            <li style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)' }}>
              <strong>Midterm Marks Published:</strong> CS-501 (Cloud Computing) - 48.5/50
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Yesterday by Prof. Langdon</div>
            </li>
            <li style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)' }}>
              <strong>Attendance Recorded:</strong> CS-502 (Databases) - Marked Present
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>2 days ago</div>
            </li>
          </ul>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={16} /> Campus Announcements
            </h3>
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
            <li style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)' }}>
              <strong>Cloud Computing Lab Demo:</strong> Scheduled for Friday on GKE Autopilot.
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target: Students • Priority: High</div>
            </li>
            <li>
              <strong>Welcome to Academic Year 2026-2027:</strong> Student Management System is now live!
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target: All • System Admin</div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
