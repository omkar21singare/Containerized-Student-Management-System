import React from 'react';
import { BookOpen, Users, CalendarCheck, Award, PlusCircle, CheckSquare } from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <span className="badge badge-success" style={{ marginBottom: '0.5rem' }}>Faculty Portal</span>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.25rem' }}>
          Welcome back, Prof. Robert Langdon!
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Employee ID: <strong>EMP-2021-001</strong> • Dept: <strong>Computer Science & Engineering</strong> • Designation: <strong>Associate Professor</strong>
        </p>
      </div>

      {/* Summary Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <BookOpen size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">2</div>
            <div className="stat-label">Assigned Courses</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            <Users size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">64</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
            <CalendarCheck size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">28</div>
            <div className="stat-label">Sessions Conducted</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>
            <Award size={24} />
          </div>
          <div className="stat-info">
            <div className="stat-value">1</div>
            <div className="stat-label">Pending Grade Reviews</div>
          </div>
        </div>
      </div>

      {/* Assigned Courses Roster */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">My Assigned Courses (Term: 2026-2027)</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
              <CheckSquare size={14} /> Record Attendance
            </button>
            <button className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
              <PlusCircle size={14} /> New Assessment
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Title</th>
                <th>Semester</th>
                <th>Enrolled</th>
                <th>Avg Attendance</th>
                <th>Assessments</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>CS-501</strong></td>
                <td>Cloud Computing & DevOps</td>
                <td>Sem 5</td>
                <td>34 students</td>
                <td><span className="badge badge-success">92.4%</span></td>
                <td>2 Created</td>
                <td>
                  <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                    View Roster
                  </button>
                </td>
              </tr>
              <tr>
                <td><strong>CS-503</strong></td>
                <td>Software Engineering & Agile</td>
                <td>Sem 5</td>
                <td>30 students</td>
                <td><span className="badge badge-success">89.8%</span></td>
                <td>1 Created</td>
                <td>
                  <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                    View Roster
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Evaluations Note */}
      <div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
        <h3 className="card-title" style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
          Upcoming Milestones & Grading Deadlines
        </h3>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Midterm evaluations for <strong>CS-501 (Cloud Computing & DevOps)</strong> have been completed. Assignment 1 submissions are scheduled for submission review on Friday.
        </p>
      </div>
    </div>
  );
};
