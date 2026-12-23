-- Données de démonstration EST-Stage
-- Mot de passe pour tous les comptes de démo : Password123!

USE `est_stage`;

SET NAMES utf8mb4;

INSERT INTO `Utilisateur` (`id`, `nom`, `prenom`, `email`, `mot_de_passe`, `role`, `statut`) VALUES
  (1, 'Admin',    'EST',      'admin@est.ma',       '$2y$10$DZrbqkz6yM0Ih.jq3g5mwuV2UqORRJeu9ybgNnQIwx/lBKCqdFU1.', 'admin',      'actif'),
  (2, 'El Amrani','Sara',     'sara@est.ma',        '$2y$10$DZrbqkz6yM0Ih.jq3g5mwuV2UqORRJeu9ybgNnQIwx/lBKCqdFU1.', 'etudiant',   'actif'),
  (3, 'Benali',   'Youssef',  'youssef@est.ma',     '$2y$10$DZrbqkz6yM0Ih.jq3g5mwuV2UqORRJeu9ybgNnQIwx/lBKCqdFU1.', 'etudiant',   'actif'),
  (4, 'RH',       'TechMaroc','contact@techmaroc.ma','$2y$10$DZrbqkz6yM0Ih.jq3g5mwuV2UqORRJeu9ybgNnQIwx/lBKCqdFU1.', 'entreprise', 'actif'),
  (5, 'RH',       'SecureIT', 'contact@secureit.ma','$2y$10$DZrbqkz6yM0Ih.jq3g5mwuV2UqORRJeu9ybgNnQIwx/lBKCqdFU1.', 'entreprise', 'actif');

INSERT INTO `Etudiant` (`id`, `utilisateur_id`, `filiere`, `niveau`) VALUES
  (1, 2, 'Génie Informatique', 'DUT2'),
  (2, 3, 'Génie Informatique', 'Licence Pro');

INSERT INTO `Entreprise` (`id`, `utilisateur_id`, `nom_entreprise`, `adresse`) VALUES
  (1, 4, 'TechMaroc', 'Casablanca'),
  (2, 5, 'SecureIT',  'Rabat');

INSERT INTO `Offre_Stage` (`id`, `titre`, `description`, `lieu`, `date_depot`, `statut`, `entreprise_id`) VALUES
  (1, 'Stage Développement Web', 'Développement d''une application web React/PHP.', 'Casablanca', '2026-05-10', 'validee',    1),
  (2, 'Stage Réseaux et Sécurité', 'Participation à la supervision et au durcissement réseau.', 'Rabat', '2026-05-08', 'en_attente', 2),
  (3, 'Stage Data Analyst', 'Analyse de données et création de tableaux de bord.', 'Marrakech', '2026-05-02', 'validee', 1);

INSERT INTO `Candidature` (`id`, `date_candidature`, `statut`, `etudiant_id`, `offre_id`) VALUES
  (1, '2026-05-11', 'acceptee',   1, 1),
  (2, '2026-05-12', 'en_attente', 2, 1),
  (3, '2026-05-13', 'en_attente', 1, 3);

INSERT INTO `Stage` (`id`, `candidature_id`, `statut`, `date_debut`, `date_fin`) VALUES
  (1, 1, 'en_cours', '2026-06-01', NULL);
