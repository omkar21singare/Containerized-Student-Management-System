import { api } from './api';

export interface TeacherProfile {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  employeeId: string;
  department: string;
  designation: string;
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  joiningDate: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface AssignedCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear: string;
  isActive: boolean;
  enrolledStudentsCount: number;
  totalSessionsHeld?: number;
  totalAssessmentsCount?: number;
}

export interface CourseStudent {
  studentId: number;
  userId: number;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  email: string;
  department: string;
  semester: number;
  enrollmentId: number;
  enrollmentStatus: string;
  enrolledAt: string;
}

export interface AttendanceRecordInput {
  studentId: number;
  status: 'present' | 'absent' | 'late';
}

export interface AttendanceSessionResult {
  sessionId: number;
  courseId: number;
  sessionDate: string;
  createdBy: number;
  totalStudentsRecorded: number;
  records: AttendanceRecordInput[];
}

export interface CourseAttendanceSession {
  sessionId: number;
  sessionDate: string;
  createdBy: number;
  createdAt: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendancePercentage: number;
}

export async function getTeacherProfile(): Promise<TeacherProfile> {
  const response = await api.get<{ success: boolean; data: TeacherProfile }>('/teachers/me');
  return response.data.data;
}

export async function getTeacherCourses(): Promise<AssignedCourse[]> {
  const response = await api.get<{ success: boolean; count: number; data: AssignedCourse[] }>('/teachers/me/courses');
  return response.data.data;
}

export async function getTeacherCoursesById(teacherId: number): Promise<AssignedCourse[]> {
  const response = await api.get<{ success: boolean; count: number; data: AssignedCourse[] }>(
    `/teachers/${teacherId}/courses`
  );
  return response.data.data;
}

export async function getCourseStudents(courseId: number): Promise<CourseStudent[]> {
  const response = await api.get<{ success: boolean; count: number; data: CourseStudent[] }>(`/courses/${courseId}/students`);
  return response.data.data;
}

export async function recordCourseAttendance(
  courseId: number,
  sessionDate: string,
  records: AttendanceRecordInput[]
): Promise<AttendanceSessionResult> {
  const response = await api.post<{ success: boolean; message: string; data: AttendanceSessionResult }>(
    `/courses/${courseId}/attendance`,
    { sessionDate, records }
  );
  return response.data.data;
}

export async function getCourseAttendanceHistory(courseId: number): Promise<CourseAttendanceSession[]> {
  const response = await api.get<{ success: boolean; count: number; data: CourseAttendanceSession[] }>(
    `/courses/${courseId}/attendance`
  );
  return response.data.data;
}
