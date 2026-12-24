-- Base de données EST-Stage (MySQL)
-- Crée la base et les tables utilisées par le backend (frontend/backend/api).

CREATE DATABASE IF NOT EXISTS `est_stage`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `est_stage`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `Notification`;
DROP TABLE IF EXISTS `Stage`;
DROP TABLE IF EXISTS `Candidature`;
DROP TABLE IF EXISTS `Offre_Stage`;
DROP TABLE IF EXISTS `Entreprise`;
DROP TABLE IF EXISTS `Etudiant`;
DROP TABLE IF EXISTS `Utilisateur`;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `Utilisateur` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nom` VARCHAR(100) NOT NULL,
  `prenom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `role` ENUM('admin','etudiant','entreprise') NOT NULL,
  `statut` ENUM('actif','inactif') NOT NULL DEFAULT 'actif',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_utilisateur_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Etudiant` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilisateur_id` INT UNSIGNED NOT NULL,
  `filiere` VARCHAR(100) DEFAULT NULL,
  `niveau` VARCHAR(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_etudiant_utilisateur` (`utilisateur_id`),
  CONSTRAINT `fk_etudiant_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Entreprise` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilisateur_id` INT UNSIGNED NOT NULL,
  `nom_entreprise` VARCHAR(150) NOT NULL,
  `adresse` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_entreprise_utilisateur` (`utilisateur_id`),
  CONSTRAINT `fk_entreprise_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Offre_Stage` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `titre` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `lieu` VARCHAR(150) NOT NULL,
  `date_depot` DATE NOT NULL,
  `statut` ENUM('en_attente','validee','refusee') NOT NULL DEFAULT 'en_attente',
  `entreprise_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_offre_statut` (`statut`),
  KEY `idx_offre_entreprise` (`entreprise_id`),
  CONSTRAINT `fk_offre_entreprise`
    FOREIGN KEY (`entreprise_id`) REFERENCES `Entreprise` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Candidature` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `date_candidature` DATE NOT NULL,
  `statut` ENUM('en_attente','acceptee','refusee') NOT NULL DEFAULT 'en_attente',
  `etudiant_id` INT UNSIGNED NOT NULL,
  `offre_id` INT UNSIGNED NOT NULL,
  `cv_fichier` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_candidature` (`etudiant_id`, `offre_id`),
  KEY `idx_candidature_offre` (`offre_id`),
  KEY `idx_candidature_etudiant` (`etudiant_id`),
  CONSTRAINT `fk_candidature_etudiant`
    FOREIGN KEY (`etudiant_id`) REFERENCES `Etudiant` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_candidature_offre`
    FOREIGN KEY (`offre_id`) REFERENCES `Offre_Stage` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Stage` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `candidature_id` INT UNSIGNED NOT NULL,
  `statut` ENUM('en_cours','termine','annule') NOT NULL DEFAULT 'en_cours',
  `date_debut` DATE DEFAULT NULL,
  `date_fin` DATE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_stage_candidature` (`candidature_id`),
  CONSTRAINT `fk_stage_candidature`
    FOREIGN KEY (`candidature_id`) REFERENCES `Candidature` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Notification` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilisateur_id` INT UNSIGNED NOT NULL,
  `candidature_id` INT UNSIGNED DEFAULT NULL,
  `titre` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info','succes','refus') NOT NULL DEFAULT 'info',
  `lu` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notification_user_lu` (`utilisateur_id`, `lu`),
  KEY `idx_notification_candidature` (`candidature_id`),
  CONSTRAINT `fk_notification_utilisateur`
    FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notification_candidature`
    FOREIGN KEY (`candidature_id`) REFERENCES `Candidature` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
