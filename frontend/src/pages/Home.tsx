import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  CheckCircle2,
  XCircle,
  GraduationCap,
  UserCheck,
  Shield,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { fetchHealth, HealthResponse, extractApiErrorMessage } from '../services/api';
import { GlassCard } from '../components/common/GlassCard';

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
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Could not connect to backend API'));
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
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
          Containerized Student Management System
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: '800px' }}>
          Welcome to the multi-tier cloud-native academic platform orchestrated with Docker and Google Kubernetes Engine (GKE Autopilot).
        </p>
      </div>

      {/* Live System Health Card */}
      <GlassCard glow style={{ marginBottom: '2rem', padding: '1.75rem' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Server size={22} color="var(--neon-blue)" />
            <h2 className="card-title" style={{ margin: 0 }}>API & Database Telemetry</h2>
          </div>
          <button
            className="btn btn-outline"
            onClick={loadHealth}
            disabled={loading}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Probe Health</span>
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
            <div style={{ padding: '1rem', background: 'rgba(30, 41, 59, 0.6)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>API Status</div>
              <div style={{ fontWeight: 600, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem' }}>
                <CheckCircle2 size={16} /> {health.status.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Uptime: {health.uptime}s • v{health.version}
              </div>
            </div>

            <div style={{ padding: '1rem', background: 'rgba(30, 41, 59, 0.6)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>MySQL 8.0 Connectivity</div>
              <div
                style={{
                  fontWeight: 600,
                  color: health.database.connected ? 'var(--success)' : 'var(--warning)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  marginTop: '0.35rem',
                }}
              >
                {health.database.connected ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {health.database.connected ? 'Connected' : 'Disconnected'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Host: {health.database.host} • DB: {health.database.database}
              </div>
            </div>

            <div style={{ padding: '1rem', background: 'rgba(30, 41, 59, 0.6)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Server Timestamp</div>
              <div style={{ fontWeight: 600, marginTop: '0.35rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                {new Date(health.timestamp).toLocaleTimeString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {new Date(health.timestamp).toLocaleDateString()}
              </div>
            </div>
          </div>
        ) : null}
      </GlassCard>

      {/* Role Navigation Cards */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.25rem' }}>
        Role-Based Academic Portals
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        {/* Student Portal Card */}
        <GlassCard hoverEffect style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-sm)', background: 'rgba(99, 102, 241, 0.16)', color: 'var(--neon-indigo)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <GraduationCap size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Student Portal</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', flexGrow: 1, marginBottom: '1.25rem' }}>
            Inspect your enrolled courses, real-time attendance percentage, exam grades, and university notices.
          </p>
          <Link to="/student" className="btn btn-outline" style={{ justifyContent: 'space-between' }}>
            <span>Enter Student Dashboard</span>
            <ArrowRight size={16} />
          </Link>
        </GlassCard>

        {/* Faculty Portal Card */}
        <GlassCard hoverEffect style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-sm)', background: 'rgba(168, 85, 247, 0.16)', color: 'var(--neon-violet)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <UserCheck size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Faculty Portal</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', flexGrow: 1, marginBottom: '1.25rem' }}>
            Manage assigned course sections, take daily class attendance, author assessments, and record student marks.
          </p>
          <Link to="/teacher" className="btn btn-outline" style={{ justifyContent: 'space-between' }}>
            <span>Enter Faculty Dashboard</span>
            <ArrowRight size={16} />
          </Link>
        </GlassCard>

        {/* Admin Console Card */}
        <GlassCard hoverEffect style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-sm)', background: 'rgba(245, 158, 11, 0.16)', color: 'var(--neon-amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
            <Shield size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>Admin Console</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', flexGrow: 1, marginBottom: '1.25rem' }}>
            Full institutional governance: provision student/faculty credentials, configure courses, manage enrollments, and broadcast notices.
          </p>
          <Link to="/admin" className="btn btn-outline" style={{ justifyContent: 'space-between' }}>
            <span>Enter Admin Console</span>
            <ArrowRight size={16} />
          </Link>
        </GlassCard>
      </div>
    </div>
  );
};
