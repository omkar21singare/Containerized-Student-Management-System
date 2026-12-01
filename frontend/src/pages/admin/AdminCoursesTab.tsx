import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  FilePlus,
  Eye,
  Edit3,
  Power,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  CourseCatalogItem,
  CourseDetail,
  CreateCoursePayload,
  UpdateCoursePayload,
} from '../../services/courses.api';
import { listAdminTeachers, AdminTeacherListItem } from '../../services/admin.api';
import { extractApiErrorMessage } from '../../services/api';
import {
  GlassCard,
  DataTable,
  Column,
  Modal,
  Badge,
  Alert,
  SkeletonLoader,
} from '../../components/common';

interface AdminCoursesTabProps {
  onMutated: () => void;
  onSuccess: (message: string) => void;
  externalCreateTrigger?: number;
}

const initialCreateForm: CreateCoursePayload = {
  courseCode: '',
  courseName: '',
  description: '',
  department: '',
  semester: 1,
  credits: 3,
  teacherId: null,
  academicYear: '2026-2027',
};

export const AdminCoursesTab: React.FC<AdminCoursesTabProps> = ({
  onMutated,
  onSuccess,
  externalCreateTrigger,
}) => {
  const [courses, setCourses] = useState<CourseCatalogItem[]>([]);
  const [teachers, setTeachers] = useState<AdminTeacherListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');

  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Detail modal
  const [detailCourse, setDetailCourse] = useState<CourseDetail | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateCoursePayload>(initialCreateForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<CourseCatalogItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateCoursePayload>({});
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Toggle active confirmation modal (backend has no DELETE /courses/:id)
  const [toggleTarget, setToggleTarget] = useState<CourseCatalogItem | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  const listReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);

  const fetchCoursesAndTeachers = useCallback(async () => {
    const reqId = ++listReqIdRef.current;
    setIsLoading(true);
    setListError(null);
    try {
      const semNum = semesterFilter ? parseInt(semesterFilter, 10) : undefined;
      const isActive = statusFilter === 'all' ? undefined : statusFilter === 'true';

      const [courseRes, teacherRes] = await Promise.all([
        listCourses({
          page,
          limit: 20,
          department: departmentFilter.trim() || undefined,
          semester: semNum && !isNaN(semNum) ? semNum : undefined,
          isActive,
        }),
        listAdminTeachers({ page: 1, limit: 100 }),
      ]);

      if (listReqIdRef.current !== reqId) return;
      setCourses(courseRes.courses);
      setTotal(courseRes.total);
      setTotalPages(Math.max(1, courseRes.totalPages));
      setTeachers(teacherRes.teachers);
    } catch (err) {
      if (listReqIdRef.current !== reqId) return;
      setListError(extractApiErrorMessage(err, 'Failed to load courses catalog.'));
    } finally {
      if (listReqIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [page, departmentFilter, semesterFilter, statusFilter]);

  useEffect(() => {
    fetchCoursesAndTeachers();
  }, [fetchCoursesAndTeachers]);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setCreateForm(initialCreateForm);
      setCreateError(null);
      setIsCreateOpen(true);
    }
  }, [externalCreateTrigger]);

  // Client-side search on the loaded page (backend GET /courses does not implement a `search` parameter)
  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.courseCode.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        (c.teacherName || '').toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);

  const openDetailModal = async (courseId: number) => {
    const reqId = ++detailReqIdRef.current;
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    setDetailError(null);
    setDetailCourse(null);
    try {
      const detail = await getCourseById(courseId);
      if (detailReqIdRef.current !== reqId) return;
      setDetailCourse(detail);
    } catch (err) {
      if (detailReqIdRef.current !== reqId) return;
      setDetailError(extractApiErrorMessage(err, 'Failed to load course details.'));
    } finally {
      if (detailReqIdRef.current === reqId) {
        setIsDetailLoading(false);
      }
    }
  };

  const openEditModal = (course: CourseCatalogItem) => {
    setEditTarget(course);
    setEditForm({
      courseName: course.courseName,
      description: course.description || '',
      department: course.department,
      semester: course.semester,
      credits: course.credits,
      teacherId: course.teacherId,
      academicYear: course.academicYear,
      isActive: course.isActive,
    });
    setEditError(null);
    setIsEditOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.courseCode.trim() || createForm.courseCode.trim().length > 20) {
      setCreateError('Course code is required (1–20 characters).');
      return;
    }
    if (!createForm.courseName.trim() || createForm.courseName.trim().length > 150) {
      setCreateError('Course name is required (1–150 characters).');
      return;
    }
    if (!createForm.department.trim()) {
      setCreateError('Department is required.');
      return;
    }
    if (createForm.semester < 1 || createForm.semester > 12) {
      setCreateError('Semester must be between 1 and 12.');
      return;
    }
    if (createForm.credits !== undefined && (createForm.credits < 1 || createForm.credits > 10)) {
      setCreateError('Credits must be between 1 and 10.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createCourse({
        courseCode: createForm.courseCode.trim().toUpperCase(),
        courseName: createForm.courseName.trim(),
        description: createForm.description?.trim() ? createForm.description.trim() : null,
        department: createForm.department.trim(),
        semester: createForm.semester,
        credits: createForm.credits ?? 3,
        teacherId: createForm.teacherId || null,
        academicYear: createForm.academicYear?.trim() || '2026-2027',
      });
      setIsCreateOpen(false);
      onSuccess(`Course ${created.courseCode} (${created.courseName}) created.`);
      await fetchCoursesAndTeachers();
      onMutated();
    } catch (err) {
      setCreateError(extractApiErrorMessage(err, 'Failed to create course.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.courseName?.trim() || !editForm.department?.trim()) {
      setEditError('Course name and department are required.');
      return;
    }
    if (editForm.semester !== undefined && (editForm.semester < 1 || editForm.semester > 12)) {
      setEditError('Semester must be between 1 and 12.');
      return;
    }
    if (editForm.credits !== undefined && (editForm.credits < 1 || editForm.credits > 10)) {
      setEditError('Credits must be between 1 and 10.');
      return;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      const updated = await updateCourse(editTarget.id, {
        courseName: editForm.courseName.trim(),
        description: editForm.description?.trim() ? editForm.description.trim() : null,
        department: editForm.department.trim(),
        semester: editForm.semester,
        credits: editForm.credits,
        teacherId: editForm.teacherId ?? null,
        academicYear: editForm.academicYear?.trim() || '2026-2027',
        isActive: editForm.isActive,
      });
      setIsEditOpen(false);
      onSuccess(`Course ${updated.courseCode} updated successfully.`);
      await fetchCoursesAndTeachers();
      onMutated();
    } catch (err) {
      setEditError(extractApiErrorMessage(err, 'Failed to update course.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleTarget) return;
    setIsToggling(true);
    setToggleError(null);
    try {
      const nextState = !toggleTarget.isActive;
      await updateCourse(toggleTarget.id, { isActive: nextState });
      setToggleTarget(null);
      onSuccess(`Course ${toggleTarget.courseCode} is now ${nextState ? 'active' : 'inactive'}.`);
      await fetchCoursesAndTeachers();
      onMutated();
    } catch (err) {
      setToggleError(extractApiErrorMessage(err, 'Failed to update course status.'));
    } finally {
      setIsToggling(false);
    }
  };

  const columns: Column<CourseCatalogItem>[] = [
    {
      key: 'courseCode',
      header: 'Code',
      width: '120px',
      render: (item) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-primary-400)' }}>
          {item.courseCode}
        </span>
      ),
    },
    {
      key: 'courseName',
      header: 'Course & Department',
      render: (item) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.courseName}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {item.department} • Sem {item.semester} • {item.credits} Credits
          </div>
        </div>
      ),
    },
    {
      key: 'teacherName',
      header: 'Assigned Instructor',
      render: (item) =>
        item.teacherName ? (
          <div>
            <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{item.teacherName}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.teacherDesignation || 'Faculty'}</div>
          </div>
        ) : (
          <Badge variant="warning" size="sm">Unassigned</Badge>
        ),
    },
    {
      key: 'enrolledStudentsCount',
      header: 'Enrolled',
      align: 'center',
      width: '100px',
      render: (item) => <Badge variant="info" size="sm">{item.enrolledStudentsCount}</Badge>,
    },
    {
      key: 'isActive',
      header: 'Status',
      align: 'center',
      width: '110px',
      render: (item) => (
        <Badge variant={item.isActive ? 'success' : 'neutral'} size="sm">
          {item.isActive ? 'ACTIVE' : 'INACTIVE'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      width: '190px',
      render: (item) => (
        <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => openDetailModal(item.id)}
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title="View course details"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(item)}
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title="Edit course & assign teacher"
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setToggleError(null);
              setToggleTarget(item);
            }}
            className={`btn ${item.isActive ? 'btn-danger' : 'btn-success'}`}
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title={item.isActive ? 'Deactivate course' : 'Activate course'}
          >
            <Power size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <GlassCard className="p-6">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Courses Catalog & Instructor Allocation
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Create courses, assign faculty instructors, and manage course availability ({total} total)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateForm(initialCreateForm);
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="btn btn-primary"
          >
            <FilePlus size={16} />
            <span>Create Course</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ flex: '1 1 220px' }}>
            <input
              type="text"
              placeholder="Filter visible courses by code, title, or instructor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
            />
          </div>
          <div style={{ flex: '0 1 200px' }}>
            <input
              type="text"
              placeholder="Exact department..."
              value={departmentFilter}
              onChange={(e) => {
                setPage(1);
                setDepartmentFilter(e.target.value);
              }}
              className="form-input"
            />
          </div>
          <div style={{ flex: '0 1 130px' }}>
            <select
              className="form-select"
              value={semesterFilter}
              onChange={(e) => {
                setPage(1);
                setSemesterFilter(e.target.value);
              }}
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: '0 1 130px' }}>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as 'all' | 'true' | 'false');
              }}
            >
              <option value="all">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {listError && (
        <Alert type="danger" title="Courses Catalog Error" onClose={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      <GlassCard className="p-6">
        <DataTable<CourseCatalogItem>
          columns={columns}
          data={filteredCourses}
          keyExtractor={(c) => c.id}
          isLoading={isLoading}
          emptyMessage="No Courses Found"
          emptyDescription="No courses match the active filters."
        />

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} ({total} courses)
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

      {/* COURSE DETAIL MODAL */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={detailCourse ? `${detailCourse.courseCode} — ${detailCourse.courseName}` : 'Course Details'}
        maxWidth="md"
      >
        {detailError && (
          <Alert type="danger" title="Load Error" className="mb-6">
            {detailError}
          </Alert>
        )}
        {isDetailLoading ? (
          <SkeletonLoader type="card" />
        ) : detailCourse ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Department</div>
                <div style={{ fontWeight: 600 }}>{detailCourse.department}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Semester & Credits</div>
                <div>Sem {detailCourse.semester} • {detailCourse.credits} Credits</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Academic Year</div>
                <div>{detailCourse.academicYear}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Enrolled Students</div>
                <div>{detailCourse.enrolledStudentsCount}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Assigned Instructor</div>
                <div>{detailCourse.teacherName || 'Unassigned'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</div>
                <Badge variant={detailCourse.isActive ? 'success' : 'neutral'} size="sm">
                  {detailCourse.isActive ? 'ACTIVE' : 'INACTIVE'}
                </Badge>
              </div>
            </div>
            {detailCourse.description && (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Description</div>
                <p style={{ marginTop: '0.25rem', color: 'var(--text-main)', lineHeight: 1.5 }}>{detailCourse.description}</p>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* CREATE COURSE MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        title="Create New Course"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSubmit}>
          {createError && (
            <Alert type="danger" title="Validation / API Error" onClose={() => setCreateError(null)} className="mb-6">
              {createError}
            </Alert>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="form-label">Course Code *</label>
              <input
                type="text"
                placeholder="e.g. CS-601"
                className="form-input"
                value={createForm.courseCode}
                onChange={(e) => setCreateForm((p) => ({ ...p, courseCode: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Course Name *</label>
              <input
                type="text"
                placeholder="e.g. Cloud Native Architecture"
                className="form-input"
                value={createForm.courseName}
                onChange={(e) => setCreateForm((p) => ({ ...p, courseName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Department *</label>
              <input
                type="text"
                placeholder="e.g. Computer Engineering"
                className="form-input"
                value={createForm.department}
                onChange={(e) => setCreateForm((p) => ({ ...p, department: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Assigned Instructor</label>
              <select
                className="form-select"
                value={createForm.teacherId ?? ''}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, teacherId: e.target.value ? Number(e.target.value) : null }))
                }
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.firstName} {t.lastName} ({t.employeeId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Semester * (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                className="form-input"
                value={createForm.semester}
                onChange={(e) => setCreateForm((p) => ({ ...p, semester: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Credits * (1–10)</label>
              <input
                type="number"
                min={1}
                max={10}
                className="form-input"
                value={createForm.credits ?? 3}
                onChange={(e) => setCreateForm((p) => ({ ...p, credits: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Academic Year</label>
              <input
                type="text"
                className="form-input"
                value={createForm.academicYear || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, academicYear: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={createForm.description || ''}
              onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isCreating} onClick={() => setIsCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT COURSE MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isUpdating && setIsEditOpen(false)}
        title={`Edit Course — ${editTarget?.courseCode || ''}`}
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit}>
          {editError && (
            <Alert type="danger" title="Update Error" onClose={() => setEditError(null)} className="mb-6">
              {editError}
            </Alert>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="form-label">Course Name *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.courseName || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, courseName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Department *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.department || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Assigned Instructor</label>
              <select
                className="form-select"
                value={editForm.teacherId ?? ''}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, teacherId: e.target.value ? Number(e.target.value) : null }))
                }
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.firstName} {t.lastName} ({t.employeeId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Semester * (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                className="form-input"
                value={editForm.semester ?? 1}
                onChange={(e) => setEditForm((p) => ({ ...p, semester: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Credits * (1–10)</label>
              <input
                type="number"
                min={1}
                max={10}
                className="form-input"
                value={editForm.credits ?? 3}
                onChange={(e) => setEditForm((p) => ({ ...p, credits: Number(e.target.value) }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Academic Year</label>
              <input
                type="text"
                className="form-input"
                value={editForm.academicYear || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, academicYear: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={editForm.description || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isUpdating} onClick={() => setIsEditOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isUpdating}>
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* COURSE ACTIVE TOGGLE CONFIRMATION */}
      <Modal
        isOpen={Boolean(toggleTarget)}
        onClose={() => !isToggling && setToggleTarget(null)}
        title={toggleTarget?.isActive ? 'Confirm Course Deactivation' : 'Confirm Course Activation'}
        maxWidth="sm"
      >
        {toggleError && (
          <Alert type="danger" title="Status Update Failed" onClose={() => setToggleError(null)} className="mb-6">
            {toggleError}
          </Alert>
        )}
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          {toggleTarget?.isActive
            ? `Mark ${toggleTarget.courseCode} (${toggleTarget.courseName}) as inactive? Historical enrollments, attendance, and grades remain preserved.`
            : `Reactivate ${toggleTarget?.courseCode} (${toggleTarget?.courseName})?`}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" disabled={isToggling} onClick={() => setToggleTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${toggleTarget?.isActive ? 'btn-danger' : 'btn-primary'}`}
            disabled={isToggling}
            onClick={handleConfirmToggleActive}
          >
            {isToggling ? 'Updating...' : toggleTarget?.isActive ? 'Deactivate Course' : 'Activate Course'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
