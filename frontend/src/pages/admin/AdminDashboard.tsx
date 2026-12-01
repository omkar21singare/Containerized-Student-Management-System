import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  BookOpen,
  ShieldCheck,
  UserPlus,
  FilePlus,
  Bell,
  RefreshCw,
  FolderKanban,
  CalendarCheck,
  Activity,
} from 'lucide-react';
import { getAdminStats, AdminStats } from '../../services/admin.api';
import { listEnrollmentsPaginated, EnrollmentItem } from '../../services/enrollments.api';
import { listNoticesPaginated, NoticeItem } from '../../services/notices.api';
import { extractApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  GlassCard,
  StatCard,
  ProgressBar,
  Badge,
  SkeletonLoader,
  EmptyState,
  Alert,
} from '../../components/common';
import { AdminStudentsTab } from './AdminStudentsTab';
import { AdminTeachersTab } from './AdminTeachersTab';
import { AdminCoursesTab } from './AdminCoursesTab';
import { AdminEnrollmentsTab } from './AdminEnrollmentsTab';
import { AdminNoticesTab } from './AdminNoticesTab';

type AdminTab = 'overview' | 'students' | 'teachers' | 'courses' | 'enrollments' | 'notices';

const HASH_TO_TAB: Record<string, AdminTab> = {
  '': 'overview',
  '#students': 'students',
  '#teachers': 'teachers',
  '#courses': 'courses',
  '#enrollments': 'enrollments',
  '#notices': 'notices',
};

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>(() => HASH_TO_TAB[location.hash] || 'overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentEnrollments, setRecentEnrollments] = useState<EnrollmentItem[]>([]);
  const [recentNotices, setRecentNotices] = useState<NoticeItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  // Trigger counters to open create modals from Overview Quick Actions
  const [studentCreateTrigger, setStudentCreateTrigger] = useState(0);
  const [teacherCreateTrigger, setTeacherCreateTrigger] = useState(0);
  const [courseCreateTrigger, setCourseCreateTrigger] = useState(0);
  const [noticeCreateTrigger, setNoticeCreateTrigger] = useState(0);

  const overviewReqIdRef = useRef(0);

  // Synchronize active tab with URL hash from Sidebar navigation
  useEffect(() => {
    const mapped = HASH_TO_TAB[location.hash];
    if (mapped) {
      setActiveTab(mapped);
    }
  }, [location.hash]);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    const targetHash = tab === 'overview' ? '' : `#${tab}`;
    if (location.hash !== targetHash) {
      navigate(`/admin${targetHash}`, { replace: true });
    }
  };

  const fetchOverviewData = useCallback(async (isRefresh = false) => {
    const reqId = ++overviewReqIdRef.current;
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setOverviewError(null);

    try {
      const [statsRes, enrollRes, noticesRes] = await Promise.allSettled([
        getAdminStats(),
        listEnrollmentsPaginated({ page: 1, limit: 5 }),
        listNoticesPaginated({ page: 1, limit: 5 }),
      ]);

      if (overviewReqIdRef.current !== reqId) return;

      const errors: string[] = [];

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      } else {
        errors.push(extractApiErrorMessage(statsRes.reason, 'Failed to load system statistics.'));
      }

      if (enrollRes.status === 'fulfilled') {
        setRecentEnrollments(enrollRes.value.enrollments);
      } else {
        setRecentEnrollments([]);
      }

      if (noticesRes.status === 'fulfilled') {
        setRecentNotices(noticesRes.value.notices);
      } else {
        setRecentNotices([]);
      }

      if (errors.length > 0) {
        setOverviewError(errors[0]);
      }
    } catch (err) {
      if (overviewReqIdRef.current !== reqId) return;
      setOverviewError(extractApiErrorMessage(err, 'Failed to synchronize administration metrics.'));
    } finally {
      if (overviewReqIdRef.current === reqId) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  const handleDataMutated = useCallback(() => {
    fetchOverviewData(true);
  }, [fetchOverviewData]);

  const handleActionSuccess = useCallback((message: string) => {
    setFeedbackSuccess(message);
  }, []);

  if (isLoading) {
    return (
      <div className="admin-portal-container" style={{ padding: '1.5rem 0' }}>
        <SkeletonLoader lines={2} type="text" style={{ width: '320px', marginBottom: '2rem' }} />
        <SkeletonLoader type="stat-grid" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="card" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="table-row" lines={5} />
      </div>
    );
  }

  return (
    <div className="admin-portal-container" style={{ position: 'relative', zIndex: 1, padding: '1rem 0 3rem' }}>
      {/* ── 1. Header & Sync ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Badge variant="warning" icon={<ShieldCheck size={14} />}>
              System Administration
            </Badge>
            <Badge variant="neutral">RBAC Enforced</Badge>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text-main)', margin: '0 0 0.4rem' }}>
            Central Administration Console
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0 }}>
            Signed in as <strong style={{ color: 'var(--text-main)' }}>{user?.email}</strong> — institutional users, curricula, enrollments, and governance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchOverviewData(true)}
          disabled={isRefreshing}
          className="btn btn-secondary"
        >
          <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
          <span>{isRefreshing ? 'Syncing...' : 'Sync Telemetry'}</span>
        </button>
      </div>

      {/* ── Feedback Banners ── */}
      {overviewError && (
        <Alert type="danger" title="Telemetry Error" onClose={() => setOverviewError(null)} className="mb-6">
          {overviewError}
        </Alert>
      )}

      {feedbackSuccess && (
        <Alert type="success" title="Action Completed" onClose={() => setFeedbackSuccess(null)} className="mb-6">
          {feedbackSuccess}
        </Alert>
      )}

      {/* ── 2. Top-Level Live KPI Cards ── */}
      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <StatCard
          label="Total Students"
          value={stats?.totalStudents ?? 0}
          icon={<Users size={24} />}
          subtext="Registered student profiles"
          colorAccent="cyan"
        />
        <StatCard
          label="Faculty Members"
          value={stats?.totalTeachers ?? 0}
          icon={<UserCheck size={24} />}
          subtext="Registered instructors"
          colorAccent="emerald"
        />
        <StatCard
          label="Active Courses"
          value={stats ? `${stats.activeCourses} / ${stats.totalCourses}` : 0}
          icon={<BookOpen size={24} />}
          subtext="Active of total catalog courses"
          colorAccent="amber"
        />
        <StatCard
          label="Active Enrollments"
          value={stats?.activeEnrollments ?? 0}
          icon={<FolderKanban size={24} />}
          subtext={`${stats?.totalEnrollments ?? 0} total historical records`}
          colorAccent="indigo"
        />
      </div>

      {/* ── 3. Navigation Tabs ── */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '2rem',
          overflowX: 'auto',
          paddingBottom: '0.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => switchTab('overview')}
          className={`tab-btn ${activeTab === 'overview' ? 'tab-btn-active' : ''}`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => switchTab('students')}
          className={`tab-btn ${activeTab === 'students' ? 'tab-btn-active' : ''}`}
        >
          Students ({stats?.totalStudents ?? 0})
        </button>
        <button
          type="button"
          onClick={() => switchTab('teachers')}
          className={`tab-btn ${activeTab === 'teachers' ? 'tab-btn-active' : ''}`}
        >
          Teachers ({stats?.totalTeachers ?? 0})
        </button>
        <button
          type="button"
          onClick={() => switchTab('courses')}
          className={`tab-btn ${activeTab === 'courses' ? 'tab-btn-active' : ''}`}
        >
          Courses ({stats?.totalCourses ?? 0})
        </button>
        <button
          type="button"
          onClick={() => switchTab('enrollments')}
          className={`tab-btn ${activeTab === 'enrollments' ? 'tab-btn-active' : ''}`}
        >
          Enrollments ({stats?.activeEnrollments ?? 0})
        </button>
        <button
          type="button"
          onClick={() => switchTab('notices')}
          className={`tab-btn ${activeTab === 'notices' ? 'tab-btn-active' : ''}`}
        >
          Notices
        </button>
      </div>

      {/* ── 4. Active Tab View ── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Quick Actions */}
          <GlassCard className="p-6">
            <div className="card-header">
              <h2 className="card-title">Administrative Operations</h2>
              <Badge variant="primary" icon={<Activity size={12} />}>
                Live Backend Connected
              </Badge>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  switchTab('students');
                  setStudentCreateTrigger((n) => n + 1);
                }}
              >
                <UserPlus size={16} /> Register Student
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  switchTab('teachers');
                  setTeacherCreateTrigger((n) => n + 1);
                }}
              >
                <UserPlus size={16} /> Add Teacher
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  switchTab('courses');
                  setCourseCreateTrigger((n) => n + 1);
                }}
              >
                <FilePlus size={16} /> Create Course
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  switchTab('notices');
                  setNoticeCreateTrigger((n) => n + 1);
                }}
              >
                <Bell size={16} /> Publish Campus Notice
              </button>
            </div>
          </GlassCard>

          {/* System Health & Attendance Telemetry */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '1.5rem' }}>
            <GlassCard className="p-6">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CalendarCheck size={18} style={{ color: 'var(--neon-emerald)' }} />
                  Institution Attendance Telemetry
                </h3>
              </div>
              {stats ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <ProgressBar
                    label="Overall Present Rate"
                    value={stats.overallAttendancePercentage}
                    max={100}
                    size="md"
                    variant="auto"
                    showPercentage
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', paddingTop: '0.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Sessions Held</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{stats.totalAttendanceSessions}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Attendance Records</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{stats.totalAttendanceRecords}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState title="Telemetry Unavailable" description="Could not load attendance telemetry." />
              )}
            </GlassCard>

            <GlassCard className="p-6">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={18} style={{ color: 'var(--neon-indigo)' }} />
                  Account Directory Health
                </h3>
              </div>
              {stats ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <ProgressBar
                    label="Active Accounts Ratio"
                    value={stats.activeUsers}
                    max={Math.max(1, stats.activeUsers + stats.inactiveUsers)}
                    size="md"
                    variant="primary"
                    showPercentage
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', paddingTop: '0.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Active Accounts</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--neon-emerald)' }}>
                        {stats.activeUsers}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Suspended Accounts</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700, color: stats.inactiveUsers > 0 ? 'var(--neon-rose)' : 'var(--text-main)' }}>
                        {stats.inactiveUsers}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState title="Account Metrics Unavailable" description="Could not load user counts." />
              )}
            </GlassCard>
          </div>

          {/* Live Recent Enrollments & Notices */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: '1.5rem' }}>
            <GlassCard className="p-6">
              <div className="card-header">
                <h3 className="card-title">Recent Course Enrollments</h3>
                <button type="button" className="btn btn-outline" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={() => switchTab('enrollments')}>
                  Manage All
                </button>
              </div>
              {recentEnrollments.length === 0 ? (
                <EmptyState title="No Enrollments Yet" description="Enroll students in courses to view activity here." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {recentEnrollments.map((enr) => (
                    <div
                      key={enr.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{enr.studentName}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {enr.courseCode} • {new Date(enr.enrolledAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Badge variant={enr.status === 'enrolled' ? 'success' : enr.status === 'dropped' ? 'warning' : 'primary'} size="sm">
                        {enr.status.toUpperCase()}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard className="p-6">
              <div className="card-header">
                <h3 className="card-title">Recent Campus Notices</h3>
                <button type="button" className="btn btn-outline" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={() => switchTab('notices')}>
                  Manage All
                </button>
              </div>
              {recentNotices.length === 0 ? (
                <EmptyState title="No Notices Published" description="Publish campus notices to reach students and faculty." />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {recentNotices.map((ntc) => (
                    <div
                      key={ntc.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ntc.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {ntc.publisherName} • {ntc.publishDate}
                        </div>
                      </div>
                      <Badge variant={ntc.targetRole === 'admin' ? 'danger' : ntc.targetRole === 'teacher' ? 'warning' : 'info'} size="sm">
                        {ntc.targetRole.toUpperCase()}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <AdminStudentsTab
          onMutated={handleDataMutated}
          onSuccess={handleActionSuccess}
          externalCreateTrigger={studentCreateTrigger}
        />
      )}

      {activeTab === 'teachers' && (
        <AdminTeachersTab
          onMutated={handleDataMutated}
          onSuccess={handleActionSuccess}
          externalCreateTrigger={teacherCreateTrigger}
        />
      )}

      {activeTab === 'courses' && (
        <AdminCoursesTab
          onMutated={handleDataMutated}
          onSuccess={handleActionSuccess}
          externalCreateTrigger={courseCreateTrigger}
        />
      )}

      {activeTab === 'enrollments' && (
        <AdminEnrollmentsTab
          onMutated={handleDataMutated}
          onSuccess={handleActionSuccess}
        />
      )}

      {activeTab === 'notices' && (
        <AdminNoticesTab
          onMutated={handleDataMutated}
          onSuccess={handleActionSuccess}
          externalCreateTrigger={noticeCreateTrigger}
        />
      )}
    </div>
  );
};
