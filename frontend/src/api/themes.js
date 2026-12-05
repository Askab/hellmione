import { api } from './client';

// Returns { themes: [{ id, name, is_system, data }], active_theme_id }
export function fetchThemes() {
  return api.get('/api/themes');
}

export function createTheme(name, data) {
  return api.post('/api/themes', { name, data });
}

export function updateTheme(id, name, data) {
  return api.put(`/api/themes/${id}`, { name, data });
}

export function activateTheme(id) {
  return api.post(`/api/themes/${id}/activate`);
}

// Returns { active_theme_id } (falls back to a system theme)
export function deleteTheme(id) {
  return api.delete(`/api/themes/${id}`);
}
