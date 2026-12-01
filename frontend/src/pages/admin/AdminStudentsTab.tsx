import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  UserPlus,
  Eye,
  Edit3,
  UserCheck,
  UserX,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  listAdminStudents,
  getAdminStudent,
  createAdminStudent,
  updateAdminStudent,
  setStudentStatus,
  AdminStudentListItem,
  AdminStudentDetail,
  CreateStudentPayload,
  UpdateStudentPayload,
} from '../../services/admin.api';
import { getStudentCoursesById, EnrolledCourse } from '../../services/students.api';
import { extractApiErrorMessage } from '../../services/api';
import {
  GlassCard,
  DataTable,
  Column,
  Modal,
  Badge,
  Alert,
  SkeletonLoader,
  EmptyState,
} from '../../components/common';

interface AdminStudentsTabProps {
  onMutated: () => void;
  onSuccess: (message: string) => void;
  externalCreateTrigger?: number;
}

const initialCreateForm: CreateStudentPayload = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  enrollmentNumber: '',
  department: '',
  semester: 1,
  admissionDate: new Date().toISOString().split('T')[0],
  dateOfBirth: '',
  gender: undefined,
  phone: '',
  address: '',
};

export const AdminStudentsTab: React.FC<AdminStudentsTabProps> = ({
  onMutated,
  onSuccess,
  externalCreateTrigger,
}) => {
  const [students, setStudents] = useState<AdminStudentListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Detail modal
  const [detailStudent, setDetailStudent] = useState<AdminStudentDetail | null>(null);
  const [detailCourses, setDetailCourses] = useState<EnrolledCourse[]>([]);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateStudentPayload>(initialCreateForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<AdminStudentDetail | null>(null);
  const [editForm, setEditForm] = useState<UpdateStudentPayload>({});
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Status confirmation modal
  const [statusTarget, setStatusTarget] = useState<AdminStudentListItem | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const listReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);

  const fetchStudents = useCallback(async () => {
    const reqId = ++listReqIdRef.current;
    setIsLoading(true);
    setListError(null);
    try {
      const res = await listAdminStudents({
        page,
        limit: 15,
        search: appliedSearch.trim() || undefined,
        department: departmentFilter.trim() || undefined,
      });
      if (listReqIdRef.current !== reqId) return;
      setStudents(res.students);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      if (listReqIdRef.current !== reqId) return;
      setListError(extractApiErrorMessage(err, 'Failed to load student directory.'));
    } finally {
      if (listReqIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [page, appliedSearch, departmentFilter]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setCreateForm(initialCreateForm);
      setCreateError(null);
      setIsCreateOpen(true);
    }
  }, [externalCreateTrigger]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  };

  const openDetailModal = async (studentId: number) => {
    const reqId = ++detailReqIdRef.current;
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    setDetailError(null);
    setDetailStudent(null);
    setDetailCourses([]);
    try {
      const [detailRes, coursesRes] = await Promise.all([
        getAdminStudent(studentId),
        getStudentCoursesById(studentId),
      ]);
      if (detailReqIdRef.current !== reqId) return;
      setDetailStudent(detailRes);
      setDetailCourses(coursesRes);
    } catch (err) {
      if (detailReqIdRef.current !== reqId) return;
      setDetailError(extractApiErrorMessage(err, 'Failed to load student record.'));
    } finally {
      if (detailReqIdRef.current === reqId) {
        setIsDetailLoading(false);
      }
    }
  };

  const openEditModal = async (studentId: number) => {
    setEditError(null);
    setIsUpdating(false);
    try {
      const detail = await getAdminStudent(studentId);
      setEditTarget(detail);
      setEditForm({
        firstName: detail.firstName,
        lastName: detail.lastName,
        department: detail.department,
        semester: detail.semester,
        phone: detail.phone || '',
        address: detail.address || '',
        gender: (detail.gender as 'male' | 'female' | 'other' | null) || undefined,
        dateOfBirth: detail.dateOfBirth || '',
      });
      setIsEditOpen(true);
    } catch (err) {
      setListError(extractApiErrorMessage(err, 'Failed to fetch student details for editing.'));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (!createForm.password || createForm.password.length < 6) {
      setCreateError('Password must be at least 6 characters.');
      return;
    }
    if (!createForm.firstName.trim() || !createForm.lastName.trim()) {
      setCreateError('First and last names are required.');
      return;
    }
    if (!createForm.enrollmentNumber.trim() || !createForm.department.trim()) {
      setCreateError('Enrollment number and department are required.');
      return;
    }
    if (createForm.semester < 1 || createForm.semester > 12) {
      setCreateError('Semester must be between 1 and 12.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createAdminStudent({
        ...createForm,
        email: createForm.email.trim(),
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        enrollmentNumber: createForm.enrollmentNumber.trim(),
        department: createForm.department.trim(),
        dateOfBirth: createForm.dateOfBirth ? createForm.dateOfBirth : null,
        gender: createForm.gender || null,
        phone: createForm.phone?.trim() ? createForm.phone.trim() : null,
        address: createForm.address?.trim() ? createForm.address.trim() : null,
      });
      setIsCreateOpen(false);
      onSuccess(`Student ${created.firstName} ${created.lastName} (${created.enrollmentNumber}) created.`);
      await fetchStudents();
      onMutated();
    } catch (err) {
      setCreateError(extractApiErrorMessage(err, 'Failed to create student account.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.firstName?.trim() || !editForm.lastName?.trim() || !editForm.department?.trim()) {
      setEditError('First name, last name, and department are required.');
      return;
    }
    if (editForm.semester !== undefined && (editForm.semester < 1 || editForm.semester > 12)) {
      setEditError('Semester must be between 1 and 12.');
      return;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      const updated = await updateAdminStudent(editTarget.id, {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        department: editForm.department.trim(),
        semester: editForm.semester,
        phone: editForm.phone?.trim() ? editForm.phone.trim() : null,
        address: editForm.address?.trim() ? editForm.address.trim() : null,
        gender: editForm.gender || null,
        dateOfBirth: editForm.dateOfBirth ? editForm.dateOfBirth : null,
      });
      setIsEditOpen(false);
      onSuccess(`Updated student profile for ${updated.firstName} ${updated.lastName}.`);
      await fetchStudents();
      onMutated();
    } catch (err) {
      setEditError(extractApiErrorMessage(err, 'Failed to update student profile.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusTarget) return;
    setIsTogglingStatus(true);
    setStatusError(null);
    try {
      const nextActive = !statusTarget.isActive;
      await setStudentStatus(statusTarget.id, nextActive);
      setStatusTarget(null);
      onSuccess(
        `Student ${statusTarget.firstName} ${statusTarget.lastName} has been ${nextActive ? 'activated' : 'deactivated'}.`
      );
      await fetchStudents();
      onMutated();
    } catch (err) {
      setStatusError(extractApiErrorMessage(err, 'Failed to update student account status.'));
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const columns: Column<AdminStudentListItem>[] = [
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
      key: 'name',
      header: 'Student',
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
      header: 'Department & Sem',
      render: (item) => (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {item.department} • Sem {item.semester}
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Account Status',
      align: 'center',
      width: '130px',
      render: (item) => (
        <Badge variant={item.isActive ? 'success' : 'danger'} size="sm">
          {item.isActive ? 'ACTIVE' : 'SUSPENDED'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      width: '210px',
      render: (item) => (
        <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => openDetailModal(item.id)}
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title="View student profile & enrollments"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(item.id)}
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title="Edit student details"
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusError(null);
              setStatusTarget(item);
            }}
            className={`btn ${item.isActive ? 'btn-danger' : 'btn-success'}`}
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title={item.isActive ? 'Deactivate student account' : 'Activate student account'}
          >
            {item.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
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
              Student Directory
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Provision student accounts, inspect enrollments, edit profiles, and manage account access ({total} total)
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
            <UserPlus size={16} />
            <span>Register Student</span>
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}
        >
          <div style={{ flex: '1 1 260px', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search by name, enrollment number, or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="form-input"
            />
          </div>
          <div style={{ flex: '0 1 220px' }}>
            <input
              type="text"
              placeholder="Filter exact department..."
              value={departmentFilter}
              onChange={(e) => {
                setPage(1);
                setDepartmentFilter(e.target.value);
              }}
              className="form-input"
            />
          </div>
          <button type="submit" className="btn btn-outline">
            <Search size={15} />
            <span>Search</span>
          </button>
          {(appliedSearch || departmentFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setAppliedSearch('');
                setDepartmentFilter('');
                setPage(1);
              }}
              className="btn btn-ghost"
            >
              Reset
            </button>
          )}
        </form>
      </GlassCard>

      {listError && (
        <Alert type="danger" title="Student Directory Error" onClose={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      <GlassCard className="p-6">
        <DataTable<AdminStudentListItem>
          columns={columns}
          data={students}
          keyExtractor={(s) => s.id}
          isLoading={isLoading}
          emptyMessage="No Students Found"
          emptyDescription="No student records match your current search or department filter."
        />

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} ({total} students)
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

      {/* DETAIL MODAL */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={detailStudent ? `${detailStudent.firstName} ${detailStudent.lastName}` : 'Student Profile'}
        maxWidth="lg"
      >
        {detailError && (
          <Alert type="danger" title="Load Error" className="mb-6">
            {detailError}
          </Alert>
        )}
        {isDetailLoading ? (
          <SkeletonLoader type="card" />
        ) : detailStudent ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Enrollment Number</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{detailStudent.enrollmentNumber}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</div>
                <div style={{ fontWeight: 500 }}>{detailStudent.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Department</div>
                <div style={{ fontWeight: 600 }}>{detailStudent.department}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Semester</div>
                <div style={{ fontWeight: 600 }}>Semester {detailStudent.semester}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Admission Date</div>
                <div>{detailStudent.admissionDate}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</div>
                <Badge variant={detailStudent.isActive ? 'success' : 'danger'} size="sm">
                  {detailStudent.isActive ? 'ACTIVE' : 'SUSPENDED'}
                </Badge>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phone</div>
                <div>{detailStudent.phone || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gender / DOB</div>
                <div style={{ textTransform: 'capitalize' }}>
                  {detailStudent.gender || '—'} {detailStudent.dateOfBirth ? `• ${detailStudent.dateOfBirth}` : ''}
                </div>
              </div>
            </div>
            {detailStudent.address && (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Address</div>
                <div style={{ fontSize: '0.9rem' }}>{detailStudent.address}</div>
              </div>
            )}

            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BookOpen size={16} /> Enrolled Courses ({detailCourses.length})
              </h4>
              {detailCourses.length === 0 ? (
                <EmptyState title="No Enrollments" description="This student is not currently enrolled in any courses." />
              ) : (
                <div className="table-responsive-wrapper">
                  <table className="glass-data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course</th>
                        <th>Credits</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailCourses.map((c) => (
                        <tr key={c.enrollmentId || c.courseId}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{c.courseCode}</td>
                          <td>{c.courseName}</td>
                          <td>{c.credits}</td>
                          <td>
                            <Badge variant="success" size="sm">
                              {(c.enrollmentStatus || c.status || 'enrolled').toUpperCase()}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* CREATE STUDENT MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        title="Register New Student"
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
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.firstName}
                onChange={(e) => setCreateForm((p) => ({ ...p, firstName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.lastName}
                onChange={(e) => setCreateForm((p) => ({ ...p, lastName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Academic Email *</label>
              <input
                type="email"
                className="form-input"
                value={createForm.email}
                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Initial Password * (min 6 chars)</label>
              <input
                type="password"
                minLength={6}
                className="form-input"
                value={createForm.password}
                onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Enrollment Number *</label>
              <input
                type="text"
                placeholder="e.g. ENR-2026-1001"
                className="form-input"
                value={createForm.enrollmentNumber}
                onChange={(e) => setCreateForm((p) => ({ ...p, enrollmentNumber: e.target.value }))}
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
              <label className="form-label">Admission Date *</label>
              <input
                type="date"
                className="form-input"
                value={createForm.admissionDate}
                onChange={(e) => setCreateForm((p) => ({ ...p, admissionDate: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={createForm.phone || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label">Gender</label>
              <select
                className="form-select"
                value={createForm.gender || ''}
                onChange={(e) =>
                  setCreateForm((p) => ({
                    ...p,
                    gender: e.target.value ? (e.target.value as 'male' | 'female' | 'other') : undefined,
                  }))
                }
              >
                <option value="">Prefer not to specify</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={createForm.dateOfBirth || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <input
              type="text"
              className="form-input"
              value={createForm.address || ''}
              onChange={(e) => setCreateForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isCreating} onClick={() => setIsCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT STUDENT MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isUpdating && setIsEditOpen(false)}
        title={`Edit Student — ${editTarget?.enrollmentNumber || ''}`}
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
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.firstName || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, firstName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.lastName || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, lastName: e.target.value }))}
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
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={editForm.phone || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label">Gender</label>
              <select
                className="form-select"
                value={editForm.gender || ''}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    gender: e.target.value ? (e.target.value as 'male' | 'female' | 'other') : undefined,
                  }))
                }
              >
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={editForm.dateOfBirth || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <input
              type="text"
              className="form-input"
              value={editForm.address || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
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

      {/* STATUS CONFIRMATION MODAL */}
      <Modal
        isOpen={Boolean(statusTarget)}
        onClose={() => !isTogglingStatus && setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Confirm Student Deactivation' : 'Confirm Student Activation'}
        maxWidth="sm"
      >
        {statusError && (
          <Alert type="danger" title="Status Update Failed" onClose={() => setStatusError(null)} className="mb-6">
            {statusError}
          </Alert>
        )}
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          {statusTarget?.isActive
            ? `Deactivating ${statusTarget.firstName} ${statusTarget.lastName} (${statusTarget.enrollmentNumber}) will block login access while preserving all academic records.`
            : `Reactivating ${statusTarget?.firstName} ${statusTarget?.lastName} (${statusTarget?.enrollmentNumber}) will restore portal login access.`}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" disabled={isTogglingStatus} onClick={() => setStatusTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${statusTarget?.isActive ? 'btn-danger' : 'btn-primary'}`}
            disabled={isTogglingStatus}
            onClick={handleConfirmStatusToggle}
          >
            {isTogglingStatus ? 'Updating...' : statusTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
