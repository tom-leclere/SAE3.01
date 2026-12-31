import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneUtilisateur extends RowDataPacket {
  id_utilisateur: number;
  email: string;
  mot_de_passe: string;
  nom: string;
  prenom: string;
  role: string;
}

export async function trouverParEmail(email: string) {
  const [resultat] = await db.query<LigneUtilisateur[]>("SELECT * FROM `UTILISATEUR` WHERE email = ?", [email]);

  return resultat[0];
}

interface EtatUtilisateur extends RowDataPacket {
  actif: number;
}

export async function estCompteActif(idUtilisateur: number): Promise<boolean> {
  const [resultat] = await db.query<EtatUtilisateur[]>(
    "SELECT actif FROM `UTILISATEUR` WHERE id_utilisateur = ?",
    [idUtilisateur]
  );

  return resultat[0]?.actif === 1;
}

interface RoleAdministration extends RowDataPacket {
  role: string;
}

export async function estAdministrateur(idUtilisateur: number): Promise<boolean> {
  const [resultat] = await db.query<RoleAdministration[]>(
    "SELECT role FROM `UTILISATEUR` WHERE id_utilisateur = ?",
    [idUtilisateur]
  );
  return resultat[0]?.role === "ADMINISTRATEUR";
}

export async function creerUtilisateur({ email, motDePasseHash, nom, prenom, role }: { email: string; motDePasseHash: string; nom: string; prenom: string; role: string }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `UTILISATEUR` (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)",
    [email, motDePasseHash, nom, prenom, role]
  );

  return resultat.insertId;
}
