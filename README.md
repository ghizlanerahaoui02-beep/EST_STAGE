# EST_STAGE

Plateforme de gestion des stages pour l'EST.

## Structure du dépôt

- `frontend/` : application React (Vite, JSX).
- `frontend/src/services/` : client API unique (`apiClient.js`) et services métier.
- `frontend/backend/` : API PHP (endpoints auth/offres/candidatures/stages/admin).
- `database/` : scripts MySQL (`schema.sql`, `seed.sql`) pour créer la base du projet.
- `frontend/backend/tests/` : tests backend PHPUnit (API + contrôle d'accès).
- `scripts/` : scripts de maintenance (sauvegarde MySQL).
- `docs/DEPLOIEMENT.md` : guide de déploiement/maintenance.
- `.github/workflows/ci.yml` : CI (lint, tests front, build, syntaxe PHP, tests PHP avec MySQL).

## Configuration

Copier les exemples d'environnement (sans committer les fichiers `.env`) :

```bash
# frontend
copy frontend\.env.example frontend\.env

# backend
copy frontend\backend\.env.example frontend\backend\.env
```

Variables principales :
- `VITE_API_BASE_URL` : URL de base de l'API (ex. `/api` en dev via proxy Vite).
- `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASS` : connexion MySQL.
- `FRONTEND_ORIGIN` : origine frontend autorisée pour CORS (ex. `http://localhost:5173`).

## Base de données

Créer la base et les tables MySQL :

```bash
mysql -u root -p < database/schema.sql
```

Charger les données de démonstration (optionnel) :

```bash
mysql -u root -p < database/seed.sql
```

Voir `database/README.md` pour les détails (comptes de démo, génération de hash mot de passe).

## Démarrage frontend

```bash
cd frontend
npm install
npm run dev
```

## Vérifications locales

Frontend :

```bash
cd frontend
npm run lint
npm test
npm run build
```

Backend (syntaxe PHP) :

```powershell
Get-ChildItem -Path frontend/backend -Recurse -Filter *.php | ForEach-Object { php -l $_.FullName }
```

Backend (tests PHPUnit, nécessite MySQL + PHP avec pdo_mysql/curl) :

```powershell
cd frontend/backend
$env:DB_HOST='127.0.0.1'; $env:DB_PORT='3306'; $env:DB_NAME='est_stage_test'; $env:DB_USER='root'; $env:DB_PASS=''; $env:FRONTEND_ORIGIN='http://localhost:5173'
php phpunit.phar --configuration phpunit.xml
```

## API (intégrée)

- `POST /api/auth/login.php` (connexion), `POST /api/auth/logout.php`, `GET /api/auth/me.php`
- `GET /api/offers/index.php` (recherche/liste), `POST /api/offers/index.php` (publication), `PATCH /api/offers/index.php?id=...` (validation admin)
- `GET/POST/PATCH /api/candidatures/index.php`
- `GET/PATCH /api/stages/index.php`
- `GET/PATCH /api/admin/users.php` (gestion utilisateurs, admin)

Notes : les routes protégées vérifient la session et le rôle côté serveur, les entrées sont validées et les requêtes SQL utilisent des requêtes préparées. Les mots de passe doivent être stockés avec `password_hash` (vérification via `password_verify`).

## Déploiement

Voir `docs/DEPLOIEMENT.md` (installation, build, configuration, sauvegarde MySQL, maintenance). Aucun déploiement automatique n'est configuré.
