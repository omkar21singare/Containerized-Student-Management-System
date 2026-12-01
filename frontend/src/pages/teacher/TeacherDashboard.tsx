import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  CalendarCheck,
  Award,
  Bell,
  RefreshCw,
  PlusCircle,
  CheckSquare,
  User,
  Mail,
  Hash,
  Building,
  GraduationCap,
  Phone,
  Briefcase,
  Layers,
  ChevronDown,
  Send,
} from 'lucide-react';
import {
  getTeacherProfile,
  getTeacherCourses,
  getCourseStudents,
  recordCourseAttendance,
  getCourseAttendanceHistory,
  TeacherProfile,
  AssignedCourse,
  CourseStudent,
  CourseAttendanceSession,
  AttendanceRecordInput,
} from '../../services/teachers.api';
import {
  getCourseAssessments,
  createCourseAssessment,
  getAssessmentMarks,
  recordAssessmentMarks,
  AssessmentItem,
  AssessmentMarksResponse,
  MarkRecordInput,
  CreateAssessmentPayload,
} from '../../services/assessments.api';
import {
  listNotices,
  createNotice,
  NoticeItem,
  CreateNoticePayload,
} from '../../services/notices.api';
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
  Modal,
} from '../../components/common';

type TeacherTab = 'overview' | 'roster' | 'attendance' | 'assessments' | 'notices';

