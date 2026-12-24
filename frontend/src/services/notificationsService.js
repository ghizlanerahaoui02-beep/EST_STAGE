import { api } from './apiClient.js';

export async function getNotifications() {
  return api.get('/notifications/index.php');
}

export async function markNotificationRead(id) {
  return api.patch(`/notifications/index.php?id=${encodeURIComponent(id)}`, {});
}

export async function markAllNotificationsRead() {
  return api.patch('/notifications/index.php', { all: true });
}
