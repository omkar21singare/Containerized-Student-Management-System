import axios from 'axios';

export interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  department?: string;
  identifier?: string;
  semester?: number;
  designation?: string;
}

export interface AuthUser {
  id: number;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  isActive: boolean;
  profile?: UserProfile;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: AuthUser;
  };
}

export interface HealthResponse {
  status: string;
  message: string;
  version: string;
  uptime: number;
  timestamp: string;
  database: {
    connected: boolean;
    message: string;
    host: string;
    database: string;
  };
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT Bearer token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sms_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token expiry / unauthorized states
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error.config?.url || '');
    if (error.response && error.response.status === 401 && !requestUrl.includes('/auth/login')) {
      // Auto-clear invalid/expired token and dispatch state synchronization event
      localStorage.removeItem('sms_auth_token');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sms:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extracts a structured backend error message from an Axios/API failure when available.
 */
export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: { message?: string }; message?: string }
      | undefined;
    const apiMessage = data?.error?.message || data?.message;
    if (apiMessage && typeof apiMessage === 'string') {
      return apiMessage;
    }
    if (err.code === 'ECONNABORTED') {
      return 'Request timed out. Please check your connection and try again.';
    }
    if (!err.response) {
      return 'Unable to reach the server. Please verify the API is running.';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await api.get<HealthResponse>('/health');
  return response.data;
}

export async function loginApi(credentials: { email: string; password: string }): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/auth/login', credentials);
  return response.data;
}

export async function logoutApi(): Promise<{ success: boolean; message: string }> {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const response = await api.get<{ success: boolean; data: AuthUser }>('/auth/me');
  return response.data.data;
}

// Re-export specialized API modules
export * from './students.api';
export * from './teachers.api';
export * from './admin.api';
export * from './courses.api';
export * from './assessments.api';
export * from './notices.api';
export * from './enrollments.api';
