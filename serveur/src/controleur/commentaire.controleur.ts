import { Request, Response } from "express";
import * as carteModele from "../modele/carte.modele.js";
import * as commentaireModele from "../modele/commentaire.modele.js";
import { texte, idDepuis, idConnecte } from "../utils/requete.js";
import { refusLecture, refusModification } from "../utils/droits.js";

export async function lister(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  if (idCarte === null || !Number.isSafeInteger(idCarte) || idCarte <= 0) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const refus = await refusLecture(carte.id_tableau, idConnecte(req), "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const commentaires = await commentaireModele.listerParCarte(idCarte);
    res.json(commentaires);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les commentaires." });
  }
}

export async function creer(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  if (idCarte === null || !Number.isSafeInteger(idCarte) || idCarte <= 0) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const idUtilisateur = idConnecte(req);
    const refus = await refusModification(carte.id_tableau, idUtilisateur, "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const contenu = texte((req.body || {}).contenu);
    if (!contenu || contenu.length > 500) {
      res.status(400).json({ erreur: "Le commentaire est requis (500 caractères maximum)." });
      return;
    }

    const id = await commentaireModele.creerCommentaire({ contenu, idCarte, idUtilisateur });
    res.status(201).json({ id_commentaire: id, contenu, id_utilisateur: idUtilisateur, id_carte: idCarte });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible d'ajouter le commentaire." });
  }
}
