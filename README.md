# EST_STAGE

Plateforme de gestion des stages pour l'EST.

## Structure du dépôt

- `frontend/` : application React (Vite, JSX) + dossier `backend/` pour l'API PHP.
- `frontend/src/` : interface utilisateur (pages admin, composants, services).
- `frontend/backend/` : endpoints PHP prévus et configuration base de données.
- `.github/workflows/ci.yml` : CI (lint/build frontend, vérification syntaxe PHP).

## Démarrage frontend

```bash
cd frontend
npm install
npm run dev
```

## Vérifications locales

```bash
cd frontend
npm run lint
npm run build
```

## Backend PHP

Les routes API admin ne sont pas encore implémentées dans ce dépôt. Le frontend utilise un
repli de données fictives isolé dans `frontend/src/services/adminService.js` tant que les
endpoints suivants ne sont pas disponibles :

- `POST /api/auth/login.php`
- `GET /api/admin/users.php`
- `PATCH /api/admin/users.php?id=...`
- `GET /api/admin/offers.php`
- `PATCH /api/admin/offers.php?id=...`
