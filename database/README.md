# Base de données EST-Stage (MySQL)

Cette base correspond aux tables utilisées par l'API PHP (`frontend/backend/api`) :
`Utilisateur`, `Etudiant`, `Entreprise`, `Offre_Stage`, `Candidature`, `Stage`.

## Prérequis

- MySQL 8+ (ou MariaDB compatible)
- Un utilisateur MySQL avec les droits de création de base/tables

## 1. Créer le schéma

Depuis la racine du projet :

```bash
mysql -u root -p < database/schema.sql
```

Cela crée la base `est_stage` et les tables.

## 2. (Optionnel) Charger les données de démonstration

```bash
mysql -u root -p < database/seed.sql
```

Comptes de démonstration (mot de passe : `Password123!`) :
- Admin : `admin@est.ma`
- Étudiant : `sara@est.ma`, `youssef@est.ma`
- Entreprise : `contact@techmaroc.ma`, `contact@secureit.ma`

> Les mots de passe sont stockés sous forme de hash (`password_hash` / `password_verify`).
> Pour créer un nouvel utilisateur, générer un hash PHP :
> `php -r "echo password_hash('mon-mot-de-passe', PASSWORD_DEFAULT), PHP_EOL;"`

## 3. Configurer le backend

Copier l'exemple puis renseigner les accès MySQL :

```bash
copy frontend\backend\.env.example frontend\backend\.env
```

Variables utilisées par `frontend/backend/lib/db.php` :

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=est_stage
DB_USER=root
DB_PASS=
DB_CHARSET=utf8mb4
```

## 4. Migrations (bases existantes)

Si la base a été créée avant l'ajout du dépôt de CV (ES-43), appliquer la migration une seule fois :

```bash
mysql -u root -p est_stage < database/migrations/001_es43_add_cv_fichier_to_candidature.sql
```

- Elle ajoute la colonne `Candidature.cv_fichier` (chemin relatif du PDF stocké dans `uploads/cvs/`).
- La contrainte anti-doublon `uniq_candidature (etudiant_id, offre_id)` existe déjà dans le schéma initial.

Les CV sont enregistrés dans `uploads/cvs/` à la racine du projet (hors racine web `backend/`). Ce dossier est créé automatiquement et ignoré par Git (`.gitignore`). La variable d'environnement optionnelle `CV_UPLOAD_DIR` permet de choisir un autre répertoire de stockage.

## Remarques

- `database/schema.sql` réinitialise les tables (DROP/CREATE) : ne pas l'exécuter sur une base contenant des données à conserver.
- Le fichier de référence historique reste aussi disponible dans `frontend/backend/database/schema.sql`.
