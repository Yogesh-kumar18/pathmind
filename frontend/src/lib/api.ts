import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('pathmind_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('pathmind_token');
        localStorage.removeItem('pathmind_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authApi = {
  register: (data: { email: string; username: string; password: string; full_name?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Roadmap APIs
export const roadmapApi = {
  generate: (data: {
    skill: string;
    goal: string;
    duration_weeks: number;
    daily_hours: number;
    experience_level: string;
  }) => api.post('/roadmaps/generate', data),
  list: () => api.get('/roadmaps/'),
  get: (id: number) => api.get(`/roadmaps/${id}`),
  completeTask: (taskId: number, data: {
    is_completed: boolean;
    confidence_level?: number;
    notes?: string;
    study_minutes?: number;
  }) => api.post(`/roadmaps/tasks/${taskId}/complete`, data),
  getTodaysTasks: () => api.get('/roadmaps/today/tasks'),
};

// Dashboard APIs
export const dashboardApi = {
  get: () => api.get('/dashboard/'),
};

// Mentor APIs
export const mentorApi = {
  chat: (data: { message: string; roadmap_id?: number; chat_id?: number }) =>
    api.post('/mentor/chat', data),
  getChats: () => api.get('/mentor/chats'),
};
