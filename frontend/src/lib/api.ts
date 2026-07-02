import { ApiError } from './types';

// In Next.js with rewrites, we can just use /api which will proxy to the backend
const API_BASE = '/api';

export const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

export const setToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
  }
};

export const removeToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
  }
};

const getHeaders = (isJson = true): HeadersInit => {
  const headers: Record<string, string> = {};
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (response.status === 401) {
    removeToken();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new Error('Oturumunuz süresi doldu. Lütfen tekrar giriş yapın.');
  }

  if (!response.ok) {
    try {
      const errorData = await response.json() as ApiError;
      throw new Error(errorData.error || 'Bir hata oluştu.');
    } catch (e) {
      if (e instanceof Error && e.message !== 'Unexpected end of JSON input') {
        throw e;
      }
      throw new Error(`HTTP Hata: ${response.status}`);
    }
  }

  if (response.status === 204) {
    return {} as T;
  }

  return await response.json() as T;
};

export const apiGet = async <T>(endpoint: string): Promise<T> => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'GET',
    headers: getHeaders(),
  });
  return handleResponse<T>(response);
};

export const apiPost = async <T>(endpoint: string, body: unknown): Promise<T> => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  return handleResponse<T>(response);
};

export const apiPut = async <T>(endpoint: string, body: unknown): Promise<T> => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  return handleResponse<T>(response);
};

export const apiDelete = async (endpoint: string): Promise<void> => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  await handleResponse<void>(response);
};

export const apiPostFormData = async <T>(endpoint: string, formData: FormData): Promise<T> => {
  const headers = getHeaders(false);
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: formData,
  });
  return handleResponse<T>(response);
};

export const apiGetBlob = async (endpoint: string): Promise<Blob> => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'GET',
    headers: getHeaders(),
  });
  
  if (response.status === 401) {
    removeToken();
    if (typeof window !== 'undefined') window.location.href = '/login';
    throw new Error('Oturumunuz süresi doldu.');
  }
  
  if (!response.ok) {
    throw new Error(`HTTP Hata: ${response.status}`);
  }
  
  return await response.blob();
};
