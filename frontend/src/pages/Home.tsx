import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  Database,
  Cloud,
  CheckCircle2,
  XCircle,
  GraduationCap,
  UserCheck,
  Shield,
  Layers,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { fetchHealth, HealthResponse } from '../services/api';

export const Home: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch (err: any) {
      setError(err?.message || 'Could not connect to backend API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
          Containerized Student Management System
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
          Welcome to the multi-tier cloud-native academic portal deployed with Docker and Google Kubernetes Engine (GKE Autopilot).
        </p>
      </div>

      {/* Live System Health Card */}
      <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--primary)' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Server size={22} color="var(--primary)" />
            <h2 className="card-title" style={{ margin: 0 }}>API & Database Live Status</h2>
          </div>
          <button className="btn btn-outline" onClick={loadHealth} disabled={loading} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Status
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Probing API endpoint (/api/v1/health)...</p>
        ) : error ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--danger)' }}>
            <XCircle size={20} />
            <div>
              <strong>API Unreachable:</strong> {error}
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Ensure the backend server is running on port 3000 (<code>npm run dev</code>).
              </div>
            </div>
          </div>
        ) : health ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>API Status</div>
              <div style={{ fontWeight: 600, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.25rem' }}>
                <CheckCircle2 size={16} /> {health.status.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Uptime: {health.uptime}s • v{health.version}
              </div>
            </div>

            <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>MySQL Connectivity</div>
              <div
                style={{
                  fontWeight: 600,
                  color: health.database.connected ? 'var(--success)' : 'var(--warning)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  marginTop: '0.25rem',
                }}
              >
                {health.database.connected ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {health.database.connected ? 'Connected' : 'Disconnected'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Host: {health.database.host} • DB: {health.database.database}
              </div>
            </div>

            <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Timestamp</div>
              <div style={{ fontWeight: 500, marginTop: '0.25rem', fontSize: '0.85rem' }}>
                {new Date(health.timestamp).toLocaleTimeString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Response from: /api/v1/health
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Role Dashboard Jump Cards */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
        Role Dashboards (Phase 1 Skeleton)
      </h2>
      <div className="stat-grid" style={{ marginBottom: '2.5rem' }}>
        <Link to="/student" className="card" style={{ transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <GraduationCap size={24} />
            </div>
            <ArrowRight size={18} color="var(--text-muted)" />
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.25rem' }}>Student Dashboard</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Personal profile, enrolled courses, attendance percentages, subject-wise marks, and campus notices.
          </p>
        </Link>

        <Link to="/teacher" className="card" style={{ transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div className="stat-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
              <UserCheck size={24} />
            </div>
            <ArrowRight size={18} color="var(--text-muted)" />
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.25rem' }}>Teacher Dashboard</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Assigned classes, daily student attendance marking, assessment evaluations, and learning materials.
          </p>
        </Link>

        <Link to="/admin" className="card" style={{ transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
              <Shield size={24} />
            </div>
            <ArrowRight size={18} color="var(--text-muted)" />
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.25rem' }}>Admin Dashboard</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Full system management: students, teachers, course registrations, academic records, and system health.
          </p>
        </Link>
      </div>

      {/* Cloud Architecture Pillars */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>
        Cloud & Containerization Highlights
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <Layers size={20} color="var(--primary)" />
            <h4 style={{ fontWeight: 600 }}>Docker Multi-Stage Builds</h4>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Independent frontend and backend containerization with unprivileged execution, minimizing image sizes and attack surface.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <Cloud size={20} color="#0284c7" />
            <h4 style={{ fontWeight: 600 }}>GKE Autopilot Orchestration</h4>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Fully managed Google Kubernetes Engine cluster with automated node provisioning, HPA autoscaling, and self-healing pods.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <Database size={20} color="#059669" />
            <h4 style={{ fontWeight: 600 }}>ACID MySQL Persistence</h4>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            11 normalized relational tables with foreign keys and indexes. Docker volume locally and Cloud SQL in GCP.
          </p>
        </div>
      </div>
    </div>
  );
};
