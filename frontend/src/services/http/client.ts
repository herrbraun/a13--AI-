import axios from 'axios';
import { AUTH_TOKEN_KEY, clearStoredAuth } from '@/stores/authStorage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000
});

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function getAuthToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

client.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        clearStoredAuth();
        if (!window.location.pathname.startsWith('/auth/login')) {
          window.location.assign('/auth/login?reason=expired');
        }
      }


      const message =
        typeof error.response?.data?.message === 'string'
          ? error.response.data.message
          : error.message || '请求失败，请稍后重试';
      return Promise.reject(new Error(message));
    }

    return Promise.reject(error);
  }
);

export default client;
