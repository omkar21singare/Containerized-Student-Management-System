import { api } from './api';

export interface CourseCatalogItem {
  id: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear: string;
  isActive: boolean;
  teacherId: number | null;
  teacherName: string | null;
  teacherDesignation: string | null;
  enrolledStudentsCount: number;
  createdAt?: string;
}

export interface CourseDetail extends CourseCatalogItem {
  teacherEmail?: string | null;
  teacherPhone?: string | null;
}

export interface CourseFilterParams {
  department?: string;
  semester?: number;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CourseListResponse {
  courses: CourseCatalogItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateCoursePayload {
  courseCode: string;
  courseName: string;
  description?: string | null;
  department: string;
  semester: number;
  credits?: number;
  teacherId?: number | null;
  academicYear?: string;
}

export interface UpdateCoursePayload {
  courseName?: string;
  description?: string | null;
  department?: string;
  semester?: number;
  credits?: number;
  teacherId?: number | null;
  academicYear?: string;
  isActive?: boolean;
}

export async function listCourses(params?: CourseFilterParams): Promise<CourseListResponse> {
  const response = await api.get<{
    success: boolean;
    count: number;
    total: number;
    page: number;
    totalPages: number;
    courses: CourseCatalogItem[];
  }>('/courses', { params });
  return {
    courses: response.data.courses,
    total: response.data.total,
    page: response.data.page,
    totalPages: response.data.totalPages,
  };
}

export async function getCourseById(id: number): Promise<CourseDetail> {
  const response = await api.get<{ success: boolean; data: CourseDetail }>(`/courses/${id}`);
  return response.data.data;
}

export async function createCourse(payload: CreateCoursePayload): Promise<CourseDetail> {
  const response = await api.post<{ success: boolean; message: string; data: CourseDetail }>(
    '/courses',
    payload
  );
  return response.data.data;
}

export async function updateCourse(id: number, payload: UpdateCoursePayload): Promise<CourseDetail> {
  const response = await api.put<{ success: boolean; message: string; data: CourseDetail }>(
    `/courses/${id}`,
    payload
  );
  return response.data.data;
}
