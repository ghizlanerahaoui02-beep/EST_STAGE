import { api } from './apiClient.js';

export async function getProfil() {
  return api.get('/etudiant/profil.php');
}

export async function updateProfil(payload) {
  return api.patch('/etudiant/profil.php', payload);
}
