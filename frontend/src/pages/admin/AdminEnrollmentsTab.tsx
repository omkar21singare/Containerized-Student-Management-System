import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  UserPlus,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  listEnrollmentsPaginated,
  createEnrollment,
  deleteEnrollment,
  EnrollmentItem,
} from '../../services/enrollments.api';
import { listAdminStudents, AdminStudentListItem } from '../../services/admin.api';
import { listCourses, CourseCatalogItem } from '../../services/courses.api';
import { extractApiErrorMessage } from '../../services/api';
import {
  GlassCard,
  DataTable,
  Column,
  Modal,
  Badge,
  Alert,
} from '../../components/common';

interface AdminEnrollmentsTabProps {
  onMutated: () => void;
  onSuccess: (message: string) => void;
}

export const AdminEnrollmentsTab: React.FC<AdminEnrollmentsTabProps> = ({
  onMutated,
  onSuccess,
}) => {
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [students, setStudents] = useState<AdminStudentListItem[]>([]);
  const [courses, setCourses] = useState<CourseCatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Enroll modal
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);

  // Soft-drop confirmation modal
  const [dropTarget, setDropTarget] = useState<EnrollmentItem | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);
  const [isDropping, setIsDropping] = useState(false);

  const reqIdRef = useRef(0);

  const fetchEnrollmentsAndOptions = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setIsLoading(true);
    setListError(null);
    try {
      const [enrollRes, studentRes, courseRes] = await Promise.all([
        listEnrollmentsPaginated({
          page,
          limit,
          studentId: studentFilter ? Number(studentFilter) : undefined,
          courseId: courseFilter ? Number(courseFilter) : undefined,
          status: statusFilter || undefined,
        }),
        listAdminStudents({ page: 1, limit: 100 }),
        listCourses({ page: 1, limit: 100 }),
      ]);
      if (reqIdRef.current !== reqId) return;
      setEnrollments(enrollRes.enrollments);
      setTotal(enrollRes.total);
      setStudents(studentRes.students);
      setCourses(courseRes.courses);
    } catch (err) {
      if (reqIdRef.current !== reqId) return;
      setListError(extractApiErrorMessage(err, 'Failed to load enrollments.'));
    } finally {
      if (reqIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [page, limit, studentFilter, courseFilter, statusFilter]);

  useEffect(() => {
    fetchEnrollmentsAndOptions();
  }, [fetchEnrollmentsAndOptions]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enrollments;
    return enrollments.filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.enrollmentNumber.toLowerCase().includes(q) ||
        e.courseCode.toLowerCase().includes(q) ||
        e.courseName.toLowerCase().includes(q)
    );
  }, [enrollments, searchQuery]);

  const openEnrollModal = () => {
    setEnrollError(null);
    setSelectedStudentId(students[0] ? String(students[0].id) : '');
    setSelectedCourseId(courses[0] ? String(courses[0].id) : '');
    setIsEnrollOpen(true);
  };

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sId = Number(selectedStudentId);
    const cId = Number(selectedCourseId);
    if (!sId || !cId) {
      setEnrollError('Please select both a student and a course.');
      return;
    }

    setIsEnrolling(true);
    setEnrollError(null);
    try {
      const created = await createEnrollment({ studentId: sId, courseId: cId });
      setIsEnrollOpen(false);
      onSuccess(`Enrolled ${created.studentName} in ${created.courseCode} (${created.courseName}).`);
      await fetchEnrollmentsAndOptions();
      onMutated();
    } catch (err) {
      setEnrollError(extractApiErrorMessage(err, 'Failed to enroll student in course.'));
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleConfirmDrop = async () => {
    if (!dropTarget) return;
    setIsDropping(true);
    setDropError(null);
    try {
      await deleteEnrollment(dropTarget.id);
      setDropTarget(null);
      onSuccess(`Dropped ${dropTarget.studentName} from ${dropTarget.courseCode} (academic history preserved).`);
      await fetchEnrollmentsAndOptions();
      onMutated();
    } catch (err) {
      setDropError(extractApiErrorMessage(err, 'Failed to drop enrollment.'));
    } finally {
      setIsDropping(false);
    }
  };

  const columns: Column<EnrollmentItem>[] = [
    {
      key: 'enrollmentNumber',
      header: 'Enrollment ID',
      width: '150px',
      render: (item) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary-400)' }}>
          {item.enrollmentNumber}
        </span>
      ),
    },
    {
      key: 'studentName',
      header: 'Student',
      render: (item) => <strong style={{ color: 'var(--text-main)' }}>{item.studentName}</strong>,
    },
    {
      key: 'courseCode',
      header: 'Course',
      render: (item) => (
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, marginRight: '0.4rem' }}>
            {item.courseCode}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>{item.courseName}</span>
        </div>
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
      key: 'status',
      header: 'Status',
      align: 'center',
      width: '120px',
      render: (item) => {
        const variant =
          item.status === 'enrolled' ? 'success' : item.status === 'completed' ? 'primary' : 'warning';
        return (
          <Badge variant={variant} size="sm">
            {item.status.toUpperCase()}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      width: '120px',
      render: (item) =>
        item.status !== 'dropped' ? (
          <button
            type="button"
            onClick={() => {
              setDropError(null);
              setDropTarget(item);
            }}
            className="btn btn-danger"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
            title="Soft-drop enrollment"
          >
            <Trash2 size={14} /> Drop
          </button>
        ) : (
          <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Dropped</span>
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <GlassCard className="p-6">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Enrollment Manager
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Register students in courses, filter active/dropped enrollments, and manage soft-drops ({total} total)
            </p>
          </div>
          <button
            type="button"
            onClick={openEnrollModal}
            disabled={students.length === 0 || courses.length === 0}
            className="btn btn-primary"
          >
            <UserPlus size={16} />
            <span>Enroll Student</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ flex: '1 1 200px' }}>
            <input
              type="text"
              placeholder="Filter visible enrollments by student or course..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
            />
          </div>
          <div style={{ flex: '0 1 200px' }}>
            <select
              className="form-select"
              value={studentFilter}
              onChange={(e) => {
                setPage(1);
                setStudentFilter(e.target.value);
              }}
            >
              <option value="">All Students</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.enrollmentNumber} — {s.firstName} {s.lastName}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: '0 1 200px' }}>
            <select
              className="form-select"
              value={courseFilter}
              onChange={(e) => {
                setPage(1);
                setCourseFilter(e.target.value);
              }}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.courseName}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: '0 1 140px' }}>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">All Statuses</option>
              <option value="enrolled">Enrolled</option>
              <option value="completed">Completed</option>
              <option value="dropped">Dropped</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {listError && (
        <Alert type="danger" title="Enrollments Error" onClose={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      <GlassCard className="p-6">
        <DataTable<EnrollmentItem>
          columns={columns}
          data={filteredEnrollments}
          keyExtractor={(e) => e.id}
          isLoading={isLoading}
          emptyMessage="No Enrollments Found"
          emptyDescription="No course enrollments match your current filter criteria."
        />

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} ({total} enrollments)
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: '0.4rem 0.75rem' }}
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{ padding: '0.4rem 0.75rem' }}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* ENROLL STUDENT MODAL */}
      <Modal
        isOpen={isEnrollOpen}
        onClose={() => !isEnrolling && setIsEnrollOpen(false)}
        title="Enroll Student in Course"
        maxWidth="md"
      >
        <form onSubmit={handleEnrollSubmit}>
          {enrollError && (
            <Alert type="danger" title="Enrollment Error" onClose={() => setEnrollError(null)} className="mb-6">
              {enrollError}
            </Alert>
          )}
          <div className="form-group">
            <label className="form-label">Select Student *</label>
            <select
              className="form-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              required
            >
              <option value="">Choose a student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.enrollmentNumber} — {s.firstName} {s.lastName} ({s.department})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Select Course *</label>
            <select
              className="form-select"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              required
            >
              <option value="">Choose a course...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.courseName} (Sem {c.semester})
                </option>
              ))}
            </select>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Note: Re-enrolling a student who previously dropped a course automatically reactivates their enrollment.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isEnrolling} onClick={() => setIsEnrollOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isEnrolling}>
              {isEnrolling ? 'Enrolling...' : 'Confirm Enrollment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* SOFT DROP CONFIRMATION */}
      <Modal
        isOpen={Boolean(dropTarget)}
        onClose={() => !isDropping && setDropTarget(null)}
        title="Confirm Enrollment Drop"
        maxWidth="sm"
      >
        {dropError && (
          <Alert type="danger" title="Drop Failed" onClose={() => setDropError(null)} className="mb-6">
            {dropError}
          </Alert>
        )}
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          Drop <strong>{dropTarget?.studentName}</strong> from <strong>{dropTarget?.courseCode}</strong>? The enrollment status will be marked as <code>dropped</code> while preserving historical attendance and marks.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" disabled={isDropping} onClick={() => setDropTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" disabled={isDropping} onClick={handleConfirmDrop}>
            {isDropping ? 'Dropping...' : 'Drop Enrollment'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
