CREATE TABLE IF NOT EXISTS UTILISATEUR (
  id_utilisateur INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL,
  prenom VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  role VARCHAR(20) NOT NULL,
  mot_de_passe VARCHAR(100) NOT NULL, 
  actif INT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS TABLEAU (
  id_tableau INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL,
  description VARCHAR(300),
  date_creation DATE NOT NULL DEFAULT (CURRENT_DATE),
  id_utilisateur INT NOT NULL,
  CONSTRAINT fk_tableau_createur
    FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur)
);

CREATE TABLE IF NOT EXISTS PARTICIPER (
  id_utilisateur INT NOT NULL,
  id_tableau INT NOT NULL,
  date_adhesion DATE NOT NULL DEFAULT (CURRENT_DATE),
  role_membre VARCHAR(20) NOT NULL DEFAULT 'LECTEUR',
  PRIMARY KEY (id_utilisateur, id_tableau),
  CONSTRAINT fk_participer_utilisateur
    FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur),
  CONSTRAINT fk_participer_tableau
    FOREIGN KEY (id_tableau) REFERENCES TABLEAU (id_tableau) ON DELETE CASCADE,
  CONSTRAINT ck_role_membre CHECK (role_membre IN ('LECTEUR', 'EDITEUR'))
);

CREATE TABLE IF NOT EXISTS COLONNE (
  id_colonne INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL,
  position_ INT NOT NULL,
  id_tableau INT NOT NULL,
  CONSTRAINT fk_colonne_tableau
    FOREIGN KEY (id_tableau) REFERENCES TABLEAU (id_tableau) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS CARTE (
  id_carte INT AUTO_INCREMENT PRIMARY KEY,
  titre VARCHAR(100) NOT NULL,
  description VARCHAR(100),
  date_creation DATE NOT NULL DEFAULT (CURRENT_DATE),
  echeance DATE,
  position_ INT NOT NULL,
  id_utilisateur INT,
  id_colonne INT NOT NULL,
  fait INT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_carte_utilisateur
    FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur),
  CONSTRAINT fk_carte_colonne
    FOREIGN KEY (id_colonne) REFERENCES COLONNE (id_colonne) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS COMMENTAIRE (
  id_commentaire INT AUTO_INCREMENT PRIMARY KEY,
  contenu VARCHAR(500) NOT NULL,
  date_creation DATE NOT NULL DEFAULT (CURRENT_DATE),
  id_carte INT NOT NULL,
  id_utilisateur INT NOT NULL,
  CONSTRAINT fk_commentaire_carte
    FOREIGN KEY (id_carte) REFERENCES CARTE (id_carte) ON DELETE CASCADE,
  CONSTRAINT fk_commentaire_utilisateur
    FOREIGN KEY (id_utilisateur) REFERENCES UTILISATEUR (id_utilisateur)
);

CREATE TABLE IF NOT EXISTS ETIQUETTE (
  id_etiquette INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL,
  couleur VARCHAR(10)
);

CREATE TABLE IF NOT EXISTS CARTE_ETIQUETTE (
  id_carte INT NOT NULL,
  id_etiquette INT NOT NULL,
  PRIMARY KEY (id_carte, id_etiquette),
  CONSTRAINT fk_carte_etiquette_carte
    FOREIGN KEY (id_carte) REFERENCES CARTE (id_carte) ON DELETE CASCADE,
  CONSTRAINT fk_carte_etiquette_etiquette
    FOREIGN KEY (id_etiquette) REFERENCES ETIQUETTE (id_etiquette) ON DELETE CASCADE
);
