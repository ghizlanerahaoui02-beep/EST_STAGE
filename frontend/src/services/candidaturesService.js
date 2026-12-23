import { api } from './apiClient.js';

export async function getCandidatures(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return api.get(`/candidatures/index.php${suffix}`);
}

export async function createCandidature(payload) {
  return api.post('/candidatures/index.php', payload);
}

export async function updateCandidatureStatus(id, statut) {
  return api.patch(`/candidatures/index.php?id=${encodeURIComponent(id)}`, { statut });
}
