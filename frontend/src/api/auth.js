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

// Public auth settings: { registration_enabled: boolean }
export function fetchAuthConfig() {
  return api.get('/api/auth/config');
}

export async function register({ name, email, password, passwordConfirmation }) {
  await ensureCsrfCookie();
  return api.post('/api/register', {
    name,
    email,
    password,
    password_confirmation: passwordConfirmation,
  });
}

export async function forgotPassword(email) {
  await ensureCsrfCookie();
  return api.post('/api/forgot-password', { email });
}

export async function resetPassword({ token, email, password, passwordConfirmation }) {
  await ensureCsrfCookie();
  return api.post('/api/reset-password', {
    token,
    email,
    password,
    password_confirmation: passwordConfirmation,
  });
}

// `search` is the signed query string from the email link (`?expires=…&signature=…`).
export async function verifyEmail(id, hash, search) {
  await ensureCsrfCookie();
  return api.post(
    `/api/email/verify/${encodeURIComponent(id)}/${encodeURIComponent(hash)}${search}`,
  );
}
