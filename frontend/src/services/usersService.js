import { api } from './apiClient.js';

export async function getUsers() {
  return api.get('/admin/users.php');
}

export async function updateUserStatus(id, statut) {
  return api.patch(`/admin/users.php?id=${encodeURIComponent(id)}`, { statut });
}
