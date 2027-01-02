import { RowDataPacket } from "mysql2";
import db from "../config/connexionDb.js";

interface CritereRecherche {
  mot: string;
  etiquette: number | null;
  membre: number | "aucun" | null;
  colonne: number | null;
  echeance: string;
}

interface LigneResultat extends RowDataPacket {
  id_carte: number;
}

export async function rechercherCartes(idTableau: number, criteres: CritereRecherche): Promise<number[]> {
  const conditions = ["col.id_tableau = ?"];
  const valeurs: (string | number)[] = [idTableau];

  if (criteres.mot) {
    const motif = "%" + criteres.mot.replace(/[!%_]/g, caractere => "!" + caractere) + "%";
    conditions.push(`(CONVERT(c.titre USING utf8mb4) COLLATE utf8mb4_general_ci LIKE ? ESCAPE '!'
      OR CONVERT(COALESCE(c.description, '') USING utf8mb4) COLLATE utf8mb4_general_ci LIKE ? ESCAPE '!')`);
    valeurs.push(motif, motif);
  }
  if (criteres.etiquette !== null) {
    conditions.push("EXISTS (SELECT 1 FROM `CARTE_ETIQUETTE` ce WHERE ce.id_carte = c.id_carte AND ce.id_etiquette = ?)");
    valeurs.push(criteres.etiquette);
  }
  if (criteres.membre === "aucun") {
    conditions.push("c.id_utilisateur IS NULL");
  } else if (criteres.membre !== null) {
    conditions.push("c.id_utilisateur = ?");
    valeurs.push(criteres.membre);
  }
  if (criteres.colonne !== null) {
    conditions.push("c.id_colonne = ?");
    valeurs.push(criteres.colonne);
  }
  if (criteres.echeance) {
    conditions.push("c.echeance = ?");
    valeurs.push(criteres.echeance);
  }

  const [resultat] = await db.query<LigneResultat[]>(
    `SELECT c.id_carte
     FROM \`CARTE\` c
     JOIN \`COLONNE\` col ON col.id_colonne = c.id_colonne
     WHERE ${conditions.join(" AND ")}
     ORDER BY col.position_, c.position_, c.id_carte`,
    valeurs
  );
  return resultat.map(carte => carte.id_carte);
}
