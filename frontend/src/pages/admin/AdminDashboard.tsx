import React from 'react';
import { Users, UserCheck, BookOpen, ShieldCheck, UserPlus, FilePlus, Bell, Activity } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <span className="badge badge-warning" style={{ marginBottom: '0.5rem' }}>System Administration</span>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
          Central Administration Console
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          System governance, academic enrollment oversight, faculty rosters, and infrastructure telemetry.
        </p>
      </div>

      {/* Global Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <Users size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">142</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            <UserCheck size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">18</div>
            <div className="stat-label">Faculty Members</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
            <BookOpen size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">24</div>
            <div className="stat-label">Active Courses</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>
            <ShieldCheck size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">100%</div>
            <div className="stat-label">System Uptime</div>
          </div>
        </div>
      </div>

      {/* Management Quick Actions */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Administrative Operations</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button className="btn btn-primary">
            <UserPlus size={16} /> Register Student
          </button>
          <button className="btn btn-outline">
            <UserPlus size={16} /> Add Teacher
          </button>
          <button className="btn btn-outline">
            <FilePlus size={16} /> Create Course
          </button>
          <button className="btn btn-outline">
            <Bell size={16} /> Publish Campus Notice
          </button>
        </div>
      </div>

      {/* Department Breakdown Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Department Enrollment & Faculty Distribution</h2>
          <span className="badge badge-primary">
            <Activity size={12} /> Live Metrics
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Head of Dept</th>
                <th>Active Courses</th>
                <th>Enrolled Students</th>
                <th>Avg Attendance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Computer Engineering</strong></td>
                <td>Prof. Robert Langdon</td>
                <td>8 Courses</td>
                <td>74 Students</td>
                <td><span className="badge badge-success">93.2%</span></td>
                <td><span className="badge badge-success">Operational</span></td>
              </tr>
              <tr>
                <td><strong>Information Technology</strong></td>
                <td>Prof. Sarah Connor</td>
                <td>6 Courses</td>
                <td>48 Students</td>
                <td><span className="badge badge-success">91.0%</span></td>
                <td><span className="badge badge-success">Operational</span></td>
              </tr>
              <tr>
                <td><strong>Artificial Intelligence & DS</strong></td>
                <td>Prof. Alan Turing</td>
                <td>6 Courses</td>
                <td>20 Students</td>
                <td><span className="badge badge-success">94.5%</span></td>
                <td><span className="badge badge-success">Operational</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
