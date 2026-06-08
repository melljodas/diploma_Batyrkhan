import axios from 'axios';

// В проде фронт и API на одном домене (nginx проксирует /api), поэтому базовый
// URL относительный — конкретный домен нигде не зашивается. Для локальной
// разработки можно задать VITE_API_URL (например, http://localhost:3000).
const BASE = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3000');

export const api = axios.create({ baseURL: BASE, withCredentials: true });

let _token: string | null = null;

api.interceptors.request.use((config) => {
  if (_token) config.headers.Authorization = `Bearer ${_token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const orig = error.config;
    if (error.response?.status === 401 && !orig._retry) {
      orig._retry = true;
      try {
        const { data } = await axios.post<{ accessToken: string }>(`${BASE}/api/auth/refresh`, {}, { withCredentials: true });
        _token = data.accessToken;
        orig.headers.Authorization = `Bearer ${_token}`;
        return api(orig);
      } catch {
        _token = null;
      }
    }
    return Promise.reject(error);
  }
);

export interface AuthUser { id: string; name: string; email: string; isOwner: boolean; isAdmin?: boolean; }

export async function loginApi(email: string, password: string): Promise<AuthUser> {
  const { data } = await api.post<{ accessToken: string; user: AuthUser }>('/api/auth/login', { email, password });
  _token = data.accessToken;
  return data.user;
}

export async function registerApi(name: string, email: string, password: string, isOwner: boolean): Promise<AuthUser> {
  const { data } = await api.post<{ accessToken: string; user: AuthUser }>('/api/auth/register', { name, email, password, isOwner });
  _token = data.accessToken;
  return data.user;
}

export async function refreshSession(): Promise<AuthUser | null> {
  try {
    const { data } = await axios.post<{ accessToken: string; user: AuthUser }>(`${BASE}/api/auth/refresh`, {}, { withCredentials: true });
    _token = data.accessToken;
    return data.user;
  } catch {
    return null;
  }
}

export async function logoutApi(): Promise<void> {
  try {
    await api.post('/api/auth/logout');
  } finally {
    _token = null;
  }
}

export interface MeProfile extends AuthUser {
  avatar?: string | null;
  phone?: string | null;
  bio?: string | null;
  createdAt?: string;
}

export async function getMe(): Promise<MeProfile> {
  const { data } = await api.get<MeProfile>('/api/users/me');
  return data;
}

export async function deleteAccountApi(): Promise<void> {
  try {
    await api.delete('/api/users/me');
  } finally {
    _token = null;
  }
}
