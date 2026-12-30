import { Request, Response } from "express";
import * as colonneModele from "../modele/colonne.modele.js";
import * as carteModele from "../modele/carte.modele.js";
import { texte, idDepuis, idConnecte } from "../utils/requete.js";
import { refusLecture, refusModification } from "../utils/droits.js";

const MESSAGE_NOM_INVALIDE = "Le nom de la colonne est requis (50 caractères maximum).";

function nomValide(corps: { nom?: unknown }): string | null {
  const nom = texte(corps.nom);

  if (!nom || nom.length > 50) {
    return null;
  }

  return nom;
}

export async function lister(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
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

    const colonnes = await colonneModele.listerParTableau(idTableau);
    const cartes = await carteModele.listerParTableau(idTableau);

    const resultat = colonnes.map((colonne) => {
      const cartesDeLaColonne = cartes.filter((carte) => carte.id_colonne === colonne.id_colonne);
      return { ...colonne, cartes: cartesDeLaColonne };
    });

    res.json(resultat);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les colonnes." });
  }
}

export async function creer(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  if (idTableau === null) {
    res.status(400).json({ erreur: "Identifiant de tableau invalide." });
    return;
  }

  try {
    const refus = await refusModification(idTableau, idConnecte(req), "Tableau introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const nom = nomValide(req.body || {});
    if (!nom) {
      res.status(400).json({ erreur: MESSAGE_NOM_INVALIDE });
      return;
    }

    const position = await colonneModele.prochainePosition(idTableau);
    const id = await colonneModele.creerColonne({ nom, position, idTableau });

    res.status(201).json({ id_colonne: id, nom, position_: position, id_tableau: idTableau, cartes: [] });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de créer la colonne." });
  }
}

export async function renommer(req: Request, res: Response): Promise<void> {
  const idColonne = idDepuis(req.params.id);
  if (idColonne === null || !Number.isSafeInteger(idColonne) || idColonne <= 0) {
    res.status(400).json({ erreur: "Identifiant de colonne invalide." });
    return;
  }

  try {
    const colonne = await colonneModele.trouverParId(idColonne);
    if (!colonne) {
      res.status(404).json({ erreur: "Colonne introuvable." });
      return;
    }

    const refus = await refusModification(colonne.id_tableau, idConnecte(req), "Colonne introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const nom = nomValide(req.body || {});
    if (!nom) {
      res.status(400).json({ erreur: MESSAGE_NOM_INVALIDE });
      return;
    }

    await colonneModele.renommerColonne(idColonne, nom);
    res.json({ id_colonne: idColonne, nom });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de renommer la colonne." });
  }
}

export async function supprimer(req: Request, res: Response): Promise<void> {
  const idColonne = idDepuis(req.params.id);
  if (idColonne === null) {
    res.status(400).json({ erreur: "Identifiant de colonne invalide." });
    return;
  }

  try {
    const colonne = await colonneModele.trouverParId(idColonne);
    if (!colonne) {
      res.status(404).json({ erreur: "Colonne introuvable." });
      return;
    }

    const refus = await refusModification(colonne.id_tableau, idConnecte(req), "Colonne introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    await colonneModele.supprimerColonne(idColonne);

    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de supprimer la colonne." });
  }
}
