import { api } from './api';

export interface NoticeItem {
  id: number;
  title: string;
  content: string;
  targetRole: 'all' | 'admin' | 'teacher' | 'student';
  publishedBy: number;
  isPublished: boolean;
  publishDate: string;
  publisherName: string;
  publisherEmail: string;
  publisherRole: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateNoticePayload {
  title: string;
  content: string;
  targetRole: 'all' | 'admin' | 'teacher' | 'student';
  isPublished?: boolean;
  publishDate?: string;
}

export interface UpdateNoticePayload {
  title?: string;
  content?: string;
  targetRole?: 'all' | 'admin' | 'teacher' | 'student';
  isPublished?: boolean;
  publishDate?: string;
}

export interface NoticeFilterParams {
  page?: number;
  limit?: number;
  targetRole?: string;
  search?: string;
}

export interface NoticeListResponse {
  notices: NoticeItem[];
  total: number;
  page: number;
  limit: number;
}

export async function listNotices(params?: NoticeFilterParams): Promise<NoticeItem[]> {
  const response = await api.get<{ success: boolean; notices?: NoticeItem[]; data?: NoticeItem[] }>('/notices', {
    params,
  });
  return response.data.notices || response.data.data || [];
}

export async function listNoticesPaginated(params?: NoticeFilterParams): Promise<NoticeListResponse> {
  const response = await api.get<{
    success: boolean;
    notices: NoticeItem[];
    total: number;
    page: number;
    limit: number;
  }>('/notices', { params });
  return {
    notices: response.data.notices || [],
    total: response.data.total ?? 0,
    page: response.data.page ?? 1,
    limit: response.data.limit ?? 20,
  };
}

export async function getNoticeById(id: number): Promise<NoticeItem> {
  const response = await api.get<{ success: boolean; data: NoticeItem }>(`/notices/${id}`);
  return response.data.data;
}

export async function createNotice(payload: CreateNoticePayload): Promise<NoticeItem> {
  const response = await api.post<{ success: boolean; message: string; data: NoticeItem }>(
    '/notices',
    payload
  );
  return response.data.data;
}

export async function updateNotice(id: number, payload: UpdateNoticePayload): Promise<NoticeItem> {
  const response = await api.put<{ success: boolean; message: string; data: NoticeItem }>(
    `/notices/${id}`,
    payload
  );
  return response.data.data;
}

export async function deleteNotice(id: number): Promise<{ id: number; deleted: boolean }> {
  const response = await api.delete<{ success: boolean; message: string; data: { id: number; deleted: boolean } }>(
    `/notices/${id}`
  );
  return response.data.data;
}
