# EST_STAGE

Plateforme de gestion des stages pour l'EST.

## Structure du dépôt

- `frontend/` : application React (Vite, JSX).
- `backend/` : API PHP (endpoints auth/offres/candidatures/stages/admin).
- `database/` : scripts MySQL (`schema.sql`, `seed.sql`).
- `tests/backend/` : tests backend PHPUnit (API + contrôle d'accès).
- `scripts/` : scripts de maintenance (sauvegarde MySQL).
- `docs/` : documentation (déploiement).
- `.github/workflows/ci.yml` : CI (lint, tests front, build, syntaxe PHP, tests PHP avec MySQL).

## Authentification (architecture par couches)

`backend/api/auth/*.php` → `src/Controllers` (HTTP, validation, session) → `src/Services` (règles métier) → `src/Repositories` (SQL).

| Méthode | URL | Corps JSON |
|---|---|---|
| POST | `/api/auth/register.php` | `role` (`etudiant` ou `entreprise`), `nom`, `prenom`, `email`, `password` ; étudiant : `filiere`, `niveau` (optionnels) ; entreprise : `nom_entreprise`, `adresse` (optionnelle) |
| POST | `/api/auth/login.php` | `email`, `password` |
| POST | `/api/auth/logout.php` | aucun |

## Configuration

Copier les exemples d'environnement (sans committer les fichiers `.env`) :

```bash
# frontend
copy frontend\.env.example frontend\.env

# backend
copy backend\.env.example backend\.env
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

Voir `database/README.md` pour les détails.

## Démarrage frontend

```bash
cd frontend
npm install
npm run dev
```

## Lancer l'API PHP en local

```bash
php -S 127.0.0.1:8000 -t backend
```

Le proxy Vite (`/api`) cible `http://localhost:8000` par défaut.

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
Get-ChildItem -Path backend -Recurse -Filter *.php | ForEach-Object { php -l $_.FullName }
```

Backend (tests PHPUnit, nécessite MySQL + PHP avec pdo_mysql/curl) :

```powershell
$env:DB_HOST='127.0.0.1'; $env:DB_PORT='3306'; $env:DB_NAME='est_stage_test'; $env:DB_USER='root'; $env:DB_PASS=''; $env:FRONTEND_ORIGIN='http://localhost:5173'
php phpunit.phar --configuration tests/backend/phpunit.xml
```

## Déploiement

Voir `docs/DEPLOIEMENT.md`. Aucun déploiement automatique n'est configuré.
