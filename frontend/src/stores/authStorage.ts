import type { AuthSession } from '@/types/domain';

export const AUTH_STORAGE_KEY = 'career-auth-session';
export const AUTH_TOKEN_KEY = 'career-token';
export const AUTH_WELCOME_KEY = 'career-welcome-payload';

export function saveStoredAuth(session: AuthSession) {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  window.localStorage.setItem(AUTH_TOKEN_KEY, session.token);
}

export function loadStoredAuth() {
  const value = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as AuthSession;
  } catch {
    clearStoredAuth();
    return null;
  }
}

export function clearStoredAuth() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.sessionStorage.removeItem(AUTH_WELCOME_KEY);
}
