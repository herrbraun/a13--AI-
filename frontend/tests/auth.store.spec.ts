import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/services', () => ({
  careerService: {
    login: vi.fn(async ({ username }: { username: string }) => ({
      token: 'mock-token',
      userName: username
    })),
    register: vi.fn(async () => undefined),
    logout: vi.fn(async () => undefined)
  }
}));

import { useAuthStore } from '@/stores/auth';

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    window.localStorage.clear();
  });

  it('persists token after login', async () => {
    const store = useAuthStore();
    await store.login('demo', '123456');

    expect(store.isAuthenticated).toBe(true);
    expect(window.localStorage.getItem('career-token')).toBe('mock-token');
  });

  it('clears session after logout', async () => {
    const store = useAuthStore();
    await store.login('demo', '123456');
    await store.logout();

    expect(store.session).toBeNull();
    expect(window.localStorage.getItem('career-token')).toBeNull();
  });
});
