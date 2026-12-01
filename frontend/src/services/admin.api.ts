import { api } from './api';

export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  activeCourses: number;
  totalCourses: number;
  totalEnrollments: number;
  activeEnrollments: number;
  activeUsers: number;
  inactiveUsers: number;
  totalAttendanceSessions: number;
  totalAttendanceRecords: number;
  overallAttendancePercentage: number;
}

export interface AdminStudentListItem {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  department: string;
  semester: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminStudentDetail extends AdminStudentListItem {
  phone: string | null;
  address: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  admissionDate: string;
}

export interface CreateStudentPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  department: string;
  semester: number;
  admissionDate: string;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  phone?: string | null;
  address?: string | null;
}

export interface UpdateStudentPayload {
  firstName?: string;
  lastName?: string;
  department?: string;
  semester?: number;
  phone?: string | null;
  address?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  dateOfBirth?: string | null;
}

export interface AdminTeacherListItem {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  employeeId: string;
  department: string;
  designation: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminTeacherDetail extends AdminTeacherListItem {
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  joiningDate: string;
}

export interface CreateTeacherPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  employeeId: string;
  department: string;
  designation?: string;
  phone?: string | null;
  qualification?: string | null;
  specialization?: string | null;
  joiningDate: string;
}

export interface UpdateTeacherPayload {
  firstName?: string;
  lastName?: string;
  department?: string;
  designation?: string | null;
  phone?: string | null;
  qualification?: string | null;
  specialization?: string | null;
}

export interface AdminQueryFilter {
  search?: string;
  department?: string;
  semester?: number;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const response = await api.get<{ success: boolean; data: AdminStats }>('/admin/stats');
  return response.data.data;
}

export async function listAdminStudents(params?: AdminQueryFilter): Promise<{
  students: AdminStudentListItem[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const response = await api.get<{
    success: boolean;
    count: number;
    total: number;
    page: number;
    totalPages: number;
    students: AdminStudentListItem[];
  }>('/admin/students', { params });
  return {
    students: response.data.students,
    total: response.data.total,
    page: response.data.page,
    totalPages: response.data.totalPages,
  };
}

export async function getAdminStudent(id: number): Promise<AdminStudentDetail> {
  const response = await api.get<{ success: boolean; data: AdminStudentDetail }>(`/admin/students/${id}`);
  return response.data.data;
}

export async function createAdminStudent(payload: CreateStudentPayload): Promise<AdminStudentDetail> {
  const response = await api.post<{ success: boolean; message: string; data: AdminStudentDetail }>(
    '/admin/students',
    payload
  );
  return response.data.data;
}

export async function updateAdminStudent(id: number, payload: UpdateStudentPayload): Promise<AdminStudentDetail> {
  const response = await api.put<{ success: boolean; message: string; data: AdminStudentDetail }>(
    `/admin/students/${id}`,
    payload
  );
  return response.data.data;
}

export async function setStudentStatus(id: number, isActive: boolean): Promise<AdminStudentDetail> {
  const response = await api.patch<{ success: boolean; data: AdminStudentDetail }>(
    `/admin/students/${id}/status`,
    { isActive }
  );
  return response.data.data;
}

export async function listAdminTeachers(params?: AdminQueryFilter): Promise<{
  teachers: AdminTeacherListItem[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const response = await api.get<{
    success: boolean;
    count: number;
    total: number;
    page: number;
    totalPages: number;
    teachers: AdminTeacherListItem[];
  }>('/admin/teachers', { params });
  return {
    teachers: response.data.teachers,
    total: response.data.total,
    page: response.data.page,
    totalPages: response.data.totalPages,
  };
}

export async function getAdminTeacher(id: number): Promise<AdminTeacherDetail> {
  const response = await api.get<{ success: boolean; data: AdminTeacherDetail }>(`/admin/teachers/${id}`);
  return response.data.data;
}

export async function createAdminTeacher(payload: CreateTeacherPayload): Promise<AdminTeacherDetail> {
  const response = await api.post<{ success: boolean; message: string; data: AdminTeacherDetail }>(
    '/admin/teachers',
    payload
  );
  return response.data.data;
}

export async function updateAdminTeacher(id: number, payload: UpdateTeacherPayload): Promise<AdminTeacherDetail> {
  const response = await api.put<{ success: boolean; message: string; data: AdminTeacherDetail }>(
    `/admin/teachers/${id}`,
    payload
  );
  return response.data.data;
}

export async function setTeacherStatus(id: number, isActive: boolean): Promise<AdminTeacherDetail> {
  const response = await api.patch<{ success: boolean; data: AdminTeacherDetail }>(
    `/admin/teachers/${id}/status`,
    { isActive }
  );
  return response.data.data;
}
