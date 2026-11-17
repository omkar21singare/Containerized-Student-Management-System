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

// Request interceptor to attach JWT if present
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

// Response interceptor to handle token expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Auto-clear invalid/expired token
      localStorage.removeItem('sms_auth_token');
    }
    return Promise.reject(error);
  }
);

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