const TEACHER_HASH_TO_TAB: Record<string, TeacherTab> = {
  '': 'overview',
  '#classes': 'overview',
  '#roster': 'roster',
  '#attendance': 'attendance',
  '#assessments': 'assessments',
  '#notices': 'notices',
};

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Faculty core data
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [courses, setCourses] = useState<AssignedCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);

  // Active course specific datasets
  const [roster, setRoster] = useState<CourseStudent[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<CourseAttendanceSession[]>([]);
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<number | null>(null);
  const [assessmentMarksData, setAssessmentMarksData] = useState<AssessmentMarksResponse | null>(null);

  // Campus notices
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  // Loading & status states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isRosterLoading, setIsRosterLoading] = useState<boolean>(false);
  const [isMarksLoading, setIsMarksLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [marksError, setMarksError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  // Request sequence guards to prevent stale async responses overwriting newer selections
  const facultyReqIdRef = useRef<number>(0);
  const courseReqIdRef = useRef<number>(0);
  const marksReqIdRef = useRef<number>(0);

  // Tab navigation
  const [activeTab, setActiveTab] = useState<TeacherTab>(
    () => TEACHER_HASH_TO_TAB[location.hash] || 'overview'
  );

  useEffect(() => {
    const mapped = TEACHER_HASH_TO_TAB[location.hash];
    if (mapped) {
      setActiveTab(mapped);
    }
  }, [location.hash]);

  const switchTab = (tab: TeacherTab) => {
    setActiveTab(tab);
    const targetHash = tab === 'overview' ? '' : `#${tab}`;
    if (location.hash !== targetHash) {
      navigate(`/teacher${targetHash}`, { replace: true });
    }
  };

  // Search in roster
  const [rosterSearch, setRosterSearch] = useState<string>('');

  // ── Modals State ──
  // 1. Attendance marker modal
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState<boolean>(false);
  const [sessionDate, setSessionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceInputs, setAttendanceInputs] = useState<Record<number, 'present' | 'absent' | 'late'>>({});
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState<boolean>(false);
  const [attendanceModalError, setAttendanceModalError] = useState<string | null>(null);

  // 2. Assessment creation modal
  const [isAssessmentModalOpen, setIsAssessmentModalOpen] = useState<boolean>(false);
  const [assessmentPayload, setAssessmentPayload] = useState<CreateAssessmentPayload>({
    title: '',
    type: 'assignment',
    maxMarks: 100,
    assessmentDate: new Date().toISOString().split('T')[0],
  });
  const [isSubmittingAssessment, setIsSubmittingAssessment] = useState<boolean>(false);
  const [assessmentModalError, setAssessmentModalError] = useState<string | null>(null);

  // 3. Marks entry/update modal
  const [isMarksModalOpen, setIsMarksModalOpen] = useState<boolean>(false);
  const [marksInputs, setMarksInputs] = useState<Record<number, { marksObtained: number | string; remarks: string }>>({});
  const [isSubmittingMarks, setIsSubmittingMarks] = useState<boolean>(false);
  const [marksModalError, setMarksModalError] = useState<string | null>(null);

  // 4. Publish notice modal (teachers authorized for target 'student')
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState<boolean>(false);
  const [noticePayload, setNoticePayload] = useState<CreateNoticePayload>({
    title: '',
    content: '',
    targetRole: 'student',
  });
  const [isSubmittingNotice, setIsSubmittingNotice] = useState<boolean>(false);
  const [noticeModalError, setNoticeModalError] = useState<string | null>(null);

  // ── Initial Faculty Data Loading ──
  const loadFacultyData = useCallback(async (isRefreshAction = false) => {
    const reqId = ++facultyReqIdRef.current;
    if (isRefreshAction) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [profileRes, coursesRes, noticesRes] = await Promise.allSettled([
        getTeacherProfile(),
        getTeacherCourses(),
        listNotices(),
      ]);

      if (facultyReqIdRef.current !== reqId) return;

      const failedErrors: string[] = [];

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      } else {
        failedErrors.push(extractApiErrorMessage(profileRes.reason, 'Failed to load teacher profile.'));
      }

      if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value)) {
        const loadedCourses = coursesRes.value;
        setCourses(loadedCourses);
        // Default select first assigned course if none selected or if selected is not in list
        if (loadedCourses.length > 0) {
          setSelectedCourseId((prev) => {
            if (prev && loadedCourses.some((c) => c.courseId === prev)) {
              return prev;
            }
            return loadedCourses[0].courseId;
          });
        } else {
          setSelectedCourseId(null);
        }
      } else {
        setCourses([]);
        setSelectedCourseId(null);
        if (coursesRes.status === 'rejected') {
          failedErrors.push(extractApiErrorMessage(coursesRes.reason, 'Failed to load assigned courses.'));
        }
      }

      if (noticesRes.status === 'fulfilled' && Array.isArray(noticesRes.value)) {
        setNotices(noticesRes.value);
      } else {
        setNotices([]);
        if (noticesRes.status === 'rejected') {
          failedErrors.push(extractApiErrorMessage(noticesRes.reason, 'Failed to load campus notices.'));
        }
      }

      if (failedErrors.length > 0) {
        setError(failedErrors[0]);
      }
    } catch (err: unknown) {
      if (facultyReqIdRef.current !== reqId) return;
      setError(extractApiErrorMessage(err, 'Failed to fetch faculty records.'));
    } finally {
      if (facultyReqIdRef.current === reqId) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadFacultyData();
  }, [loadFacultyData]);

  // ── Selected Course Details Loader ──
  const loadCourseData = useCallback(async (courseId: number) => {
    const reqId = ++courseReqIdRef.current;
    setIsRosterLoading(true);
    setCourseError(null);
    setMarksError(null);

    // Reset course-scoped views immediately so stale data from previous course is not shown while loading
    setRoster([]);
    setAttendanceSessions([]);
    setAssessments([]);
    setSelectedAssessmentId(null);
    setAssessmentMarksData(null);
    setMarksInputs({});

    try {
      const [rosterRes, attendanceRes, assessmentsRes] = await Promise.allSettled([
        getCourseStudents(courseId),
        getCourseAttendanceHistory(courseId),
        getCourseAssessments(courseId),
      ]);

      if (courseReqIdRef.current !== reqId) return;

      const failedErrors: string[] = [];

      if (rosterRes.status === 'fulfilled' && Array.isArray(rosterRes.value)) {
        setRoster(rosterRes.value);
        // Pre-fill default attendance state for each student to 'present'
        const defaults: Record<number, 'present' | 'absent' | 'late'> = {};
        rosterRes.value.forEach((s) => {
          defaults[s.studentId] = 'present';
        });
        setAttendanceInputs(defaults);
      } else {
        setRoster([]);
        if (rosterRes.status === 'rejected') {
          failedErrors.push(extractApiErrorMessage(rosterRes.reason, 'Failed to load course student roster.'));
        }
      }

      if (attendanceRes.status === 'fulfilled' && Array.isArray(attendanceRes.value)) {
        setAttendanceSessions(attendanceRes.value);
      } else {
        setAttendanceSessions([]);
        if (attendanceRes.status === 'rejected') {
          failedErrors.push(extractApiErrorMessage(attendanceRes.reason, 'Failed to load attendance history.'));
        }
      }

      if (assessmentsRes.status === 'fulfilled' && Array.isArray(assessmentsRes.value)) {
        const loadedAssessments = assessmentsRes.value;
        setAssessments(loadedAssessments);
        if (loadedAssessments.length > 0) {
          setSelectedAssessmentId(loadedAssessments[0].id);
        } else {
          setSelectedAssessmentId(null);
          setAssessmentMarksData(null);
        }
      } else {
        setAssessments([]);
        setSelectedAssessmentId(null);
        setAssessmentMarksData(null);
        if (assessmentsRes.status === 'rejected') {
          failedErrors.push(extractApiErrorMessage(assessmentsRes.reason, 'Failed to load course assessments.'));
        }
      }

      if (failedErrors.length > 0) {
        setCourseError(failedErrors[0]);
      }
    } catch (err: unknown) {
      if (courseReqIdRef.current !== reqId) return;
      setCourseError(extractApiErrorMessage(err, 'Failed to load course details.'));
    } finally {
      if (courseReqIdRef.current === reqId) {
        setIsRosterLoading(false);
      }
    }
  }, []);

  // Trigger loading when selected course changes
  useEffect(() => {
    if (selectedCourseId) {
      loadCourseData(selectedCourseId);
    } else {
      courseReqIdRef.current += 1;
      marksReqIdRef.current += 1;
      setIsRosterLoading(false);
      setIsMarksLoading(false);
      setCourseError(null);
      setMarksError(null);
      setRoster([]);
      setAttendanceSessions([]);
      setAssessments([]);
      setSelectedAssessmentId(null);
      setAssessmentMarksData(null);
      setMarksInputs({});
    }
  }, [selectedCourseId, loadCourseData]);

  // ── Assessment Marks Loader ──
  const loadAssessmentMarks = useCallback(async (assessmentId: number) => {
    const reqId = ++marksReqIdRef.current;
    setIsMarksLoading(true);
    setMarksError(null);
    setAssessmentMarksData(null);
    setMarksInputs({});

    try {
      const res = await getAssessmentMarks(assessmentId);
      if (marksReqIdRef.current !== reqId) return;

      setAssessmentMarksData(res);
      // Pre-fill existing marks inputs
      const markInputsMap: Record<number, { marksObtained: number | string; remarks: string }> = {};
      if (Array.isArray(res.records)) {
        res.records.forEach((r) => {
          markInputsMap[r.studentId] = {
            marksObtained: r.marksObtained,
            remarks: r.remarks || '',
          };
        });
      }
      setMarksInputs(markInputsMap);
    } catch (err: unknown) {
      if (marksReqIdRef.current !== reqId) return;
      setAssessmentMarksData(null);
      setMarksError(extractApiErrorMessage(err, 'Failed to load assessment marks.'));
    } finally {
      if (marksReqIdRef.current === reqId) {
        setIsMarksLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (selectedAssessmentId) {
      loadAssessmentMarks(selectedAssessmentId);
    } else {
      marksReqIdRef.current += 1;
      setIsMarksLoading(false);
      setMarksError(null);
      setAssessmentMarksData(null);
      setMarksInputs({});
    }
  }, [selectedAssessmentId, loadAssessmentMarks]);

  // Selected course object
  const currentCourse = useMemo(() => {
    return courses.find((c) => c.courseId === selectedCourseId) || null;
  }, [courses, selectedCourseId]);

  // Selected assessment object & active metadata (falls back to selectedAssessment when marks records are empty/loading)
  const selectedAssessment = useMemo(() => {
    return assessments.find((a) => a.id === selectedAssessmentId) || null;
  }, [assessments, selectedAssessmentId]);

  const activeAssessmentTitle =
    assessmentMarksData?.title || selectedAssessment?.title || 'Assessment Details';
  const activeMaxMarks =
    assessmentMarksData?.maxMarks ?? selectedAssessment?.maxMarks ?? 0;

  // Filtered roster
  const filteredRoster = useMemo(() => {
    if (!rosterSearch.trim()) return roster;
    const q = rosterSearch.toLowerCase();
    return roster.filter(
      (s) =>
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        s.enrollmentNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [roster, rosterSearch]);

  // Aggregate stats
  const totalStudentsCount = useMemo(() => {
    return courses.reduce((acc, c) => acc + (c.enrolledStudentsCount || 0), 0);
  }, [courses]);

  const totalSessionsCount = useMemo(() => {
    return attendanceSessions.length;
  }, [attendanceSessions]);

  // ── Modal Openers ──
  const openAttendanceModal = () => {
    setAttendanceModalError(null);
    setIsAttendanceModalOpen(true);
  };

  const openAssessmentModal = () => {
    setAssessmentModalError(null);
    setIsAssessmentModalOpen(true);
  };

  const openMarksModal = () => {
    setMarksModalError(null);
    setIsMarksModalOpen(true);
  };

  const openNoticeModal = () => {
    setNoticeModalError(null);
    setIsNoticeModalOpen(true);
  };

  // ── Submit Attendance Handler ──
  const handleAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;

    if (roster.length === 0) {
      setAttendanceModalError('Cannot record attendance: Course roster is empty.');
      return;
    }

    const payloadRecords: AttendanceRecordInput[] = roster.map((s) => ({
      studentId: s.studentId,
      status: attendanceInputs[s.studentId] || 'present',
    }));

    setIsSubmittingAttendance(true);
    setAttendanceModalError(null);

    try {
      const result = await recordCourseAttendance(selectedCourseId, sessionDate, payloadRecords);
      setFeedbackSuccess(
        `Successfully logged attendance for session date ${result.sessionDate} (${result.totalStudentsRecorded} students recorded).`
      );
      setIsAttendanceModalOpen(false);
      // Refresh course attendance sessions
      await loadCourseData(selectedCourseId);
    } catch (err: unknown) {
      setAttendanceModalError(extractApiErrorMessage(err, 'Failed to record attendance session.'));
    } finally {
      setIsSubmittingAttendance(false);
    }
  };

  // ── Create Assessment Handler ──
  const handleCreateAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;

    if (assessmentPayload.title.trim().length < 3) {
      setAssessmentModalError('Assessment title must be at least 3 characters.');
      return;
    }

    if (!Number.isFinite(assessmentPayload.maxMarks) || assessmentPayload.maxMarks <= 0 || assessmentPayload.maxMarks > 1000) {
      setAssessmentModalError('Maximum marks must be greater than 0 and at most 1000.');
      return;
    }

    setIsSubmittingAssessment(true);
    setAssessmentModalError(null);

    try {
      const newAssessment = await createCourseAssessment(selectedCourseId, {
        ...assessmentPayload,
        title: assessmentPayload.title.trim(),
      });
      setFeedbackSuccess(`Assessment "${newAssessment.title}" created successfully.`);
      setIsAssessmentModalOpen(false);
      setAssessmentPayload({
        title: '',
        type: 'assignment',
        maxMarks: 100,
        assessmentDate: new Date().toISOString().split('T')[0],
      });
      // Refresh assessments list and select the newly created assessment
      await loadCourseData(selectedCourseId);
      setSelectedAssessmentId(newAssessment.id);
    } catch (err: unknown) {
      setAssessmentModalError(extractApiErrorMessage(err, 'Failed to create assessment.'));
    } finally {
      setIsSubmittingAssessment(false);
    }
  };

  // ── Submit Marks Handler ──
  const handleMarksSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessmentId || activeMaxMarks <= 0) {
      setMarksModalError('Unable to determine assessment details. Please reload and try again.');
      return;
    }

    const recordsToSubmit: MarkRecordInput[] = [];

    for (const student of roster) {
      const input = marksInputs[student.studentId];
      const rawValue = input?.marksObtained;
      if (rawValue !== undefined && rawValue !== null && String(rawValue).trim() !== '') {
        const score = Number(rawValue);
        if (!Number.isFinite(score) || score < 0 || score > activeMaxMarks) {
          setMarksModalError(
            `Invalid marks for student ${student.firstName} ${student.lastName}. Must be between 0 and ${activeMaxMarks}.`
          );
          return;
        }
        recordsToSubmit.push({
          studentId: student.studentId,
          marksObtained: score,
          remarks: input?.remarks ? input.remarks.trim() : undefined,
        });
      }
    }

    if (recordsToSubmit.length === 0) {
      setMarksModalError('Please enter marks for at least one student before submitting.');
      return;
    }

    setIsSubmittingMarks(true);
    setMarksModalError(null);

    try {
      const res = await recordAssessmentMarks(selectedAssessmentId, recordsToSubmit);
      setFeedbackSuccess(`Successfully recorded marks for ${res.count} student(s).`);
      setIsMarksModalOpen(false);
      await loadAssessmentMarks(selectedAssessmentId);
    } catch (err: unknown) {
      setMarksModalError(extractApiErrorMessage(err, 'Failed to submit assessment marks.'));
    } finally {
      setIsSubmittingMarks(false);
    }
  };

  // ── Publish Notice Handler ──
  const handleNoticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticePayload.title.trim() || !noticePayload.content.trim()) {
      setNoticeModalError('Both title and announcement content are required.');
      return;
    }

    setIsSubmittingNotice(true);
    setNoticeModalError(null);

    try {
      const created = await createNotice({
        ...noticePayload,
        title: noticePayload.title.trim(),
        content: noticePayload.content.trim(),
      });
      setFeedbackSuccess(`Notice "${created.title}" published successfully.`);
      setIsNoticeModalOpen(false);
      setNoticePayload({
        title: '',
        content: '',
        targetRole: 'student',
      });
      // Refresh notices
      const updated = await listNotices();
      setNotices(updated);
    } catch (err: unknown) {
      setNoticeModalError(extractApiErrorMessage(err, 'Failed to publish campus notice.'));
    } finally {
      setIsSubmittingNotice(false);
    }
  };

  // ── Roster Table Columns ──
  const rosterColumns: Column<CourseStudent>[] = [
    {
      key: 'enrollmentNumber',
      header: 'Enrollment ID',
      width: '140px',
      render: (item) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary-400)' }}>
          {item.enrollmentNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student Name',
      render: (item) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            {item.firstName} {item.lastName}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.email}</div>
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
      key: 'enrolledAt',
      header: 'Enrolled On',
      render: (item) => (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {new Date(item.enrolledAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'enrollmentStatus',
      header: 'Enrollment Status',
      align: 'center',
      width: '120px',
      render: (item) => {
        const status = (item.enrollmentStatus || 'enrolled').toLowerCase();
        return (
          <Badge variant={status === 'enrolled' ? 'success' : status === 'completed' ? 'primary' : 'warning'}>
            {status.toUpperCase()}
          </Badge>
        );
      },
    },
  ];

  // ── Attendance Session Table Columns ──
  const attendanceColumns: Column<CourseAttendanceSession>[] = [
    {
      key: 'sessionDate',
      header: 'Session Date',
      render: (item) => (
        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
          {new Date(item.sessionDate).toLocaleDateString(undefined, {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </div>
      ),
    },
    {
      key: 'totalStudents',
      header: 'Total Students',
      align: 'center',
      render: (item) => <span style={{ fontWeight: 500 }}>{item.totalStudents}</span>,
    },
    {
      key: 'presentCount',
      header: 'Present',
      align: 'center',
      render: (item) => (
        <Badge variant="success" size="sm">
          {item.presentCount}
        </Badge>
      ),
    },
    {
      key: 'absentCount',
      header: 'Absent',
      align: 'center',
      render: (item) => (
        <Badge variant={item.absentCount > 0 ? 'danger' : 'neutral'} size="sm">
          {item.absentCount}
        </Badge>
      ),
    },
    {
      key: 'lateCount',
      header: 'Late',
      align: 'center',
      render: (item) => (
        <Badge variant={item.lateCount > 0 ? 'warning' : 'neutral'} size="sm">
          {item.lateCount}
        </Badge>
      ),
    },
    {
      key: 'attendanceRate',
      header: 'Session Turnout',
      width: '160px',
      render: (item) => {
        const pct =
          typeof item.attendancePercentage === 'number'
            ? Math.round(item.attendancePercentage)
            : item.totalStudents > 0
              ? Math.round((item.presentCount / item.totalStudents) * 100)
              : 0;
        return (
          <ProgressBar
            value={pct}
            max={100}
            size="sm"
            variant="auto"
            showPercentage={true}
          />
        );
      },
    },
  ];

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="teacher-portal-container" style={{ padding: '1.5rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <SkeletonLoader lines={1} type="text" style={{ width: '240px', height: '30px', marginBottom: '8px' }} />
            <SkeletonLoader lines={1} type="text" style={{ width: '380px', height: '18px' }} />
          </div>
        </div>
        <SkeletonLoader type="stat-grid" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="card" style={{ marginBottom: '2rem' }} />
        <SkeletonLoader type="table-row" lines={5} />
      </div>
    );
  }

  return (
    <div className="teacher-portal-container" style={{ position: 'relative', zIndex: 1, padding: '1rem 0 3rem' }}>
      {/* ── 1. Header & Quick Actions ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Badge variant="success" icon={<Briefcase size={14} />}>
              Faculty Portal
            </Badge>
            {profile?.department && (
              <Badge variant="neutral">
                {profile.department}
              </Badge>
            )}
            {profile?.designation && (
              <Badge variant="neutral">
                {profile.designation}
              </Badge>
            )}
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text-main)', margin: '0 0 0.5rem' }}>
            Welcome back, {profile?.firstName ? `${profile.firstName} ${profile.lastName}` : user?.email?.split('@')[0]}!
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
            <span>Employee ID: <strong style={{ color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>{profile?.employeeId || 'EMP-FACULTY'}</strong></span>
            <span>•</span>
            <span>Email: <strong style={{ color: 'var(--text-main)' }}>{profile?.email || user?.email}</strong></span>
          </p>
        </div>

        {/* Global Toolbar Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={openNoticeModal}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Send size={15} />
            <span>Publish Notice</span>
          </button>

          <button
            type="button"
            onClick={() => loadFacultyData(true)}
            disabled={isRefreshing}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            title="Refresh faculty assignments"
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Sync Data'}</span>
          </button>
        </div>
      </div>

      {/* ── Banners & Feedback ── */}
      {error && (
        <Alert type="danger" title="System Notice" onClose={() => setError(null)} className="mb-6">
          {error}
        </Alert>
      )}

      {courseError && (
        <Alert type="danger" title="Course Data Error" onClose={() => setCourseError(null)} className="mb-6">
          {courseError}
        </Alert>
      )}

      {feedbackSuccess && (
        <Alert type="success" title="Success" onClose={() => setFeedbackSuccess(null)} className="mb-6">
          {feedbackSuccess}
        </Alert>
      )}

      {/* ── 2. Top-Level Metric Summary Cards ── */}
      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <StatCard
          label="Assigned Courses"
          value={courses.length}
          icon={<BookOpen size={24} />}
          subtext="Active teaching assignments"
          colorAccent="emerald"
        />

        <StatCard
          label="Total Enrolled Students"
          value={totalStudentsCount}
          icon={<Users size={24} />}
          subtext="Across all assigned classes"
          colorAccent="cyan"
        />

        <StatCard
          label="Course Sessions Held"
          value={totalSessionsCount}
          icon={<CalendarCheck size={24} />}
          subtext={currentCourse ? `For ${currentCourse.courseCode}` : 'Select a course'}
          colorAccent="amber"
        />

        <StatCard
          label="Campus Notices"
          value={notices.length}
          icon={<Bell size={24} />}
          subtext="Active announcements feed"
          colorAccent="indigo"
        />
      </div>

      {/* ── 3. Course Selector Bar (Crucial Security & Scope Boundary) ── */}
      <GlassCard hoverEffect={false} className="p-4" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Layers size={20} style={{ color: 'var(--color-primary-400)' }} />
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Active Course Context
              </span>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                {currentCourse ? `${currentCourse.courseCode}: ${currentCourse.courseName}` : 'No course assigned'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <label htmlFor="course-select" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Select Course:
            </label>
            <div style={{ position: 'relative' }}>
              <select
                id="course-select"
                value={selectedCourseId || ''}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="glass-input"
                style={{
                  paddingRight: '2rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  minWidth: '220px',
                  appearance: 'none',
                  cursor: 'pointer',
                }}
              >
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId} style={{ background: '#0f172a', color: '#fff' }}>
                    {c.courseCode} — {c.courseName}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                  color: 'var(--text-muted)',
                }}
              />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* ── 4. Navigation Tabs ── */}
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
          Faculty Overview
        </button>
        <button
          type="button"
          onClick={() => switchTab('roster')}
          className={`tab-btn ${activeTab === 'roster' ? 'tab-btn-active' : ''}`}
        >
          Student Roster ({roster.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('attendance')}
          className={`tab-btn ${activeTab === 'attendance' ? 'tab-btn-active' : ''}`}
        >
          Attendance Management ({attendanceSessions.length} Sessions)
        </button>
        <button
          type="button"
          onClick={() => switchTab('assessments')}
          className={`tab-btn ${activeTab === 'assessments' ? 'tab-btn-active' : ''}`}
        >
          Assessments & Marks ({assessments.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('notices')}
          className={`tab-btn ${activeTab === 'notices' ? 'tab-btn-active' : ''}`}
        >
          Notices Feed ({notices.length})
        </button>
      </div>

      {/* ── 5. Tab Content ── */}

      {/* TAB 1: FACULTY OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '1.5rem' }}>
          {/* Faculty Profile Card */}
          <div style={{ gridColumn: 'span 12' }}>
            <GlassCard hoverEffect={false} className="p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                    {profile?.firstName ? profile.firstName[0].toUpperCase() : 'T'}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                      Faculty Identity Record
                    </h2>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Verified Instructor Credentials</span>
                  </div>
                </div>
                <Badge variant="success">Active Faculty</Badge>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <User size={18} style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Faculty Name</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {profile?.firstName ? `${profile.firstName} ${profile.lastName}` : '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Hash size={18} style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Employee ID</div>
                    <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-main)' }}>
                      {profile?.employeeId || '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Mail size={18} style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Academic Email</div>
                    <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile?.email || user?.email}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Building size={18} style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Department</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{profile?.department || '—'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Briefcase size={18} style={{ color: 'var(--color-success)' }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Designation</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{profile?.designation || '—'}</div>
                  </div>
                </div>

                {profile?.qualification && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <GraduationCap size={18} style={{ color: 'var(--color-success)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Highest Qualification</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile.qualification}</div>
                    </div>
                  </div>
                )}

                {profile?.specialization && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Layers size={18} style={{ color: 'var(--color-success)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Specialization</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile.specialization}</div>
                    </div>
                  </div>
                )}

                {profile?.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Phone size={18} style={{ color: 'var(--color-success)' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Contact Phone</div>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{profile.phone}</div>
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>
          </div>

          {/* Assigned Courses Grid */}
          <div style={{ gridColumn: 'span 12' }}>
            <GlassCard hoverEffect={false} className="p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                    Assigned Course Portfolio
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Official curricula allocated by administration
                  </span>
                </div>
                <Badge variant="primary">{courses.length} Assigned</Badge>
              </div>

              {courses.length === 0 ? (
                <EmptyState
                  title="No Assigned Courses"
                  description="You are currently not assigned as primary instructor to any courses for this term."
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '1.25rem' }}>
                  {courses.map((course) => {
                    const isSelected = course.courseId === selectedCourseId;
                    return (
                      <div
                        key={course.courseId}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedCourseId(course.courseId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedCourseId(course.courseId);
                          }
                        }}
                        style={{
                          padding: '1.25rem',
                          borderRadius: 'var(--radius-md)',
                          background: isSelected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                          border: isSelected ? '1px solid var(--color-success)' : '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '1rem',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-primary-400)', fontSize: '0.9rem' }}>
                              {course.courseCode}
                            </span>
                            <Badge variant={isSelected ? 'success' : 'neutral'} size="sm">
                              {isSelected ? 'Active Context' : 'Select'}
                            </Badge>
                          </div>
                          <h4 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                            {course.courseName}
                          </h4>
                          {course.description && (
                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                              {course.description}
                            </p>
                          )}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                          <span>{course.department} • Sem {course.semester}</span>
                          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {course.enrolledStudentsCount || 0} Students Enrolled
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB 2: STUDENT ROSTER */}
      {activeTab === 'roster' && (
        <GlassCard hoverEffect={false} className="p-6">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Enrolled Class Roster
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Active students registered for {currentCourse?.courseCode} ({currentCourse?.courseName})
              </p>
            </div>

            {/* Search Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Filter by name or ID..."
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  className="glass-input"
                  style={{ minWidth: '240px', fontSize: '0.85rem' }}
                />
              </div>
              <Badge variant="primary">{roster.length} Total Enrolled</Badge>
            </div>
          </div>

          <DataTable<CourseStudent>
            columns={rosterColumns}
            data={filteredRoster}
            keyExtractor={(item) => item.studentId}
            isLoading={isRosterLoading}
            emptyMessage="No Students Enrolled"
            emptyDescription="There are currently no students registered in this course."
          />
        </GlassCard>
      )}

      {/* TAB 3: ATTENDANCE MANAGEMENT */}
      {activeTab === 'attendance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Action Header Card */}
          <GlassCard hoverEffect={false} className="p-6">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Attendance Logging & History
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Conduct and record classroom attendance sessions for {currentCourse?.courseCode}
                </p>
              </div>

              <button
                type="button"
                onClick={openAttendanceModal}
                disabled={roster.length === 0}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <CheckSquare size={16} />
                <span>Mark New Session</span>
              </button>
            </div>
          </GlassCard>

          {/* Attendance History Table */}
          <GlassCard hoverEffect={false} className="p-6">
            <h4 style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 1.25rem', color: 'var(--text-main)' }}>
              Completed Sessions History
            </h4>

            <DataTable<CourseAttendanceSession>
              columns={attendanceColumns}
              data={attendanceSessions}
              keyExtractor={(item) => item.sessionId}
              isLoading={isRosterLoading}
              emptyMessage="No Attendance Sessions Recorded"
              emptyDescription="No attendance sessions have been logged for this course yet. Click 'Mark New Session' to begin."
            />
          </GlassCard>
        </div>
      )}

      {/* TAB 4: ASSESSMENTS & MARKS MANAGEMENT */}
      {activeTab === 'assessments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Assessment Overview & Creator Header */}
          <GlassCard hoverEffect={false} className="p-6">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Assessments & Marks Evaluation
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Create evaluations and record grades for {currentCourse?.courseCode}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={openAssessmentModal}
                  className="btn btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <PlusCircle size={16} />
                  <span>Create Assessment</span>
                </button>

                {selectedAssessmentId && (
                  <button
                    type="button"
                    onClick={openMarksModal}
                    disabled={roster.length === 0}
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    <Award size={16} />
                    <span>Enter / Edit Marks</span>
                  </button>
                )}
              </div>
            </div>
          </GlassCard>

          {/* Assessment Selector & Evaluation Grid */}
          {assessments.length === 0 ? (
            <GlassCard hoverEffect={false} className="p-6">
              <EmptyState
                title="No Assessments Created"
                description="There are currently no assignments, quizzes, or exams scheduled for this course. Click 'Create Assessment' to schedule one."
                action={{
                  label: 'Create First Assessment',
                  onClick: openAssessmentModal,
                }}
              />
            </GlassCard>
          ) : (
            <div className="teacher-assessments-split">
              {/* Left Column: Assessment Selector List */}
              <div className="teacher-assessments-sidebar">
                <GlassCard hoverEffect={false} className="p-4">
                  <h4 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem', color: 'var(--text-main)' }}>
                    Course Assessments ({assessments.length})
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {assessments.map((a) => {
                      const isSelected = a.id === selectedAssessmentId;
                      return (
                        <div
                          key={a.id}
                          role="button"
                          tabIndex={0}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedAssessmentId(a.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedAssessmentId(a.id);
                            }
                          }}
                          style={{
                            padding: '1rem',
                            borderRadius: 'var(--radius-sm)',
                            background: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                            border: isSelected ? '1px solid var(--color-primary-500)' : '1px solid var(--border-subtle)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                              {a.title}
                            </span>
                            <Badge variant="neutral" size="sm">
                              {a.maxMarks} Pts
                            </Badge>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            <span style={{ textTransform: 'capitalize' }}>{a.type}</span>
                            <span>{new Date(a.assessmentDate).toLocaleDateString()}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              </div>

              {/* Right Column: Score Inspection Matrix */}
              <div className="teacher-assessments-main">
                <GlassCard hoverEffect={false} className="p-6">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    <div>
                      <h4 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                        {activeAssessmentTitle}
                      </h4>
                      <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Max Marks: <strong>{activeMaxMarks}</strong> • Graded Records: <strong>{assessmentMarksData?.records?.length || 0}</strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={openMarksModal}
                      disabled={roster.length === 0}
                      className="btn btn-outline"
                      style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                    >
                      Update Scores
                    </button>
                  </div>

                  {marksError && (
                    <Alert type="danger" title="Failed to Load Marks" onClose={() => setMarksError(null)} className="mb-6">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span>{marksError}</span>
                        {selectedAssessmentId && (
                          <button
                            type="button"
                            onClick={() => loadAssessmentMarks(selectedAssessmentId)}
                            className="btn btn-outline"
                            style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    </Alert>
                  )}

                  {isMarksLoading ? (
                    <SkeletonLoader type="table-row" lines={4} />
                  ) : !assessmentMarksData || assessmentMarksData.records.length === 0 ? (
                    <EmptyState
                      title="No Scores Entered"
                      description="Marks have not been recorded for enrolled students on this assessment yet."
                      action={
                        roster.length > 0
                          ? {
                              label: 'Enter Student Marks',
                              onClick: openMarksModal,
                            }
                          : undefined
                      }
                    />
                  ) : (
                    <div className="table-responsive-wrapper">
                      <table className="glass-data-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Enrollment No</th>
                            <th style={{ textAlign: 'center' }}>Score</th>
                            <th style={{ width: '160px' }}>Percentage</th>
                            <th>Remarks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {assessmentMarksData.records.map((r) => (
                            <tr key={r.markId}>
                              <td>
                                <strong style={{ color: 'var(--text-main)' }}>
                                  {r.studentName}
                                </strong>
                              </td>
                              <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                                {r.enrollmentNumber}
                              </td>
                              <td style={{ textAlign: 'center', fontWeight: 600 }}>
                                {r.marksObtained} / {r.maxMarks}
                              </td>
                              <td>
                                <ProgressBar
                                  value={r.percentage}
                                  max={100}
                                  size="sm"
                                  variant="auto"
                                  showPercentage={true}
                                />
                              </td>
                              <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                {r.remarks || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </GlassCard>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CAMPUS NOTICES */}
      {activeTab === 'notices' && (
        <GlassCard hoverEffect={false} className="p-6">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Campus Announcements & Faculty Communications
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Official announcements targeted to faculty and students
              </p>
            </div>
            <button
              type="button"
              onClick={openNoticeModal}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Send size={15} />
              <span>Publish Notice</span>
            </button>
          </div>

          {notices.length === 0 ? (
            <EmptyState
              title="No Campus Notices"
              description="There are currently no active announcements published for faculty."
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
                    <Badge variant={notice.targetRole === 'teacher' ? 'warning' : 'info'}>
                      Target: {notice.targetRole.toUpperCase()}
                    </Badge>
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

      {/* ── 6. Modals ── */}

      {/* MODAL 1: ATTENDANCE MARKER */}
      <Modal
        isOpen={isAttendanceModalOpen}
        onClose={() => !isSubmittingAttendance && setIsAttendanceModalOpen(false)}
        title={`Mark Attendance — ${currentCourse?.courseCode}`}
        maxWidth="lg"
      >
        <form onSubmit={handleAttendanceSubmit}>
          {attendanceModalError && (
            <Alert
              type="danger"
              title="Attendance Submission Error"
              onClose={() => setAttendanceModalError(null)}
              className="mb-6"
            >
              {attendanceModalError}
            </Alert>
          )}

          <div style={{ marginBottom: '1.25rem' }}>
            <label htmlFor="att-date" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
              Session Date
            </label>
            <input
              id="att-date"
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
              className="glass-input"
              style={{ maxWidth: '240px' }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem', maxHeight: '400px', overflowY: 'auto' }}>
            <table className="glass-data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Enrollment ID</th>
                  <th style={{ textAlign: 'center', width: '220px' }}>Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((s) => {
                  const currentStatus = attendanceInputs[s.studentId] || 'present';
                  return (
                    <tr key={s.studentId}>
                      <td>
                        <strong>{s.firstName} {s.lastName}</strong>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                        {s.enrollmentNumber}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', background: 'rgba(0,0,0,0.2)', padding: '2px', borderRadius: '4px' }}>
                          <button
                            type="button"
                            onClick={() => setAttendanceInputs((prev) => ({ ...prev, [s.studentId]: 'present' }))}
                            className={`btn ${currentStatus === 'present' ? 'btn-success' : 'btn-ghost'}`}
                            style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setAttendanceInputs((prev) => ({ ...prev, [s.studentId]: 'absent' }))}
                            className={`btn ${currentStatus === 'absent' ? 'btn-danger' : 'btn-ghost'}`}
                            style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => setAttendanceInputs((prev) => ({ ...prev, [s.studentId]: 'late' }))}
                            className={`btn ${currentStatus === 'late' ? 'btn-warning' : 'btn-ghost'}`}
                            style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                          >
                            Late
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setIsAttendanceModalOpen(false)}
              disabled={isSubmittingAttendance}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingAttendance}
              className="btn btn-primary"
            >
              {isSubmittingAttendance ? 'Submitting...' : 'Confirm & Save Session'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: ASSESSMENT CREATION */}
      <Modal
        isOpen={isAssessmentModalOpen}
        onClose={() => !isSubmittingAssessment && setIsAssessmentModalOpen(false)}
        title={`New Assessment — ${currentCourse?.courseCode}`}
        maxWidth="md"
      >
        <form onSubmit={handleCreateAssessmentSubmit}>
          {assessmentModalError && (
            <Alert
              type="danger"
              title="Assessment Creation Error"
              onClose={() => setAssessmentModalError(null)}
              className="mb-6"
            >
              {assessmentModalError}
            </Alert>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <label htmlFor="asmt-title" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Assessment Title
              </label>
              <input
                id="asmt-title"
                type="text"
                placeholder="e.g. Midterm Examination / Assignment 1"
                value={assessmentPayload.title}
                onChange={(e) => setAssessmentPayload((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="glass-input"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label htmlFor="asmt-type" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Assessment Type
                </label>
                <select
                  id="asmt-type"
                  value={assessmentPayload.type}
                  onChange={(e) => setAssessmentPayload((prev) => ({ ...prev, type: e.target.value as any }))}
                  className="glass-input"
                >
                  <option value="assignment" style={{ background: '#0f172a' }}>Assignment</option>
                  <option value="quiz" style={{ background: '#0f172a' }}>Quiz</option>
                  <option value="midterm" style={{ background: '#0f172a' }}>Midterm Exam</option>
                  <option value="final" style={{ background: '#0f172a' }}>Final Exam</option>
                  <option value="project" style={{ background: '#0f172a' }}>Project</option>
                </select>
              </div>

              <div>
                <label htmlFor="asmt-max" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                  Maximum Marks
                </label>
                <input
                  id="asmt-max"
                  type="number"
                  min={1}
                  max={1000}
                  value={assessmentPayload.maxMarks}
                  onChange={(e) => setAssessmentPayload((prev) => ({ ...prev, maxMarks: Number(e.target.value) }))}
                  required
                  className="glass-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="asmt-date" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Assessment Date
              </label>
              <input
                id="asmt-date"
                type="date"
                value={assessmentPayload.assessmentDate}
                onChange={(e) => setAssessmentPayload((prev) => ({ ...prev, assessmentDate: e.target.value }))}
                required
                className="glass-input"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setIsAssessmentModalOpen(false)}
              disabled={isSubmittingAssessment}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingAssessment}
              className="btn btn-primary"
            >
              {isSubmittingAssessment ? 'Creating...' : 'Create Assessment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: MARKS ENTRY */}
      <Modal
        isOpen={isMarksModalOpen}
        onClose={() => !isSubmittingMarks && setIsMarksModalOpen(false)}
        title={`Score Entry — ${activeAssessmentTitle} (Max: ${activeMaxMarks})`}
        maxWidth="lg"
      >
        <form onSubmit={handleMarksSubmit}>
          {marksModalError && (
            <Alert
              type="danger"
              title="Marks Submission Error"
              onClose={() => setMarksModalError(null)}
              className="mb-6"
            >
              {marksModalError}
            </Alert>
          )}

          <div style={{ marginBottom: '1.5rem', maxHeight: '420px', overflowY: 'auto' }}>
            <table className="glass-data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Enrollment ID</th>
                  <th style={{ width: '130px', textAlign: 'center' }}>Score (0–{activeMaxMarks})</th>
                  <th>Remarks (Optional)</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((s) => {
                  const input = marksInputs[s.studentId] || { marksObtained: '', remarks: '' };
                  return (
                    <tr key={s.studentId}>
                      <td>
                        <strong>{s.firstName} {s.lastName}</strong>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                        {s.enrollmentNumber}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={activeMaxMarks || 100}
                          placeholder="Score"
                          value={input.marksObtained}
                          onChange={(e) =>
                            setMarksInputs((prev) => ({
                              ...prev,
                              [s.studentId]: {
                                ...prev[s.studentId],
                                marksObtained: e.target.value,
                              },
                            }))
                          }
                          className="glass-input"
                          style={{ width: '90px', textAlign: 'center', padding: '4px 8px' }}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="Feedback or comments..."
                          value={input.remarks || ''}
                          onChange={(e) =>
                            setMarksInputs((prev) => ({
                              ...prev,
                              [s.studentId]: {
                                ...prev[s.studentId],
                                remarks: e.target.value,
                              },
                            }))
                          }
                          className="glass-input"
                          style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setIsMarksModalOpen(false)}
              disabled={isSubmittingMarks}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingMarks}
              className="btn btn-primary"
            >
              {isSubmittingMarks ? 'Saving...' : 'Submit Student Scores'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: PUBLISH NOTICE */}
      <Modal
        isOpen={isNoticeModalOpen}
        onClose={() => !isSubmittingNotice && setIsNoticeModalOpen(false)}
        title="Publish Notice to Students"
        maxWidth="md"
      >
        <form onSubmit={handleNoticeSubmit}>
          {noticeModalError && (
            <Alert
              type="danger"
              title="Notice Publishing Error"
              onClose={() => setNoticeModalError(null)}
              className="mb-6"
            >
              {noticeModalError}
            </Alert>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <label htmlFor="ntc-title" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Notice Title
              </label>
              <input
                id="ntc-title"
                type="text"
                placeholder="e.g. CS-501 Project Submission Guidelines"
                value={noticePayload.title}
                onChange={(e) => setNoticePayload((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="glass-input"
              />
            </div>

            <div>
              <label htmlFor="ntc-target" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Audience (Role-Permitted)
              </label>
              <select
                id="ntc-target"
                value={noticePayload.targetRole}
                onChange={(e) => setNoticePayload((prev) => ({ ...prev, targetRole: e.target.value as any }))}
                className="glass-input"
              >
                <option value="student" style={{ background: '#0f172a' }}>Students Only</option>
              </select>
            </div>

            <div>
              <label htmlFor="ntc-content" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Announcement Content
              </label>
              <textarea
                id="ntc-content"
                rows={5}
                placeholder="Write the notice details here..."
                value={noticePayload.content}
                onChange={(e) => setNoticePayload((prev) => ({ ...prev, content: e.target.value }))}
                required
                className="glass-input"
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => setIsNoticeModalOpen(false)}
              disabled={isSubmittingNotice}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingNotice}
              className="btn btn-primary"
            >
              {isSubmittingNotice ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
