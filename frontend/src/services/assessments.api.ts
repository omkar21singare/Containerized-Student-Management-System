import { api } from './api';

export interface AssessmentItem {
  id: number;
  courseId: number;
  title: string;
  type: 'quiz' | 'midterm' | 'final' | 'assignment' | 'project';
  maxMarks: number;
  assessmentDate: string;
  createdBy: number;
  createdAt: string;
}

export interface CreateAssessmentPayload {
  title: string;
  type: 'quiz' | 'midterm' | 'final' | 'assignment' | 'project';
  maxMarks: number;
  assessmentDate: string;
}

export interface MarkRecordInput {
  studentId: number;
  marksObtained: number;
  remarks?: string;
}

export interface AssessmentMarkDetail {
  markId: number;
  studentId: number;
  studentName: string;
  enrollmentNumber: string;
  department: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  remarks: string | null;
  updatedAt: string;
}

export interface AssessmentMarksResponse {
  assessmentId: number;
  courseId: number;
  title: string;
  maxMarks: number;
  totalStudentsRecorded: number;
  records: AssessmentMarkDetail[];
}

export async function createCourseAssessment(
  courseId: number,
  payload: CreateAssessmentPayload
): Promise<AssessmentItem> {
  const response = await api.post<{ success: boolean; message: string; data: AssessmentItem }>(
    `/courses/${courseId}/assessments`,
    payload
  );
  return response.data.data;
}

export async function getCourseAssessments(courseId: number): Promise<AssessmentItem[]> {
  const response = await api.get<{ success: boolean; count: number; data: AssessmentItem[] }>(
    `/courses/${courseId}/assessments`
  );
  return response.data.data;
}

export async function recordAssessmentMarks(
  assessmentId: number,
  records: MarkRecordInput[]
): Promise<{ count: number }> {
  const response = await api.post<{ success: boolean; message: string; count: number }>(
    `/assessments/${assessmentId}/marks`,
    { records }
  );
  return { count: response.data.count };
}

export async function getAssessmentMarks(assessmentId: number): Promise<AssessmentMarksResponse> {
  const response = await api.get<{ success: boolean; data: AssessmentMarksResponse }>(
    `/assessments/${assessmentId}/marks`
  );
  return response.data.data;
}
