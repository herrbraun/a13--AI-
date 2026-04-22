import type { Router } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { AUTH_TOKEN_KEY } from '@/stores/authStorage';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'pointerdown'] as const;

export function setupIdleLogout(router: Router) {
  const authStore = useAuthStore();
  let timer: number | undefined;

  const clearTimer = () => {
    if (timer) {
      window.clearTimeout(timer);
      timer = undefined;
    }
  };

  const startTimer = () => {
    clearTimer();
    if (!authStore.isAuthenticated) {
      return;
    }

    timer = window.setTimeout(() => {
      authStore.clearSession();
      if (router.currentRoute.value.name !== 'login') {
        router.replace({ name: 'login', query: { reason: 'idle' } });
      }
    }, IDLE_TIMEOUT_MS);
  };

  const handleActivity = () => {
    startTimer();
  };

  ACTIVITY_EVENTS.forEach((eventName) => {
    window.addEventListener(eventName, handleActivity, { passive: true });
  });

  window.addEventListener('storage', (event) => {
    if (event.key === AUTH_TOKEN_KEY && !event.newValue) {
      clearTimer();
      if (router.currentRoute.value.meta.requiresAuth) {
        router.replace({ name: 'login' });
      }
    }
  });

  startTimer();
  router.afterEach(() => {
    startTimer();
  });
}
