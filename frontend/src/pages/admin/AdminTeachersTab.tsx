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
  listAdminTeachers,
  getAdminTeacher,
  createAdminTeacher,
  updateAdminTeacher,
  setTeacherStatus,
  AdminTeacherListItem,
  AdminTeacherDetail,
  CreateTeacherPayload,
  UpdateTeacherPayload,
} from '../../services/admin.api';
import { getTeacherCoursesById, AssignedCourse } from '../../services/teachers.api';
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

interface AdminTeachersTabProps {
  onMutated: () => void;
  onSuccess: (message: string) => void;
  externalCreateTrigger?: number;
}

const initialCreateForm: CreateTeacherPayload = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  employeeId: '',
  department: '',
  designation: 'Assistant Professor',
  phone: '',
  qualification: '',
  specialization: '',
  joiningDate: new Date().toISOString().split('T')[0],
};

export const AdminTeachersTab: React.FC<AdminTeachersTabProps> = ({
  onMutated,
  onSuccess,
  externalCreateTrigger,
}) => {
  const [teachers, setTeachers] = useState<AdminTeacherListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Detail modal
  const [detailTeacher, setDetailTeacher] = useState<AdminTeacherDetail | null>(null);
  const [assignedCourses, setAssignedCourses] = useState<AssignedCourse[]>([]);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateTeacherPayload>(initialCreateForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<AdminTeacherDetail | null>(null);
  const [editForm, setEditForm] = useState<UpdateTeacherPayload>({});
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Status confirmation modal
  const [statusTarget, setStatusTarget] = useState<AdminTeacherListItem | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const listReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);

  const fetchTeachers = useCallback(async () => {
    const reqId = ++listReqIdRef.current;
    setIsLoading(true);
    setListError(null);
    try {
      const res = await listAdminTeachers({
        page,
        limit: 15,
        search: appliedSearch.trim() || undefined,
        department: departmentFilter.trim() || undefined,
      });
      if (listReqIdRef.current !== reqId) return;
      setTeachers(res.teachers);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      if (listReqIdRef.current !== reqId) return;
      setListError(extractApiErrorMessage(err, 'Failed to load faculty directory.'));
    } finally {
      if (listReqIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [page, appliedSearch, departmentFilter]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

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

  const openDetailModal = async (teacherId: number) => {
    const reqId = ++detailReqIdRef.current;
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    setDetailError(null);
    setDetailTeacher(null);
    setAssignedCourses([]);
    try {
      const [detailRes, coursesRes] = await Promise.all([
        getAdminTeacher(teacherId),
        getTeacherCoursesById(teacherId),
      ]);
      if (detailReqIdRef.current !== reqId) return;
      setDetailTeacher(detailRes);
      setAssignedCourses(coursesRes);
    } catch (err) {
      if (detailReqIdRef.current !== reqId) return;
      setDetailError(extractApiErrorMessage(err, 'Failed to load faculty record.'));
    } finally {
      if (detailReqIdRef.current === reqId) {
        setIsDetailLoading(false);
      }
    }
  };

  const openEditModal = async (teacherId: number) => {
    setEditError(null);
    setIsUpdating(false);
    try {
      const detail = await getAdminTeacher(teacherId);
      setEditTarget(detail);
      setEditForm({
        firstName: detail.firstName,
        lastName: detail.lastName,
        department: detail.department,
        designation: detail.designation,
        phone: detail.phone || '',
        qualification: detail.qualification || '',
        specialization: detail.specialization || '',
      });
      setIsEditOpen(true);
    } catch (err) {
      setListError(extractApiErrorMessage(err, 'Failed to load faculty details for editing.'));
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
    if (!createForm.employeeId.trim() || !createForm.department.trim()) {
      setCreateError('Employee ID and department are required.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createAdminTeacher({
        ...createForm,
        email: createForm.email.trim(),
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        employeeId: createForm.employeeId.trim(),
        department: createForm.department.trim(),
        designation: createForm.designation?.trim() || 'Assistant Professor',
        phone: createForm.phone?.trim() ? createForm.phone.trim() : null,
        qualification: createForm.qualification?.trim() ? createForm.qualification.trim() : null,
        specialization: createForm.specialization?.trim() ? createForm.specialization.trim() : null,
      });
      setIsCreateOpen(false);
      onSuccess(`Teacher ${created.firstName} ${created.lastName} (${created.employeeId}) created.`);
      await fetchTeachers();
      onMutated();
    } catch (err) {
      setCreateError(extractApiErrorMessage(err, 'Failed to create teacher account.'));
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

    setIsUpdating(true);
    setEditError(null);
    try {
      const updated = await updateAdminTeacher(editTarget.id, {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        department: editForm.department.trim(),
        designation: editForm.designation?.trim() || null,
        phone: editForm.phone?.trim() ? editForm.phone.trim() : null,
        qualification: editForm.qualification?.trim() ? editForm.qualification.trim() : null,
        specialization: editForm.specialization?.trim() ? editForm.specialization.trim() : null,
      });
      setIsEditOpen(false);
      onSuccess(`Updated faculty profile for ${updated.firstName} ${updated.lastName}.`);
      await fetchTeachers();
      onMutated();
    } catch (err) {
      setEditError(extractApiErrorMessage(err, 'Failed to update faculty profile.'));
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
      await setTeacherStatus(statusTarget.id, nextActive);
      setStatusTarget(null);
      onSuccess(
        `Faculty ${statusTarget.firstName} ${statusTarget.lastName} has been ${nextActive ? 'activated' : 'deactivated'}.`
      );
      await fetchTeachers();
      onMutated();
    } catch (err) {
      setStatusError(extractApiErrorMessage(err, 'Failed to update faculty account status.'));
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const columns: Column<AdminTeacherListItem>[] = [
    {
      key: 'employeeId',
      header: 'Employee ID',
      width: '140px',
      render: (item) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary-400)' }}>
          {item.employeeId}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Faculty Member',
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
      header: 'Department & Role',
      render: (item) => (
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>{item.department}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.designation}</div>
        </div>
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
            title="View faculty details & assigned courses"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(item.id)}
            className="btn btn-outline"
            style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem' }}
            title="Edit faculty details"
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
            title={item.isActive ? 'Deactivate faculty account' : 'Activate faculty account'}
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
              Faculty Directory
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Manage instructor profiles, view assigned courses, and control faculty account access ({total} total)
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
            <span>Add Teacher</span>
          </button>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}
        >
          <div style={{ flex: '1 1 260px' }}>
            <input
              type="text"
              placeholder="Search by name, employee ID, or email..."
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
        <Alert type="danger" title="Faculty Directory Error" onClose={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      <GlassCard className="p-6">
        <DataTable<AdminTeacherListItem>
          columns={columns}
          data={teachers}
          keyExtractor={(t) => t.id}
          isLoading={isLoading}
          emptyMessage="No Faculty Members Found"
          emptyDescription="No teacher records match your current search or department filter."
        />

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} ({total} teachers)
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
        title={detailTeacher ? `${detailTeacher.firstName} ${detailTeacher.lastName}` : 'Faculty Profile'}
        maxWidth="lg"
      >
        {detailError && (
          <Alert type="danger" title="Load Error" className="mb-6">
            {detailError}
          </Alert>
        )}
        {isDetailLoading ? (
          <SkeletonLoader type="card" />
        ) : detailTeacher ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Employee ID</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{detailTeacher.employeeId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</div>
                <div>{detailTeacher.email}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Department</div>
                <div style={{ fontWeight: 600 }}>{detailTeacher.department}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Designation</div>
                <div>{detailTeacher.designation}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Joining Date</div>
                <div>{detailTeacher.joiningDate}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</div>
                <Badge variant={detailTeacher.isActive ? 'success' : 'danger'} size="sm">
                  {detailTeacher.isActive ? 'ACTIVE' : 'SUSPENDED'}
                </Badge>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phone</div>
                <div>{detailTeacher.phone || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Qualification</div>
                <div>{detailTeacher.qualification || '—'}</div>
              </div>
            </div>
            {detailTeacher.specialization && (
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Specialization</div>
                <div>{detailTeacher.specialization}</div>
              </div>
            )}

            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BookOpen size={16} /> Assigned Courses ({assignedCourses.length})
              </h4>
              {assignedCourses.length === 0 ? (
                <EmptyState
                  title="No Courses Assigned"
                  description="This instructor is not currently assigned to any courses. Assign courses from the Courses Catalog tab."
                />
              ) : (
                <div className="table-responsive-wrapper">
                  <table className="glass-data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course Name</th>
                        <th>Sem</th>
                        <th>Enrolled</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedCourses.map((c) => (
                        <tr key={c.courseId}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{c.courseCode}</td>
                          <td>{c.courseName}</td>
                          <td>Sem {c.semester}</td>
                          <td>{c.enrolledStudentsCount}</td>
                          <td>
                            <Badge variant={c.isActive ? 'success' : 'neutral'} size="sm">
                              {c.isActive ? 'ACTIVE' : 'INACTIVE'}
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

      {/* CREATE TEACHER MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        title="Add New Faculty Member"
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
              <label className="form-label">Employee ID *</label>
              <input
                type="text"
                placeholder="e.g. EMP-2026-010"
                className="form-input"
                value={createForm.employeeId}
                onChange={(e) => setCreateForm((p) => ({ ...p, employeeId: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Department *</label>
              <input
                type="text"
                placeholder="e.g. Computer Science"
                className="form-input"
                value={createForm.department}
                onChange={(e) => setCreateForm((p) => ({ ...p, department: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Designation</label>
              <input
                type="text"
                className="form-input"
                value={createForm.designation || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, designation: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label">Joining Date *</label>
              <input
                type="date"
                className="form-input"
                value={createForm.joiningDate}
                onChange={(e) => setCreateForm((p) => ({ ...p, joiningDate: e.target.value }))}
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
              <label className="form-label">Qualification</label>
              <input
                type="text"
                className="form-input"
                value={createForm.qualification || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, qualification: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Specialization</label>
            <input
              type="text"
              className="form-input"
              value={createForm.specialization || ''}
              onChange={(e) => setCreateForm((p) => ({ ...p, specialization: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isCreating} onClick={() => setIsCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT TEACHER MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isUpdating && setIsEditOpen(false)}
        title={`Edit Faculty — ${editTarget?.employeeId || ''}`}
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
              <label className="form-label">Designation</label>
              <input
                type="text"
                className="form-input"
                value={editForm.designation || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, designation: e.target.value }))}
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
              <label className="form-label">Qualification</label>
              <input
                type="text"
                className="form-input"
                value={editForm.qualification || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, qualification: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Specialization</label>
            <input
              type="text"
              className="form-input"
              value={editForm.specialization || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, specialization: e.target.value }))}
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
        title={statusTarget?.isActive ? 'Confirm Faculty Deactivation' : 'Confirm Faculty Activation'}
        maxWidth="sm"
      >
        {statusError && (
          <Alert type="danger" title="Status Update Failed" onClose={() => setStatusError(null)} className="mb-6">
            {statusError}
          </Alert>
        )}
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          {statusTarget?.isActive
            ? `Deactivating ${statusTarget.firstName} ${statusTarget.lastName} (${statusTarget.employeeId}) will disable login access while preserving assigned courses and grading history.`
            : `Reactivating ${statusTarget?.firstName} ${statusTarget?.lastName} (${statusTarget?.employeeId}) will restore portal access.`}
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
