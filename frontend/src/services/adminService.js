const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const MOCK_USERS = [
  { id: 1, nom: 'El Amrani', prenom: 'Sara', email: 'sara.elamrani@est.ma', role: 'etudiant', statut: 'actif' },
  { id: 2, nom: 'Benali', prenom: 'Youssef', email: 'youssef.benali@est.ma', role: 'entreprise', statut: 'actif' },
  { id: 3, nom: 'Rahmani', prenom: 'Imane', email: 'imane.rahmani@est.ma', role: 'etudiant', statut: 'inactif' },
  { id: 4, nom: 'Admin', prenom: 'EST', email: 'admin@est.ma', role: 'admin', statut: 'actif' },
];

const MOCK_OFFERS = [
  {
    id: 1,
    titre: 'Stage Développement Web',
    entreprise: 'TechMaroc',
    lieu: 'Casablanca',
    dateDepot: '2026-05-10',
    statut: 'en_attente',
    description: 'Développement d\'une application web React/PHP.',
  },
  {
    id: 2,
    titre: 'Stage Réseaux et Sécurité',
    entreprise: 'SecureIT',
    lieu: 'Rabat',
    dateDepot: '2026-05-08',
    statut: 'en_attente',
    description: 'Participation à la supervision et au durcissement réseau.',
  },
  {
    id: 3,
    titre: 'Stage Data Analyst',
    entreprise: 'DataSense',
    lieu: 'Marrakech',
    dateDepot: '2026-05-02',
    statut: 'validee',
    description: 'Analyse de données et création de tableaux de bord.',
  },
];

function delay(value, ms = 350) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

let usersStore = clone(MOCK_USERS);
let offersStore = clone(MOCK_OFFERS);
let usingMockData = false;

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = (payload && (payload.message || payload.error)) || `Erreur API (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

async function withMockFallback(apiCall, mockCall) {
  try {
    const data = await apiCall();
    usingMockData = false;
    return { data, source: 'api' };
  } catch {
    // API absente ou indisponible : repli sur les données fictives locales.
    // À remplacer par les vraies routes backend quand elles seront prêtes.
    usingMockData = true;
    const data = await mockCall();
    return { data, source: 'mock' };
  }
}

export function isUsingMockData() {
  return usingMockData;
}

export async function login(credentials) {
  return withMockFallback(
    () => request('/auth/login.php', { method: 'POST', body: JSON.stringify(credentials) }),
    () => {
      const email = (credentials.email || '').trim().toLowerCase();
      const password = credentials.password || '';
      const user = usersStore.find((u) => u.email.toLowerCase() === email);

      if (!user || !password) {
        throw new Error('Identifiants invalides.');
      }
      if (user.role !== 'admin') {
        throw new Error('Accès réservé aux administrateurs.');
      }
      if (user.statut !== 'actif') {
        throw new Error('Ce compte est désactivé.');
      }

      return delay({
        token: 'mock-token-admin',
        user: { id: user.id, nom: user.nom, prenom: user.prenom, email: user.email, role: user.role },
      });
    },
  );
}

export async function getUsers() {
  return withMockFallback(
    () => request('/admin/users.php', { method: 'GET' }),
    () => delay(clone(usersStore)),
  );
}

export async function updateUserStatus(id, statut) {
  return withMockFallback(
    () => request(`/admin/users.php?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ statut }),
    }),
    () => {
      usersStore = usersStore.map((user) => (user.id === id ? { ...user, statut } : user));
      const updated = usersStore.find((user) => user.id === id);
      return delay(updated);
    },
  );
}

export async function getOffers() {
  return withMockFallback(
    () => request('/admin/offers.php', { method: 'GET' }),
    () => delay(clone(offersStore)),
  );
}

export async function updateOfferStatus(id, statut) {
  return withMockFallback(
    () => request(`/admin/offers.php?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ statut }),
    }),
    () => {
      offersStore = offersStore.map((offer) => (offer.id === id ? { ...offer, statut } : offer));
      const updated = offersStore.find((offer) => offer.id === id);
      return delay(updated);
    },
  );
}
