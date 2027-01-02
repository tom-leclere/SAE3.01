import { Request, Response } from "express";
import { idDepuis, idConnecte } from "../utils/requete.js";
import { refusLecture } from "../utils/droits.js";
import { rechercherCartes } from "../modele/recherche.modele.js";

function identifiantRecherche(valeur: unknown): number | null {
  const id = idDepuis(valeur);
  return id !== null && Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function dateRechercheValide(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number(date.slice(0, 4)) < 1000) {
    return false;
  }
  const dateConvertie = new Date(date);
  return !isNaN(dateConvertie.getTime()) && dateConvertie.toISOString().slice(0, 10) === date;
}

export async function rechercher(req: Request, res: Response): Promise<void> {
  const idTableau = identifiantRecherche(req.params.id);
  if (idTableau === null) {
    res.status(400).json({ erreur: "Identifiant de tableau invalide." });
    return;
  }
  try {
    const refus = await refusLecture(idTableau, idConnecte(req), "Tableau introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const { mot = "", etiquette = "", membre = "", colonne = "", echeance = "" } = req.query;
    if (typeof mot !== "string" || mot.trim().length > 100 ||
        typeof etiquette !== "string" || typeof membre !== "string" ||
        typeof colonne !== "string" || typeof echeance !== "string") {
      res.status(400).json({ erreur: "Critères de recherche invalides." });
      return;
    }
    const idEtiquette = etiquette === "" ? null : identifiantRecherche(etiquette);
    const idMembre = membre === "aucun" ? "aucun" : membre === "" ? null : identifiantRecherche(membre);
    const idColonne = colonne === "" ? null : identifiantRecherche(colonne);
    if ((etiquette !== "" && idEtiquette === null) ||
        (membre !== "" && idMembre === null) ||
        (colonne !== "" && idColonne === null) ||
        (echeance !== "" && !dateRechercheValide(echeance))) {
      res.status(400).json({ erreur: "Critères de recherche invalides." });
      return;
    }

    res.json(await rechercherCartes(idTableau, {
      mot: mot.trim(), etiquette: idEtiquette, membre: idMembre,
      colonne: idColonne, echeance
    }));
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de rechercher les cartes." });
  }
}
