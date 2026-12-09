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

interface LigneUtilisateur4Admin extends RowDataPacket {
  id_utilisateur: number;
  prenom: string;
  nom: string;
  email: string;
  role: string;
}

interface RoleUtilisateur extends RowDataPacket {
  role: string;
}

export async function trouverParEmail(email: string) {
  const [resultat] = await db.query<LigneUtilisateur[]>("SELECT * FROM `UTILISATEUR` WHERE email = ?", [email]);

  return resultat[0];
}

export async function creerUtilisateur({ email, motDePasseHash, nom, prenom, role }: { email: string; motDePasseHash: string; nom: string; prenom: string; role: string }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `UTILISATEUR` (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)",
    [email, motDePasseHash, nom, prenom, role]
  );

  return resultat.insertId;
}

export async function listerTous(): Promise<LigneUtilisateur4Admin[]> {
  const [resultat] = await db.query<LigneUtilisateur4Admin[]>(
    "SELECT id_utilisateur, prenom, nom, email, role FROM `UTILISATEUR` ORDER BY nom, prenom"
  );

  return resultat;
}


export async function trouverRoleParId(idUtilisateur: number): Promise<string | null> {
  const [resultat] = await db.query<RoleUtilisateur[]>(
    "SELECT role FROM `UTILISATEUR` WHERE id_utilisateur = ?",
    [idUtilisateur]
  );

  return resultat[0]?.role ?? null;
}