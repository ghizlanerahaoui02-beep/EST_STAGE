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

## Remarques

- `database/schema.sql` réinitialise les tables (DROP/CREATE) : ne pas l'exécuter sur une base contenant des données à conserver.
- Le fichier de référence historique reste aussi disponible dans `frontend/backend/database/schema.sql`.
