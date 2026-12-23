import { api } from './apiClient.js';

export async function login(credentials) {
  return api.post('/auth/login.php', credentials);
}

export async function logout() {
  return api.post('/auth/logout.php');
}

export async function getCurrentUser() {
  return api.get('/auth/me.php');
}
