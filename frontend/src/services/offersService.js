import { api } from './apiClient.js';

export async function getOffers(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, value);
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return api.get(`/offers/index.php${suffix}`);
}

export async function getOffer(id) {
  return api.get(`/offers/index.php?id=${encodeURIComponent(id)}`);
}

export async function getMyOffers(params = {}) {
  return getOffers({ ...params, mine: '1' });
}

export async function createOffer(payload) {
  return api.post('/offers/index.php', payload);
}

export async function updateOffer(id, payload) {
  return api.patch(`/offers/index.php?id=${encodeURIComponent(id)}`, payload);
}

export async function deleteOffer(id) {
  return api.del(`/offers/index.php?id=${encodeURIComponent(id)}`);
}

export async function updateOfferStatus(id, statut) {
  return api.patch(`/offers/index.php?id=${encodeURIComponent(id)}`, { statut });
}
