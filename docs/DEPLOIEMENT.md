# Déploiement EST-Stage

Ce document décrit une mise en production type (frontend React + API PHP + MySQL).
Aucun déploiement automatique n'est effectué par le dépôt.

## Prérequis

- Serveur Linux (ou Windows Server) avec accès SSH
- PHP 8.2+ avec extensions : `pdo_mysql`, `mbstring`, `curl`
- MySQL 8+ (ou MariaDB compatible)
- Node.js 20+ (pour builder le frontend)
- Serveur web (Nginx/Apache) capable de servir les fichiers statiques et PHP

## 1. Récupération du code

```bash
git clone https://github.com/ghizlanerahaoui02-beep/EST_STAGE.git
cd EST_STAGE
```

## 2. Base de données

Créer la base et les tables :

```bash
mysql -u <user> -p < database/schema.sql
```

(Optionnel) charger les données de démonstration :

```bash
mysql -u <user> -p < database/seed.sql
```

> `database/schema.sql` recrée les tables (DROP/CREATE). Ne pas l'exécuter sur une base contenant des données à conserver.

## 3. Configuration backend (sans secrets dans git)

Copier l'exemple et renseigner les valeurs réelles sur le serveur :

```bash
cp frontend/backend/.env.example frontend/backend/.env
```

Variables à définir (`frontend/backend/.env`) :

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` : accès MySQL
- `FRONTEND_ORIGIN` : origine exacte du frontend autorisée par CORS (ex. `https://stage.example.com`)

Bonnes pratiques :
- ne jamais committer `.env` ;
- utiliser un compte MySQL dédié avec droits minimaux (pas `root` en production) ;
- créer les comptes applicatifs avec des mots de passe hashés (`password_hash`).

## 4. Build du frontend

Copier l'exemple et définir l'URL de l'API :

```bash
cp frontend/.env.example frontend/.env
```

`frontend/.env` :

- `VITE_API_BASE_URL` : URL publique de l'API (ex. `https://api.example.com/api` ou `/api` si même domaine)

Build :

```bash
cd frontend
npm ci
npm run build
```

Le build statique est généré dans `frontend/dist/`.

## 5. Configuration serveur web

### Option A (recommandée) : même domaine

- Servir `frontend/dist/` comme racine web.
- Exposer le backend PHP sous `/api` pointant vers `frontend/backend/api/`.
- Exemple Nginx (à adapter) :

```nginx
server {
    listen 80;
    server_name stage.example.com;
    root /var/www/EST_STAGE/frontend/dist;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        alias /var/www/EST_STAGE/frontend/backend/api/;
        index index.php;
        try_files $uri $uri/ /index.php?$query_string;
        location ~ \.php$ {
            include fastcgi_params;
            fastcgi_param SCRIPT_FILENAME $request_filename;
            fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        }
    }
}
```

Dans ce cas : `VITE_API_BASE_URL=/api` et `FRONTEND_ORIGIN=https://stage.example.com`.

### Option B : frontend et API sur domaines séparés

- Servir `frontend/dist/` sur le domaine frontend.
- Servir `frontend/backend/api/` sur le domaine API.
- Mettre `VITE_API_BASE_URL=https://api.example.com` et `FRONTEND_ORIGIN=https://front.example.com`.
- Activer HTTPS sur les deux domaines (cookies de session avec `Secure`).

## 6. Vérifications après déploiement

- `GET /api/index.php` retourne le JSON de statut.
- Connexion avec un compte valide (`/api/auth/login.php`).
- Vérifier les rôles : un étudiant ne peut pas accéder à `/api/admin/users.php`.
- Vérifier CORS : seul `FRONTEND_ORIGIN` est autorisé.

## 7. Sauvegarde MySQL

Un script de sauvegarde est fourni :

- Linux/macOS : `scripts/backup-mysql.sh`
- Windows (PowerShell) : `scripts/backup-mysql.ps1`

Exemples :

```bash
ENV_FILE=frontend/backend/.env BACKUP_DIR=/var/backups/est-stage ./scripts/backup-mysql.sh
```

```powershell
./scripts/backup-mysql.ps1 -EnvFile frontend/backend/.env
```

Recommandation : planifier une exécution quotidienne (cron / Planificateur de tâches) et tester la restauration régulièrement.

## 8. Maintenance

- Mises à jour : `git pull`, puis `npm ci && npm run build` dans `frontend/`.
- Avant mise à jour de la base : effectuer une sauvegarde.
- Ne pas relancer `database/schema.sql` en production (destructif). Pour les évolutions de schéma, utiliser des migrations versionnées.
- Logs : consulter les logs du serveur web/PHP et MySQL.
- Sécurité : HTTPS obligatoire en production, mots de passe forts, rotation des accès DB, sauvegardes hors serveur.
