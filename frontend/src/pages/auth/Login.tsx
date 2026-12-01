import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GraduationCap, Lock, Mail, Eye, EyeOff, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { AnimatedBackground } from '../../components/common/AnimatedBackground';
import { GlassCard } from '../../components/common/GlassCard';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (!email.trim() || !password) {
      setError('Please provide both email address and password.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid academic email address.');
      return;
    }

    setIsSubmitting(true);

    try {
      const user = await login(email, password);

      // Redirect user to their role-specific dashboard or target page
      if (from && from !== '/login') {
        navigate(from, { replace: true });
      } else {
        if (user.role === 'admin') {
          navigate('/admin', { replace: true });
        } else if (user.role === 'teacher') {
          navigate('/teacher', { replace: true });
        } else {
          navigate('/student', { replace: true });
        }
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.error?.message;
      setError(serverMsg || 'Authentication failed. Please verify your email and password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Demo credential quick-fill helpers for presentation & evaluation
  const fillCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <>
      <AnimatedBackground variant="login" />
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ maxWidth: '440px', width: '100%' }}>
          {/* Brand Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div
              style={{
                display: 'inline-flex',
                padding: '0.875rem',
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(56, 189, 248, 0.25))',
                border: '1px solid var(--glass-border-highlight)',
                color: 'var(--neon-blue)',
                marginBottom: '1rem',
                boxShadow: '0 0 24px rgba(99, 102, 241, 0.3)',
              }}
            >
              <GraduationCap size={38} />
            </div>
            <h1
              style={{
                fontSize: '1.85rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                marginBottom: '0.35rem',
                letterSpacing: '-0.02em',
              }}
            >
              EduCloud SMS Portal
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Enter your academic credentials to sign in to your dashboard.
            </p>
          </div>

          {/* Login Form GlassCard */}
          <GlassCard glow style={{ padding: '2rem' }}>
            {error && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  backgroundColor: 'rgba(244, 63, 94, 0.15)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  color: '#fda4af',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <div>{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Email Field */}
              <div>
                <label htmlFor="login-email" className="form-label">
                  Email Address
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Mail size={18} color="var(--text-dim)" style={{ position: 'absolute', left: '0.875rem' }} />
                  <input
                    id="login-email"
                    type="email"
                    className="form-input"
                    placeholder="e.g. omkar@sms.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    required
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="login-password" className="form-label">
                  Password
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Lock size={18} color="var(--text-dim)" style={{ position: 'absolute', left: '0.875rem' }} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    required
                    style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      color: 'var(--text-dim)',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>

            {/* Quick Demo Credentials */}
            <div style={{ marginTop: '1.75rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1.25rem' }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--text-dim)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <ShieldCheck size={14} color="var(--neon-blue)" /> Demo Role Logins (Click to autofill)
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => fillCredentials('student1@sms.edu', 'student123')}
                  className="btn btn-outline"
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.5rem', justifyContent: 'center' }}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials('teacher1@sms.edu', 'teacher123')}
                  className="btn btn-outline"
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.5rem', justifyContent: 'center' }}
                >
                  Teacher
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials('admin@sms.edu', 'admin123')}
                  className="btn btn-outline"
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.5rem', justifyContent: 'center' }}
                >
                  Admin
                </button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
};
