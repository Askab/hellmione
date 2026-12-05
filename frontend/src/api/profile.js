import { api } from './client';

export function fetchProfile() {
  return api.get('/api/profile');
}

// { name (inline HTML), title, status_text, profile_picture_border_id }
export function updateProfile(data) {
  return api.put('/api/profile', data);
}

export function uploadAvatar(image) {
  return api.upload('/api/profile/avatar', { image });
}

export function uploadCover(image) {
  return api.upload('/api/profile/cover', { image });
}

export function changePassword({ currentPassword, password, passwordConfirmation }) {
  return api.put('/api/profile/password', {
    current_password: currentPassword,
    password,
    password_confirmation: passwordConfirmation,
  });
}

// Returns { nameplate_url }
export function uploadNameplate(image) {
  return api.upload('/api/profile/nameplate', { image });
}

export function deleteNameplate() {
  return api.delete('/api/profile/nameplate');
}

export function fetchBorders() {
  return api.get('/api/profile-picture-borders');
}
