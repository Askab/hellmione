import { api, ensureCsrfCookie } from './client';

export async function login(email, password, remember = false) {
  await ensureCsrfCookie();
  return api.post('/api/login', { email, password, remember });
}

export function logout() {
  return api.post('/api/logout');
}

// Returns the logged-in user, or null if there is no session.
export async function fetchCurrentUser() {
  try {
    return await api.get('/api/user');
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}
