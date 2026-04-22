import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { careerService } from '@/services';
import type { AsyncState, AuthSession } from '@/types/domain';
import { getRandomWelcomeQuote } from '@/constants/welcomeQuotes';
import { AUTH_WELCOME_KEY, clearStoredAuth, loadStoredAuth, saveStoredAuth } from './authStorage';

export const useAuthStore = defineStore('auth', () => {
  const session = ref<AuthSession | null>(loadStoredAuth());
  const state = ref<AsyncState>('idle');
  const errorMessage = ref('');

  const isAuthenticated = computed(() => Boolean(session.value?.token));
  const userName = computed(() => session.value?.userName ?? '访客');

  async function login(userName: string, password: string) {
    state.value = 'loading';
    errorMessage.value = '';
    try {
      const result = await careerService.login({ username: userName, password });
      session.value = result;
      saveStoredAuth(result);
      window.sessionStorage.setItem(
        AUTH_WELCOME_KEY,
        JSON.stringify({
          userName: result.userName,
          quote: getRandomWelcomeQuote(),
          timestamp: Date.now()
        })
      );
      state.value = 'success';
    } catch (error) {
      state.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '登录失败';
      throw error;
    }
  }

  async function register(userName: string, password: string, confirmPassword: string) {
    state.value = 'loading';
    errorMessage.value = '';
    if (password !== confirmPassword) {
      state.value = 'error';
      errorMessage.value = '两次密码输入不一致';
      throw new Error(errorMessage.value);
    }
    try {
      await careerService.register({ username: userName, password });
      state.value = 'success';
    } catch (error) {
      state.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '注册失败';
      throw error;
    }
  }

  async function logout() {
    try {
      await careerService.logout();
    } finally {
      clearSession();
    }
  }

  function clearSession() {
    session.value = null;
    clearStoredAuth();
  }

  return {
    session,
    state,
    errorMessage,
    isAuthenticated,
    userName,
    login,
    register,
    logout,
    clearSession
  };
});
