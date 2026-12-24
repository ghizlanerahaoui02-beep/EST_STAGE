import { api } from './apiClient.js';

export async function getStages(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return api.get(`/stages/index.php${suffix}`);
}

export async function getStage(id) {
  return api.get(`/stages/index.php?id=${encodeURIComponent(id)}`);
}

export async function updateStage(id, payload) {
  return api.patch(`/stages/index.php?id=${encodeURIComponent(id)}`, payload);
}

export async function updateStageStatus(id, statut) {
  return updateStage(id, { statut });
}
