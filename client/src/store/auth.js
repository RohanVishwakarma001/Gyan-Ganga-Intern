import { create } from 'zustand';
import { api, setAccessToken, registerAuthListener } from '../lib/api.js';

export const useAuth = create((set, get) => ({
  user: null,
  ready: false, // becomes true after the initial refresh attempt

  setSession: ({ user, accessToken }) => {
    setAccessToken(accessToken || null);
    set({ user: user || null });
  },

  async bootstrap() {
    try {
      const { data } = await api.post('/auth/refresh');
      setAccessToken(data.accessToken);
      set({ user: data.user });
    } catch {
      setAccessToken(null);
      set({ user: null });
    } finally {
      set({ ready: true });
    }
  },

  async login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    get().setSession(data);
    return data.user;
  },

  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    get().setSession(data);
    return data.user;
  },

  async refreshUser() {
    const { data } = await api.get('/auth/me');
    set({ user: data.user });
    return data.user;
  },

  async logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    setAccessToken(null);
    set({ user: null });
  },

  isAdmin: () => ['admin', 'super_admin'].includes(get().user?.role),
}));

// Let the axios refresh interceptor update the store.
registerAuthListener((data) => {
  if (data) useAuth.setState({ user: data.user });
  else useAuth.setState({ user: null });
});
