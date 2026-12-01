import { api } from './api';

export interface EnrollmentItem {
  id: number;
  studentId: number;
  studentName: string;
  enrollmentNumber: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  status: 'enrolled' | 'completed' | 'dropped';
  enrolledAt: string;
}

export interface EnrollmentFilterParams {
  studentId?: number;
  courseId?: number;
  status?: string;
  page?: number;
  limit?: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentItem[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateEnrollmentPayload {
  studentId: number;
  courseId: number;
}

export async function listEnrollments(params?: EnrollmentFilterParams): Promise<EnrollmentItem[]> {
  const response = await api.get<{
    success: boolean;
    enrollments: EnrollmentItem[];
    total?: number;
    page?: number;
    limit?: number;
  }>('/enrollments', { params });
  return response.data.enrollments;
}

export async function listEnrollmentsPaginated(
  params?: EnrollmentFilterParams
): Promise<EnrollmentListResponse> {
  const response = await api.get<{
    success: boolean;
    enrollments: EnrollmentItem[];
    total: number;
    page: number;
    limit: number;
  }>('/enrollments', { params });
  return {
    enrollments: response.data.enrollments,
    total: response.data.total,
    page: response.data.page,
    limit: response.data.limit,
  };
}

export async function createEnrollment(payload: CreateEnrollmentPayload): Promise<EnrollmentItem> {
  const response = await api.post<{ success: boolean; message: string; data: EnrollmentItem }>(
    '/enrollments',
    payload
  );
  return response.data.data;
}

export async function deleteEnrollment(id: number): Promise<{ id: number; status: string }> {
  const response = await api.delete<{ success: boolean; message: string; data: { id: number; status: string } }>(
    `/enrollments/${id}`
  );
  return response.data.data;
}
