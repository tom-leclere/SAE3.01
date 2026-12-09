import { RowDataPacket } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneMembre extends RowDataPacket {
  id_utilisateur: number;
  email: string;
  nom: string;
  prenom: string;
  role_membre: string;
  date_adhesion: Date;
}

interface LigneParticipation extends RowDataPacket {
  id_utilisateur: number;
  id_tableau: number;
  role_membre: string;
  date_adhesion: Date;
}

export async function listerMembres(idTableau: number) {
  const [resultat] = await db.query<LigneMembre[]>(
    `SELECT u.id_utilisateur, u.email, u.nom, u.prenom, p.role_membre, p.date_adhesion
     FROM \`PARTICIPER\` p
     JOIN \`UTILISATEUR\` u ON u.id_utilisateur = p.id_utilisateur
     WHERE p.id_tableau = ?
     UNION ALL
    SELECT u.id_utilisateur, u.email, u.nom, u.prenom,
        'CREATEUR' AS role_membre, t.date_creation AS date_adhesion
        FROM \`TABLEAU\` t
       JOIN \`UTILISATEUR\` u ON u.id_utilisateur = t.id_utilisateur
       WHERE t.id_tableau = ?
       ORDER BY nom, prenom`,
[idTableau, idTableau]
  );

  return resultat;
}

export async function trouverMembre(idTableau: number, idUtilisateur: number) {
  const [resultat] = await db.query<LigneParticipation[]>(
    "SELECT id_utilisateur, id_tableau, role_membre, date_adhesion FROM `PARTICIPER` WHERE id_tableau = ? AND id_utilisateur = ?",
    [idTableau, idUtilisateur]
  );

  return resultat[0];
}

export async function ajouterMembre({ idTableau, idUtilisateur, role }: { idTableau: number; idUtilisateur: number; role: string }) {
  await db.query(
    "INSERT INTO `PARTICIPER` (id_utilisateur, id_tableau, role_membre, date_adhesion) VALUES (?, ?, ?, CURRENT_DATE)",
    [idUtilisateur, idTableau, role]
  );
}

export async function modificationRole({ idTableau, idUtilisateur, role }: { idTableau: number; idUtilisateur: number; role: string }) {
  await db.query(
  "UPDATE `PARTICIPER` SET role_membre = ? WHERE id_tableau = ? AND id_utilisateur = ?",
  [role, idTableau, idUtilisateur]
);
}

export async function retirerMembre({ idTableau, idUtilisateur}: { idTableau: number; idUtilisateur: number }) {
  await db.query(
    "DELETE FROM `PARTICIPER` WHERE id_tableau = ? AND id_utilisateur = ?",
    [idTableau, idUtilisateur]
  );
}