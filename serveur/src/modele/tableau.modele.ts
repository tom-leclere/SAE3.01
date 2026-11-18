import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneTableauAccessible extends RowDataPacket {
  id_tableau: number;
  nom: string;
  description: string | null;
  date_creation: Date;
  mon_role: string;
}

interface LigneTableau extends RowDataPacket {
  id_tableau: number;
  nom: string;
  description: string | null;
  date_creation: Date;
}

interface LigneRole extends RowDataPacket {
  id_createur: number;
  role_membre: string | null;
}

export async function trouverAccessibles(idUtilisateur: number) {
  const [resultat] = await db.query<LigneTableauAccessible[]>(
    `SELECT t.id_tableau, t.nom, t.description, t.date_creation,
            CASE WHEN t.id_utilisateur = ? THEN 'CREATEUR' ELSE p.role_membre END AS mon_role
     FROM \`TABLEAU\` t
     LEFT JOIN \`PARTICIPER\` p ON p.id_tableau = t.id_tableau AND p.id_utilisateur = ?
     WHERE t.id_utilisateur = ? OR p.id_utilisateur IS NOT NULL
     ORDER BY t.date_creation DESC, t.id_tableau DESC`,
    [idUtilisateur, idUtilisateur, idUtilisateur]
  );

  return resultat;
}

export async function trouverParId(idTableau: number) {
  const [resultat] = await db.query<LigneTableau[]>(
    "SELECT id_tableau, nom, description, date_creation FROM `TABLEAU` WHERE id_tableau = ?",
    [idTableau]
  );

  return resultat[0];
}

export async function roleSur(idTableau: number, idUtilisateur: number) {
  const [resultat] = await db.query<LigneRole[]>(
    "SELECT t.id_utilisateur AS id_createur, p.role_membre FROM `TABLEAU` t LEFT JOIN `PARTICIPER` p ON p.id_tableau = t.id_tableau AND p.id_utilisateur = ? WHERE t.id_tableau = ?",
    [idUtilisateur, idTableau]
  );

  const ligne = resultat[0];
  if (!ligne) {
    return null;
  }
  if (ligne.id_createur === idUtilisateur) {
    return "CREATEUR";
  }

  return ligne.role_membre;
}

export async function creerTableau({ nom, description, idUtilisateur }: { nom: string; description: string | null; idUtilisateur: number }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `TABLEAU` (nom, description, id_utilisateur) VALUES (?, ?, ?)",
    [nom, description, idUtilisateur]
  );

  return resultat.insertId;
}

export async function supprimerTableau({ idTableau, idUtilisateur }: { idTableau: number; idUtilisateur: number }) {
  await db.query(
    "DELETE FROM `TABLEAU` WHERE id_tableau = ? AND id_utilisateur = ?",
    [idTableau, idUtilisateur]
  );
}
