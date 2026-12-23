-- Schéma minimal EST-Stage (référence pour l'intégration ES-17)
-- À adapter au schéma réel si celui-ci existe déjà.

CREATE TABLE IF NOT EXISTS Utilisateur (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  role ENUM('admin','etudiant','entreprise') NOT NULL,
  statut ENUM('actif','inactif') NOT NULL DEFAULT 'actif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Etudiant (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL UNIQUE,
  filiere VARCHAR(100) NULL,
  niveau VARCHAR(100) NULL,
  CONSTRAINT fk_etudiant_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Entreprise (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL UNIQUE,
  nom_entreprise VARCHAR(150) NOT NULL,
  adresse VARCHAR(255) NULL,
  CONSTRAINT fk_entreprise_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES Utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Offre_Stage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titre VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  lieu VARCHAR(150) NOT NULL,
  date_depot DATE NOT NULL,
  statut ENUM('en_attente','validee','refusee') NOT NULL DEFAULT 'en_attente',
  entreprise_id INT NOT NULL,
  CONSTRAINT fk_offre_entreprise FOREIGN KEY (entreprise_id) REFERENCES Entreprise(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Candidature (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date_candidature DATE NOT NULL,
  statut ENUM('en_attente','acceptee','refusee') NOT NULL DEFAULT 'en_attente',
  etudiant_id INT NOT NULL,
  offre_id INT NOT NULL,
  CONSTRAINT fk_candidature_etudiant FOREIGN KEY (etudiant_id) REFERENCES Etudiant(id) ON DELETE CASCADE,
  CONSTRAINT fk_candidature_offre FOREIGN KEY (offre_id) REFERENCES Offre_Stage(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_candidature (etudiant_id, offre_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Stage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  candidature_id INT NOT NULL UNIQUE,
  statut ENUM('en_cours','termine','annule') NOT NULL DEFAULT 'en_cours',
  date_debut DATE NULL,
  date_fin DATE NULL,
  CONSTRAINT fk_stage_candidature FOREIGN KEY (candidature_id) REFERENCES Candidature(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Compte admin initial (remplacer le hash par un hash généré avec password_hash en PHP).
-- INSERT INTO Utilisateur (nom, prenom, email, mot_de_passe, role, statut)
-- VALUES ('Admin', 'EST', 'admin@est.ma', '$2y$10$REMPLACER_PAR_HASH_GENERE', 'admin', 'actif');
