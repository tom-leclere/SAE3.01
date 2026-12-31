import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneEtiquette extends RowDataPacket {
  id_etiquette: number;
  nom: string;
  couleur: string | null;
}

export async function listerToutes() {
  const [resultat] = await db.query<LigneEtiquette[]>(
    "SELECT id_etiquette, nom, couleur FROM `ETIQUETTE` ORDER BY nom, id_etiquette"
  );
  return resultat;
}

export async function trouverParId(idEtiquette: number) {
  const [resultat] = await db.query<LigneEtiquette[]>(
    "SELECT id_etiquette, nom, couleur FROM `ETIQUETTE` WHERE id_etiquette = ?",
    [idEtiquette]
  );
  return resultat[0];
}

export async function creerEtiquette(nom: string, couleur: string | null) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `ETIQUETTE` (nom, couleur) VALUES (?, ?)",
    [nom, couleur]
  );
  return resultat.insertId;
}

export async function modifierEtiquette(idEtiquette: number, nom: string, couleur: string | null) {
  await db.query(
    "UPDATE `ETIQUETTE` SET nom = ?, couleur = ? WHERE id_etiquette = ?",
    [nom, couleur, idEtiquette]
  );
}

export async function supprimerEtiquette(idEtiquette: number): Promise<boolean> {
  const [resultat] = await db.query<ResultSetHeader>(
    "DELETE FROM `ETIQUETTE` WHERE id_etiquette = ?",
    [idEtiquette]
  );
  return resultat.affectedRows > 0;
}

export async function listerParCarte(idCarte: number) {
  const [resultat] = await db.query<LigneEtiquette[]>(
    `SELECT e.id_etiquette, e.nom, e.couleur
     FROM \`ETIQUETTE\` e
     JOIN \`CARTE_ETIQUETTE\` ce ON ce.id_etiquette = e.id_etiquette
     WHERE ce.id_carte = ?
     ORDER BY e.nom, e.id_etiquette`,
    [idCarte]
  );
  return resultat;
}

export async function associerEtiquette(idCarte: number, idEtiquette: number): Promise<void> {
  await db.query(
    "INSERT INTO `CARTE_ETIQUETTE` (id_carte, id_etiquette) VALUES (?, ?)",
    [idCarte, idEtiquette]
  );
}

export async function retirerEtiquette(idCarte: number, idEtiquette: number): Promise<boolean> {
  const [resultat] = await db.query<ResultSetHeader>(
    "DELETE FROM `CARTE_ETIQUETTE` WHERE id_carte = ? AND id_etiquette = ?",
    [idCarte, idEtiquette]
  );
  return resultat.affectedRows > 0;
}
