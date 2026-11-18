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

export async function creerUtilisateur({ email, motDePasseHash, nom, prenom, role }: { email: string; motDePasseHash: string; nom: string; prenom: string; role: string }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `UTILISATEUR` (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)",
    [email, motDePasseHash, nom, prenom, role]
  );

  return resultat.insertId;
}
