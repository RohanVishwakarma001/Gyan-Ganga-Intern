import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_URL || '') + '/api';

export const api = axios.create({ baseURL, withCredentials: true });

let accessToken = null;
let onAuthChange = null;

export function setAccessToken(token) {
  accessToken = token;
}
export function registerAuthListener(fn) {
  onAuthChange = fn;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Transparent access-token refresh on 401 (rotating refresh cookie).
let refreshing = null;
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.includes('/auth/');

    if (status === 401 && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        refreshing = refreshing || api.post('/auth/refresh');
        const { data } = await refreshing;
        refreshing = null;
        accessToken = data.accessToken;
        onAuthChange?.(data);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (e) {
        refreshing = null;
        onAuthChange?.(null);
      }
    }
    return Promise.reject(error);
  },
);

export const apiError = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.error || err?.message || fallback;
