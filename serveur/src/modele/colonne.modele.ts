import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneColonne extends RowDataPacket {
  id_colonne: number;
  nom: string;
  position_: number;
}

interface LigneColonneComplete extends LigneColonne {
  id_tableau: number;
}

interface LignePosition extends RowDataPacket {
  position: number;
}

export async function listerParTableau(idTableau: number) {
  const [resultat] = await db.query<LigneColonne[]>(
    "SELECT id_colonne, nom, position_ FROM `COLONNE` WHERE id_tableau = ? ORDER BY position_, id_colonne",
    [idTableau]
  );

  return resultat;
}

export async function trouverParId(idColonne: number) {
  const [resultat] = await db.query<LigneColonneComplete[]>(
    "SELECT id_colonne, nom, position_, id_tableau FROM `COLONNE` WHERE id_colonne = ?",
    [idColonne]
  );

  return resultat[0];
}

export async function prochainePosition(idTableau: number) {
  const [resultat] = await db.query<LignePosition[]>(
    "SELECT COALESCE(MAX(position_), 0) + 1 AS position FROM `COLONNE` WHERE id_tableau = ?",
    [idTableau]
  );

  return resultat[0].position;
}

export async function creerColonne({ nom, position, idTableau }: { nom: string; position: number; idTableau: number }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `COLONNE` (nom, position_, id_tableau) VALUES (?, ?, ?)",
    [nom, position, idTableau]
  );

  return resultat.insertId;
}

export async function renommerColonne(idColonne: number, nom: string) {
  await db.query("UPDATE `COLONNE` SET nom = ? WHERE id_colonne = ?", [nom, idColonne]);
}

export async function supprimerColonne(idColonne: number) {
  await db.query("DELETE FROM `COLONNE` WHERE id_colonne = ?", [idColonne]);
}
