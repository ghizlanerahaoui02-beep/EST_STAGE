-- Module Entreprise : table de notifications pour informer automatiquement
-- l'étudiant après acceptation ou refus d'une candidature.
-- Migration compatible avec la base existante (ne supprime aucune donnée).

USE `est_stage`;

CREATE TABLE IF NOT EXISTS `Notification` (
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
