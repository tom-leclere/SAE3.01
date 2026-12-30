import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "../config/connexionDb.js";

interface LigneCommentaire extends RowDataPacket {
  id_commentaire: number;
  contenu: string;
  date_creation: string;
  id_utilisateur: number;
  nom: string;
  prenom: string;
}

export async function listerParCarte(idCarte: number) {
  const [resultat] = await db.query<LigneCommentaire[]>(
    `SELECT c.id_commentaire, c.contenu, DATE_FORMAT(c.date_creation, '%Y-%m-%d') AS date_creation,
            c.id_utilisateur, u.nom, u.prenom
     FROM \`COMMENTAIRE\` c
     JOIN \`UTILISATEUR\` u ON u.id_utilisateur = c.id_utilisateur
     WHERE c.id_carte = ?
     ORDER BY c.id_commentaire`,
    [idCarte]
  );

  return resultat;
}

export async function creerCommentaire({ contenu, idCarte, idUtilisateur }: { contenu: string; idCarte: number; idUtilisateur: number }) {
  const [resultat] = await db.query<ResultSetHeader>(
    "INSERT INTO `COMMENTAIRE` (contenu, id_carte, id_utilisateur) VALUES (?, ?, ?)",
    [contenu, idCarte, idUtilisateur]
  );

  return resultat.insertId;
}
