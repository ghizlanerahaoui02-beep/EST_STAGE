-- ES-43 : stockage du CV déposé avec une candidature.
-- À exécuter une seule fois sur une base existante créée avant l'ajout de la colonne.
-- La contrainte anti-doublon `uniq_candidature` (etudiant_id, offre_id) existe déjà
-- dans database/schema.sql ; aucune modification n'est nécessaire pour celle-ci.

USE `est_stage`;

ALTER TABLE `Candidature`
  ADD COLUMN `cv_fichier` VARCHAR(255) DEFAULT NULL AFTER `offre_id`;
