import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Send,
  Search,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  listNoticesPaginated,
  createNotice,
  updateNotice,
  deleteNotice,
  NoticeItem,
  CreateNoticePayload,
  UpdateNoticePayload,
} from '../../services/notices.api';
import { extractApiErrorMessage } from '../../services/api';
import {
  GlassCard,
  Modal,
  Badge,
  Alert,
  SkeletonLoader,
  EmptyState,
} from '../../components/common';

interface AdminNoticesTabProps {
  onMutated: () => void;
  onSuccess: (message: string) => void;
  externalCreateTrigger?: number;
}

const initialCreateForm: CreateNoticePayload = {
  title: '',
  content: '',
  targetRole: 'all',
  isPublished: true,
  publishDate: new Date().toISOString().split('T')[0],
};

export const AdminNoticesTab: React.FC<AdminNoticesTabProps> = ({
  onMutated,
  onSuccess,
  externalCreateTrigger,
}) => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [targetRoleFilter, setTargetRoleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateNoticePayload>(initialCreateForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<NoticeItem | null>(null);
  const [editForm, setEditForm] = useState<UpdateNoticePayload>({});
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<NoticeItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reqIdRef = useRef(0);

  const fetchNotices = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setIsLoading(true);
    setListError(null);
    try {
      const res = await listNoticesPaginated({
        page,
        limit,
        targetRole: targetRoleFilter || undefined,
        search: appliedSearch.trim() || undefined,
      });
      if (reqIdRef.current !== reqId) return;
      setNotices(res.notices);
      setTotal(res.total);
    } catch (err) {
      if (reqIdRef.current !== reqId) return;
      setListError(extractApiErrorMessage(err, 'Failed to load campus notices.'));
    } finally {
      if (reqIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [page, limit, targetRoleFilter, appliedSearch]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setCreateForm(initialCreateForm);
      setCreateError(null);
      setIsCreateOpen(true);
    }
  }, [externalCreateTrigger]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.title.trim().length < 3 || createForm.title.trim().length > 200) {
      setCreateError('Notice title must be between 3 and 200 characters.');
      return;
    }
    if (createForm.content.trim().length < 3) {
      setCreateError('Notice content must be at least 3 characters.');
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createNotice({
        ...createForm,
        title: createForm.title.trim(),
        content: createForm.content.trim(),
      });
      setIsCreateOpen(false);
      onSuccess(`Notice "${created.title}" published for audience "${created.targetRole}".`);
      await fetchNotices();
      onMutated();
    } catch (err) {
      setCreateError(extractApiErrorMessage(err, 'Failed to publish notice.'));
    } finally {
      setIsCreating(false);
    }
  };

  const openEditModal = (notice: NoticeItem) => {
    setEditTarget(notice);
    setEditForm({
      title: notice.title,
      content: notice.content,
      targetRole: notice.targetRole,
      isPublished: notice.isPublished,
      publishDate: notice.publishDate,
    });
    setEditError(null);
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.title || editForm.title.trim().length < 3 || editForm.title.trim().length > 200) {
      setEditError('Notice title must be between 3 and 200 characters.');
      return;
    }
    if (!editForm.content || editForm.content.trim().length < 3) {
      setEditError('Notice content must be at least 3 characters.');
      return;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      const updated = await updateNotice(editTarget.id, {
        title: editForm.title.trim(),
        content: editForm.content.trim(),
        targetRole: editForm.targetRole,
        isPublished: editForm.isPublished,
        publishDate: editForm.publishDate,
      });
      setIsEditOpen(false);
      onSuccess(`Notice "${updated.title}" updated.`);
      await fetchNotices();
      onMutated();
    } catch (err) {
      setEditError(extractApiErrorMessage(err, 'Failed to update notice.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteNotice(deleteTarget.id);
      const removedTitle = deleteTarget.title;
      setDeleteTarget(null);
      onSuccess(`Notice "${removedTitle}" deleted.`);
      await fetchNotices();
      onMutated();
    } catch (err) {
      setDeleteError(extractApiErrorMessage(err, 'Failed to delete notice.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const getAudienceBadge = (role: NoticeItem['targetRole']) => {
    if (role === 'admin') return 'danger';
    if (role === 'teacher') return 'warning';
    if (role === 'student') return 'info';
    return 'primary';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <GlassCard className="p-6">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Institutional Notice Governance
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Publish, edit, schedule, target, and remove announcements across all campus roles ({total} total)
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
            <Send size={16} />
            <span>Publish Notice</span>
          </button>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}
        >
          <div style={{ flex: '1 1 260px' }}>
            <input
              type="text"
              placeholder="Search notice title or content..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="form-input"
            />
          </div>
          <div style={{ flex: '0 1 180px' }}>
            <select
              className="form-select"
              value={targetRoleFilter}
              onChange={(e) => {
                setPage(1);
                setTargetRoleFilter(e.target.value);
              }}
            >
              <option value="">All Target Roles</option>
              <option value="all">All Campus</option>
              <option value="student">Students</option>
              <option value="teacher">Teachers</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <button type="submit" className="btn btn-outline">
            <Search size={15} />
            <span>Search</span>
          </button>
          {(appliedSearch || targetRoleFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setAppliedSearch('');
                setTargetRoleFilter('');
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
        <Alert type="danger" title="Notices Error" onClose={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      <GlassCard className="p-6">
        {isLoading ? (
          <SkeletonLoader type="card" />
        ) : notices.length === 0 ? (
          <EmptyState
            title="No Notices Found"
            description="No announcements match your search or target audience filter."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem', fontSize: '1.08rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      {notice.title}
                    </h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <span>
                        By <strong>{notice.publisherName}</strong> ({notice.publisherRole})
                      </span>
                      <span>•</span>
                      <span>Publish Date: {notice.publishDate}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Badge variant={getAudienceBadge(notice.targetRole)} size="sm">
                      Target: {notice.targetRole.toUpperCase()}
                    </Badge>
                    <Badge variant={notice.isPublished ? 'success' : 'neutral'} size="sm">
                      {notice.isPublished ? 'PUBLISHED' : 'DRAFT'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => openEditModal(notice)}
                      className="btn btn-outline"
                      style={{ padding: '0.3rem 0.55rem', fontSize: '0.78rem' }}
                      title="Edit notice"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(notice);
                      }}
                      className="btn btn-danger"
                      style={{ padding: '0.3rem 0.55rem', fontSize: '0.78rem' }}
                      title="Delete notice"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {notice.content}
                </p>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} ({total} notices)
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

      {/* CREATE NOTICE MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        title="Publish Campus Notice"
        maxWidth="md"
      >
        <form onSubmit={handleCreateSubmit}>
          {createError && (
            <Alert type="danger" title="Validation / API Error" onClose={() => setCreateError(null)} className="mb-6">
              {createError}
            </Alert>
          )}
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              type="text"
              className="form-input"
              value={createForm.title}
              onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="form-label">Target Audience *</label>
              <select
                className="form-select"
                value={createForm.targetRole}
                onChange={(e) =>
                  setCreateForm((p) => ({
                    ...p,
                    targetRole: e.target.value as CreateNoticePayload['targetRole'],
                  }))
                }
              >
                <option value="all">All Campus Users</option>
                <option value="student">Students Only</option>
                <option value="teacher">Teachers Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>
            <div>
              <label className="form-label">Publish Date</label>
              <input
                type="date"
                className="form-input"
                value={createForm.publishDate || ''}
                onChange={(e) => setCreateForm((p) => ({ ...p, publishDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <input
                type="checkbox"
                checked={createForm.isPublished !== false}
                onChange={(e) => setCreateForm((p) => ({ ...p, isPublished: e.target.checked }))}
              />
              Publish immediately (visible to target audience)
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Announcement Content *</label>
            <textarea
              rows={5}
              className="form-textarea"
              value={createForm.content}
              onChange={(e) => setCreateForm((p) => ({ ...p, content: e.target.value }))}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-outline" disabled={isCreating} onClick={() => setIsCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCreating}>
              {isCreating ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT NOTICE MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isUpdating && setIsEditOpen(false)}
        title="Edit Notice"
        maxWidth="md"
      >
        <form onSubmit={handleEditSubmit}>
          {editError && (
            <Alert type="danger" title="Update Error" onClose={() => setEditError(null)} className="mb-6">
              {editError}
            </Alert>
          )}
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              type="text"
              className="form-input"
              value={editForm.title || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="form-label">Target Audience</label>
              <select
                className="form-select"
                value={editForm.targetRole || 'all'}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    targetRole: e.target.value as UpdateNoticePayload['targetRole'],
                  }))
                }
              >
                <option value="all">All Campus Users</option>
                <option value="student">Students Only</option>
                <option value="teacher">Teachers Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>
            <div>
              <label className="form-label">Publish Date</label>
              <input
                type="date"
                className="form-input"
                value={editForm.publishDate || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, publishDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <input
                type="checkbox"
                checked={Boolean(editForm.isPublished)}
                onChange={(e) => setEditForm((p) => ({ ...p, isPublished: e.target.checked }))}
              />
              Published
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Content *</label>
            <textarea
              rows={5}
              className="form-textarea"
              value={editForm.content || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, content: e.target.value }))}
              required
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

      {/* DELETE NOTICE CONFIRMATION */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title="Confirm Notice Deletion"
        maxWidth="sm"
      >
        {deleteError && (
          <Alert type="danger" title="Delete Failed" onClose={() => setDeleteError(null)} className="mb-6">
            {deleteError}
          </Alert>
        )}
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          Permanently delete the notice <strong>"{deleteTarget?.title}"</strong>? This action cannot be undone.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button type="button" className="btn btn-outline" disabled={isDeleting} onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" disabled={isDeleting} onClick={handleConfirmDelete}>
            {isDeleting ? 'Deleting...' : 'Delete Notice'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
