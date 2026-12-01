import { api } from './api';

export interface StudentProfile {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
  department: string;
  semester: number;
  admissionDate: string;
  email: string;
  createdAt: string;
}

export interface EnrolledCourse {
  enrollmentId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear?: string;
  status?: string;
  enrollmentStatus?: string;
  enrolledAt: string;
  teacherName?: string | null;
  teacherDesignation?: string | null;
  instructor?: {
    id: number | null;
    name: string | null;
    designation: string | null;
    department: string | null;
  } | null;
}

export interface CourseAttendanceSummary {
  courseId: number;
  courseCode: string;
  courseName: string;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendancePercentage: number;
}

export interface AttendanceSummary {
  overall: {
    totalSessions: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    attendancePercentage: number;
  };
  byCourse: CourseAttendanceSummary[];
}

export interface StudentMarkRecord {
  markId: number;
  assessmentId: number;
  assessmentTitle: string;
  assessmentType: 'quiz' | 'midterm' | 'final' | 'assignment' | 'project';
  assessmentDate: string;
  maxMarks: number;
  marksObtained: number;
  remarks: string | null;
  percentage: number;
  courseId: number;
  courseCode: string;
  courseName: string;
}

export interface StudentMarksSummary {
  summary: {
    totalAssessments: number;
    totalMarksObtained: number;
    totalMaxMarks: number;
    overallPercentage: number;
  };
  records: StudentMarkRecord[];
}

export async function getStudentProfile(): Promise<StudentProfile> {
  const response = await api.get<{ success: boolean; data: StudentProfile }>('/students/me');
  return response.data.data;
}

export async function getStudentCourses(): Promise<EnrolledCourse[]> {
  const response = await api.get<{ success: boolean; count: number; data: EnrolledCourse[] }>('/students/me/courses');
  return response.data.data;
}

export async function getStudentCoursesById(studentId: number): Promise<EnrolledCourse[]> {
  const response = await api.get<{ success: boolean; count: number; data: EnrolledCourse[] }>(
    `/students/${studentId}/courses`
  );
  return response.data.data;
}

export async function getStudentAttendance(): Promise<AttendanceSummary> {
  const response = await api.get<{ success: boolean; data: AttendanceSummary }>('/students/me/attendance');
  return response.data.data;
}

export async function getStudentMarks(): Promise<StudentMarksSummary> {
  const response = await api.get<{ success: boolean; data: StudentMarksSummary }>('/students/me/marks');
  return response.data.data;
}
