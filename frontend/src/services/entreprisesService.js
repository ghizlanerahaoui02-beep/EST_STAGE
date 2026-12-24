import { api } from './apiClient.js';

export async function getEntrepriseProfil() {
  return api.get('/entreprise/profil.php');
}

export async function updateEntrepriseProfil(payload) {
  return api.patch('/entreprise/profil.php', payload);
}
