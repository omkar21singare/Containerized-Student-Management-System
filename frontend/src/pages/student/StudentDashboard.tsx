import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  Award,
  Bell,
  RefreshCw,
  User,
  Mail,
  Hash,
  Building,
  GraduationCap,
  Phone,
  MapPin,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import {
  getStudentProfile,
  getStudentCourses,
  getStudentAttendance,
  getStudentMarks,
  StudentProfile,
  EnrolledCourse,
  AttendanceSummary,
  StudentMarksSummary,
  StudentMarkRecord,
} from '../../services/students.api';
import { listNotices, NoticeItem } from '../../services/notices.api';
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
  DataTable,
  Column,
} from '../../components/common';

type StudentTab = 'overview' | 'courses' | 'attendance' | 'marks' | 'notices';

const STUDENT_HASH_TO_TAB: Record<string, StudentTab> = {
  '': 'overview',
  '#courses': 'courses',
  '#attendance': 'attendance',
  '#marks': 'marks',
  '#notices': 'notices',
};

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // State management for each distinct dataset
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [marks, setMarks] = useState<StudentMarksSummary | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  // Loading & error states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fetchReqIdRef = useRef<number>(0);

  // Active view tab for clean organization on mobile/desktop
  const [activeTab, setActiveTab] = useState<StudentTab>(
    () => STUDENT_HASH_TO_TAB[location.hash] || 'overview'
  );

  useEffect(() => {
    const mapped = STUDENT_HASH_TO_TAB[location.hash];
    if (mapped) {
      setActiveTab(mapped);
    }
  }, [location.hash]);

  const switchTab = (tab: StudentTab) => {
    setActiveTab(tab);
    const targetHash = tab === 'overview' ? '' : `#${tab}`;
    if (location.hash !== targetHash) {
      navigate(`/student${targetHash}`, { replace: true });
    }
  };

  const fetchStudentData = useCallback(async (showRefreshingSpinner = false) => {
    const reqId = ++fetchReqIdRef.current;
    if (showRefreshingSpinner) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Execute parallel fetching across all student business modules
      const [profileRes, coursesRes, attendanceRes, marksRes, noticesRes] = await Promise.allSettled([
        getStudentProfile(),
        getStudentCourses(),
        getStudentAttendance(),
        getStudentMarks(),
        listNotices(),
      ]);

      if (fetchReqIdRef.current !== reqId) return;

      // Handle profile
      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      } else {
        console.error('Failed to load profile:', profileRes.reason);
      }

      // Handle courses
      if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value)) {
        setCourses(coursesRes.value);
      } else {
        setCourses([]);
        if (coursesRes.status === 'rejected') {
          console.error('Failed to load courses:', coursesRes.reason);
        }
      }

      // Handle attendance
      if (attendanceRes.status === 'fulfilled') {
        setAttendance(attendanceRes.value);
      } else {
        console.error('Failed to load attendance:', attendanceRes.reason);
      }

      // Handle marks
      if (marksRes.status === 'fulfilled') {
        setMarks(marksRes.value);
      } else {
        console.error('Failed to load marks:', marksRes.reason);
      }

      // Handle notices
      if (noticesRes.status === 'fulfilled' && Array.isArray(noticesRes.value)) {
        setNotices(noticesRes.value);
      } else {
        setNotices([]);
        if (noticesRes.status === 'rejected') {
          console.error('Failed to load notices:', noticesRes.reason);
        }
      }

      // If all failed, set high-level error
      const allFailed = [profileRes, coursesRes, attendanceRes, marksRes, noticesRes].every(
        (r) => r.status === 'rejected'
      );
      if (allFailed) {
        const firstRejected = [profileRes, coursesRes, attendanceRes, marksRes, noticesRes].find(
          (r): r is PromiseRejectedResult => r.status === 'rejected'
        );
        setError(
          extractApiErrorMessage(
            firstRejected?.reason,
            'Unable to load student records from backend service. Please check connectivity and try again.'
          )
        );
      }
    } catch (err: unknown) {
      if (fetchReqIdRef.current !== reqId) return;
      setError(extractApiErrorMessage(err, 'An unexpected error occurred while fetching portal data.'));
    } finally {
      if (fetchReqIdRef.current === reqId) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchStudentData();
  }, [fetchStudentData]);

  // Calculations for safe stats
  const overallAttendancePct = attendance?.overall?.attendancePercentage ?? 0;
  const totalCoursesCount = courses.length;
  const overallMarksPct = marks?.summary?.overallPercentage;
  const activeNoticesCount = notices.length;

  // Course table columns definition
  const courseColumns: Column<EnrolledCourse>[] = [
    {
      key: 'courseCode',
      header: 'Course Code',
      width: '130px',
      render: (item) => (
        <span className="font-semibold text-primary" style={{ fontFamily: 'var(--font-mono)' }}>
          {item.courseCode}
        </span>
      ),
    },
    {
      key: 'courseName',
      header: 'Course Name',
      render: (item) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.courseName}</div>
          {item.description && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {item.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Dept & Sem',
      render: (item) => (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {item.department} • Sem {item.semester}
        </span>
      ),
    },
    {
      key: 'credits',
      header: 'Credits',
      align: 'center',
      width: '80px',
      render: (item) => <Badge variant="neutral">{item.credits} Cr</Badge>,
    },
    {
      key: 'teacherName',
      header: 'Instructor',
      render: (item) => {
        const teacherName = item.teacherName || item.instructor?.name;
        const teacherDesignation = item.teacherDesignation || item.instructor?.designation;
        return teacherName ? (
          <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{teacherName}</div>
            {teacherDesignation && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{teacherDesignation}</div>
            )}
          </div>
        ) : (
          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.85rem' }}>
            To be announced
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      width: '110px',
      render: (item) => {
        const status = (item.status || item.enrollmentStatus || 'enrolled').toLowerCase();
        return (
          <Badge
            variant={status === 'enrolled' ? 'success' : status === 'completed' ? 'primary' : 'warning'}
          >
            {status.toUpperCase()}
          </Badge>
        );
      },
    },
  ];

  // Marks table columns definition
  const markColumns: Column<StudentMarkRecord>[] = [
    {
      key: 'course',
      header: 'Course',
      render: (item) => (
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--color-primary-400)', marginRight: '6px' }}>
            {item.courseCode}
          </span>
          <span style={{ fontWeight: 500 }}>{item.courseName}</span>
        </div>
      ),
    },
    {
      key: 'assessmentTitle',
      header: 'Assessment',
      render: (item) => (
        <div>
          <div style={{ fontWeight: 600 }}>{item.assessmentTitle}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span style={{ textTransform: 'capitalize' }}>{item.assessmentType}</span>
            {item.assessmentDate && ` • ${new Date(item.assessmentDate).toLocaleDateString()}`}
          </div>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      align: 'center',
      render: (item) => (
        <div style={{ fontWeight: 600 }}>
          <span>{item.marksObtained}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}> / {item.maxMarks}</span>
        </div>
      ),
    },
    {
      key: 'percentage',
      header: 'Percentage',
      width: '160px',
      render: (item) => (
        <ProgressBar
          value={item.percentage}
          max={100}
          size="sm"
          variant="auto"
          showPercentage={true}
        />
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (item) => (
        <span style={{ fontSize: '0.85rem', color: item.remarks ? 'var(--text-muted)' : 'var(--text-muted)' }}>
          {item.remarks || '—'}
        </span>
      ),
    },
  ];

  // Render initial loading state
  if (isLoading) {
    return (
      <div className="student-portal-container" style={{ padding: '1.5rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <SkeletonLoader lines={1} type="text" style={{ width: '220px', height: '28px', marginBottom: '8px' }} />
            <SkeletonLoader lines={1} type="text" style={{ width: '340px', height: '18px' }} />
          </div>
        </div>
        <SkeletonLoader type="stat-grid" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="card" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="table-row" lines={5} />
      </div>
    );
  }

  return (
    <div className="student-portal-container" style={{ position: 'relative', zIndex: 1, padding: '1rem 0 3rem' }}>
      {/* ── 1. Header & Actions ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Badge variant="primary" icon={<GraduationCap size={14} />}>
              Student Portal
            </Badge>
            {profile?.department && (
              <Badge variant="neutral">
                {profile.department}
              </Badge>
            )}
            {profile?.semester && (
              <Badge variant="neutral">
                Semester {profile.semester}
              </Badge>
            )}
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text-main)', margin: '0 0 0.5rem' }}>
            Welcome back, {profile?.firstName ? `${profile.firstName} ${profile.lastName}` : user?.email?.split('@')[0]}!
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
            <span>Enrollment No: <strong style={{ color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>{profile?.enrollmentNumber || 'Pending'}</strong></span>
            <span>•</span>
            <span>Email: <strong style={{ color: 'var(--text-main)' }}>{profile?.email || user?.email}</strong></span>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => fetchStudentData(true)}
            disabled={isRefreshing}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            title="Refresh academic records"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync Records'}</span>
          </button>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <Alert type="danger" title="Academic Synchronization Error" onClose={() => setError(null)} className="mb-6">
          {error}
        </Alert>
      )}

      {/* Attendance Compliance Warning Alert */}
      {attendance && overallAttendancePct < 75 && (
        <Alert
          type={overallAttendancePct < 60 ? 'danger' : 'warning'}
          title="Attendance Requirement Alert (Minimum 75%)"
          className="mb-6"
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              Your cumulative attendance is currently at <strong>{overallAttendancePct}%</strong>.
              University academic policy requires a strict minimum attendance of <strong>75%</strong> to remain eligible for end-semester examinations.
              Please coordinate with your respective course faculty.
            </div>
          </div>
        </Alert>
      )}

      {/* ── 2. Top-Level Metric Summary Cards ── */}
      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <StatCard
          label="Enrolled Courses"
          value={totalCoursesCount}
          icon={<BookOpen size={24} />}
          subtext="Current active term"
          colorAccent="cyan"
        />

        <StatCard
          label="Overall Attendance"
          value={attendance ? `${overallAttendancePct}%` : 'N/A'}
          icon={<CalendarCheck size={24} />}
          subtext={
            attendance
              ? `${attendance.overall.presentCount} of ${attendance.overall.totalSessions} sessions attended`
              : 'No sessions held'
          }
          trend={
            attendance
              ? {
                  value: overallAttendancePct >= 75 ? 'Safe (≥75%)' : overallAttendancePct >= 60 ? 'Warning (<75%)' : 'Critical (<60%)',
                  isPositive: overallAttendancePct >= 75,
                }
              : undefined
          }
          colorAccent={overallAttendancePct >= 75 ? 'emerald' : overallAttendancePct >= 60 ? 'amber' : 'rose'}
        />

        <StatCard
          label="Overall Assessment Avg"
          value={overallMarksPct !== undefined && overallMarksPct !== null ? `${overallMarksPct}%` : 'N/A'}
          icon={<Award size={24} />}
          subtext={
            marks
              ? `${marks.summary.totalAssessments} graded assessment${marks.summary.totalAssessments === 1 ? '' : 's'}`
              : 'No assessments'
          }
          colorAccent="violet"
        />

        <StatCard
          label="Campus Notices"
          value={activeNoticesCount}
          icon={<Bell size={24} />}
          subtext="Announcements for your role"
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
          Comprehensive Overview
        </button>
        <button
          type="button"
          onClick={() => switchTab('courses')}
          className={`tab-btn ${activeTab === 'courses' ? 'tab-btn-active' : ''}`}
        >
          Courses ({courses.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('attendance')}
          className={`tab-btn ${activeTab === 'attendance' ? 'tab-btn-active' : ''}`}
        >
          Attendance Breakdown
        </button>
        <button
          type="button"
          onClick={() => switchTab('marks')}
          className={`tab-btn ${activeTab === 'marks' ? 'tab-btn-active' : ''}`}
        >
          Marks & Assessments ({marks?.records?.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => switchTab('notices')}
          className={`tab-btn ${activeTab === 'notices' ? 'tab-btn-active' : ''}`}
        >
          Campus Notices ({notices.length})
        </button>
      </div>

      {/* ── 4. Main Tab Content ── */}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '1.5rem' }}>
          {/* Left Column: Profile Card + Attendance Summary */}
          <div style={{ gridColumn: 'span 12', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Student Profile Identity Card */}
            <GlassCard hoverEffect={false} className="p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--color-primary-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                    {profile?.firstName ? profile.firstName[0].toUpperCase() : 'S'}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                      Student Profile
                    </h2>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Verified Academic Identity</span>
                  </div>
                </div>
                <Badge variant="success">Active Student</Badge>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <User size={18} style={{ color: 'var(--color-primary-400)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Full Name</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {profile?.firstName ? `${profile.firstName} ${profile.lastName}` : '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Hash size={18} style={{ color: 'var(--color-primary-400)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Enrollment ID</div>
                    <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                      {profile?.enrollmentNumber || '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Mail size={18} style={{ color: 'var(--color-primary-400)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email Address</div>
                    <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile?.email || user?.email}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Building size={18} style={{ color: 'var(--color-primary-400)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Department & Semester</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {profile?.department || '—'} • Sem {profile?.semester ?? '—'}
                    </div>
                  </div>
                </div>

                {profile?.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Phone size={18} style={{ color: 'var(--color-primary-400)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Contact Phone</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile.phone}</div>
                    </div>
                  </div>
                )}

                {profile?.admissionDate && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Calendar size={18} style={{ color: 'var(--color-primary-400)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Admission Date</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                        {new Date(profile.admissionDate).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                )}

                {profile?.gender && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <User size={18} style={{ color: 'var(--color-primary-400)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gender</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)', textTransform: 'capitalize' }}>
                        {profile.gender}
                      </div>
                    </div>
                  </div>
                )}

                {profile?.address && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <MapPin size={18} style={{ color: 'var(--color-primary-400)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Residential Address</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile.address}</div>
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Attendance Progress Quick View */}
            <GlassCard hoverEffect={false} className="p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Attendance Summary by Course
                </h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Threshold: <strong>75%</strong>
                </span>
              </div>

              {!attendance || attendance.byCourse.length === 0 ? (
                <EmptyState
                  title="No Attendance Records"
                  description="No course attendance sessions have been logged by faculty for your classes yet."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {attendance.byCourse.map((c) => (
                    <div key={c.courseId} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                        <div>
                          <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary-400)', marginRight: '6px' }}>
                            {c.courseCode}
                          </strong>
                          <span>{c.courseName}</span>
                        </div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {c.presentCount} / {c.totalSessions} sessions ({c.attendancePercentage}%)
                        </span>
                      </div>
                      <ProgressBar
                        value={c.attendancePercentage}
                        max={100}
                        size="md"
                        variant="auto"
                        showPercentage={false}
                      />
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            {/* Recent Notices Feed */}
            <GlassCard hoverEffect={false} className="p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Latest Campus Announcements
                </h3>
                <Badge variant="neutral">{notices.length} Active</Badge>
              </div>

              {notices.length === 0 ? (
                <EmptyState
                  title="No Campus Notices"
                  description="There are currently no active announcements published for students."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {notices.slice(0, 3).map((notice) => (
                    <div
                      key={notice.id}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          {notice.title}
                        </h4>
                        <Badge variant="info" size="sm">
                          {notice.targetRole.toUpperCase()}
                        </Badge>
                      </div>
                      <p style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {notice.content}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span>Published by {notice.publisherName} ({notice.publisherRole})</span>
                        <span>{new Date(notice.publishDate || notice.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

          </div>
        </div>
      )}

      {/* TAB 2: ENROLLED COURSES */}
      {activeTab === 'courses' && (
        <GlassCard hoverEffect={false} className="p-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Enrolled Course Curriculum
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Current academic courses and assigned faculty instruction
              </p>
            </div>
            <Badge variant="primary">{courses.length} Registered Courses</Badge>
          </div>

          <DataTable<EnrolledCourse>
            columns={courseColumns}
            data={courses}
            keyExtractor={(item) => item.courseId}
            emptyMessage="No Enrolled Courses Found"
            emptyDescription="You are currently not enrolled in any courses for this academic semester. Please consult your academic coordinator."
          />
        </GlassCard>
      )}

      {/* TAB 3: ATTENDANCE DETAILED BREAKDOWN */}
      {activeTab === 'attendance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Overall Stats Card */}
          <GlassCard hoverEffect={false} className="p-6">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.25rem', color: 'var(--text-main)' }}>
              Overall Attendance Compliance Overview
            </h3>

            {!attendance ? (
              <EmptyState title="No Attendance Recorded" description="No attendance sessions have been logged yet." />
            ) : (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Sessions Held</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px' }}>
                      {attendance.overall.totalSessions}
                    </div>
                  </div>

                  <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-success)' }}>Present Count</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-success)', marginTop: '4px' }}>
                      {attendance.overall.presentCount}
                    </div>
                  </div>

                  <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-danger)' }}>Absent Count</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-danger)', marginTop: '4px' }}>
                      {attendance.overall.absentCount}
                    </div>
                  </div>

                  {attendance.overall.lateCount !== undefined && (
                    <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-warning)' }}>Late Count</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-warning)', marginTop: '4px' }}>
                        {attendance.overall.lateCount}
                      </div>
                    </div>
                  )}

                  <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-primary-400)' }}>Compliance Status</div>
                    <div style={{ marginTop: '4px' }}>
                      <Badge variant={overallAttendancePct >= 75 ? 'success' : overallAttendancePct >= 60 ? 'warning' : 'danger'}>
                        {overallAttendancePct >= 75 ? 'Eligible (≥75%)' : 'Ineligible (<75%)'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Aggregate Attendance Rate</span>
                  <span style={{ fontWeight: 700, fontSize: '1.1rem', color: overallAttendancePct >= 75 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {overallAttendancePct}%
                  </span>
                </div>
                <ProgressBar value={overallAttendancePct} max={100} size="lg" variant="auto" showPercentage={false} />
              </div>
            )}
          </GlassCard>

          {/* Subject-Wise Attendance Detail Cards */}
          <GlassCard hoverEffect={false} className="p-6">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.25rem', color: 'var(--text-main)' }}>
              Subject-Wise Breakdown
            </h3>

            {!attendance || attendance.byCourse.length === 0 ? (
              <EmptyState title="No Subject Attendance Data" description="No course attendance sessions have been logged yet." />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '1.25rem' }}>
                {attendance.byCourse.map((c) => (
                  <div
                    key={c.courseId}
                    style={{
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-primary-400)', fontSize: '0.9rem' }}>
                          {c.courseCode}
                        </span>
                        <Badge variant={c.attendancePercentage >= 75 ? 'success' : c.attendancePercentage >= 60 ? 'warning' : 'danger'} size="sm">
                          {c.attendancePercentage}%
                        </Badge>
                      </div>
                      <h4 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {c.courseName}
                      </h4>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                        <span>Present: {c.presentCount}</span>
                        <span>Absent: {c.absentCount}</span>
                        {c.lateCount !== undefined && <span>Late: {c.lateCount}</span>}
                        <span>Total: {c.totalSessions}</span>
                      </div>
                      <ProgressBar value={c.attendancePercentage} max={100} size="sm" variant="auto" showPercentage={false} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* TAB 4: MARKS & ASSESSMENTS */}
      {activeTab === 'marks' && (
        <GlassCard hoverEffect={false} className="p-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Assessment Marks & Academic Evaluation
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Itemized grading records received across active coursework
              </p>
            </div>
            {marks?.summary && (
              <Badge variant="primary">
                Aggregate: {marks.summary.overallPercentage}% ({marks.summary.totalMarksObtained} / {marks.summary.totalMaxMarks})
              </Badge>
            )}
          </div>

          <DataTable<StudentMarkRecord>
            columns={markColumns}
            data={marks?.records || []}
            keyExtractor={(item) => item.markId}
            emptyMessage="No Marks Recorded"
            emptyDescription="No assessment results have been published for your profile yet."
          />
        </GlassCard>
      )}

      {/* TAB 5: CAMPUS NOTICES */}
      {activeTab === 'notices' && (
        <GlassCard hoverEffect={false} className="p-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Campus Notices & Announcements
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Official communications directed to students and the academic community
              </p>
            </div>
            <Badge variant="neutral">{notices.length} Published</Badge>
          </div>

          {notices.length === 0 ? (
            <EmptyState
              title="No Notices Available"
              description="There are currently no active announcements published for your role."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {notices.map((notice) => (
                <div
                  key={notice.id}
                  style={{
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <h4 style={{ margin: '0 0 0.25rem', fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {notice.title}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        <span>Published by <strong>{notice.publisherName}</strong> ({notice.publisherRole})</span>
                        <span>•</span>
                        <span>{new Date(notice.publishDate || notice.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <Badge variant="info">Target: {notice.targetRole.toUpperCase()}</Badge>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                    {notice.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
};
