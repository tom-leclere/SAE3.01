import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneCarte extends RowDataPacket {
  id_carte: number;
  titre: string;
  description: string | null;
  echeance: string | null;
  position_: number;
  id_colonne: number;
  fait : number; 
  id_utilisateur: number | null;
  assigne_prenom: string | null;
  assigne_nom: string | null;
}

interface LigneCarteComplete extends LigneCarte {
  id_tableau: number;
}

interface LignePosition extends RowDataPacket {
  position: number;
}

export async function listerParTableau(idTableau: number) {
  const [resultat] = await db.query<LigneCarte[]>(
    `SELECT c.id_carte, c.titre, c.description, DATE_FORMAT(c.echeance, '%Y-%m-%d') AS echeance,
            c.position_, c.id_colonne, c.fait, c.id_utilisateur, u.prenom AS assigne_prenom, u.nom AS assigne_nom
     FROM \`CARTE\` c
     JOIN \`COLONNE\` col ON col.id_colonne = c.id_colonne
     LEFT JOIN \`UTILISATEUR\` u ON u.id_utilisateur = c.id_utilisateur
     WHERE col.id_tableau = ?
     ORDER BY c.fait, c.position_, c.id_carte`,
    [idTableau]
  );

return resultat.map((carte : LigneCarte) => ({
  ...carte,
  fait: carte.fait === 1
}));
}

export async function trouverParId(idCarte: number) {
  const [resultat] = await db.query<LigneCarteComplete[]>(
    `SELECT c.id_carte, c.titre, c.description, DATE_FORMAT(c.echeance, '%Y-%m-%d') AS echeance,
            c.position_, c.id_colonne, col.id_tableau, c.id_utilisateur, u.prenom AS assigne_prenom, u.nom AS assigne_nom
     FROM \`CARTE\` c
     JOIN \`COLONNE\` col ON col.id_colonne = c.id_colonne
     LEFT JOIN \`UTILISATEUR\` u ON u.id_utilisateur = c.id_utilisateur
     WHERE c.id_carte = ?`,
    [idCarte]
  );

  return resultat[0];
}

export async function prochainePosition(idColonne: number) {
  const [resultat] = await db.query<LignePosition[]>(
    "SELECT COALESCE(MAX(position_), 0) + 1 AS position FROM `CARTE` WHERE id_colonne = ?",
    [idColonne]
  );

  return resultat[0].position;
}

export async function creerCarte({ titre, description, echeance, position, idColonne }: { titre: string; description: string | null; echeance: string | null; position: number; idColonne: number }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `CARTE` (titre, description, echeance, position_, id_colonne) VALUES (?, ?, ?, ?, ?)",
    [titre, description, echeance, position, idColonne]
  );

  return resultat.insertId;
}

export async function modifierCarte({ idCarte, titre, description, echeance, idUtilisateur}: { idCarte: number; titre: string; description: string | null; echeance: string | null; idUtilisateur: number | null  }) {
  await db.query(
    "UPDATE `CARTE` SET titre = ?, description = ?, echeance = ?, id_utilisateur = ? WHERE id_carte = ?",
    [titre, description, echeance,idUtilisateur, idCarte]
  );
}

export async function placerCarte({ idCarte, idColonne, position }: { idCarte: number; idColonne: number; position: number }) {
  await db.query(
    "UPDATE `CARTE` SET id_colonne = ?, position_ = ? WHERE id_carte = ?",
    [idColonne, position, idCarte]
  );
}

export async function supprimerCarte(idCarte: number) {
  await db.query("DELETE FROM `CARTE` WHERE id_carte = ?", [idCarte]);
}


export async function modifierStatusCarte(idCarte: number, fait: boolean) {
  await db.query("UPDATE `CARTE` SET fait = ? WHERE id_carte = ?", [fait, idCarte]);
  
}

