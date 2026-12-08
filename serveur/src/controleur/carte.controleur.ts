import { Request, Response } from "express";
import * as colonneModele from "../modele/colonne.modele.js";
import * as carteModele from "../modele/carte.modele.js";
import { texte, idDepuis, idConnecte } from "../utils/requete.js";
import { refusModification } from "../utils/droits.js";
import * as participationModele from "../modele/participation.modele.js";

const REGEX_DATE = /^\d{4}-\d{2}-\d{2}$/;

function erreurCarte(corps: { titre?: unknown; description?: unknown; echeance?: unknown }): string | null {
  const titre = texte(corps.titre);
  const description = texte(corps.description);
  const echeance = texte(corps.echeance);

  if (!titre || titre.length > 100) {
    return "Le titre de la carte est requis (100 caractères maximum).";
  }
  if (description.length > 100) {
    return "La description ne doit pas dépasser 100 caractères.";
  }
  if (echeance && (!REGEX_DATE.test(echeance) || isNaN(new Date(echeance).getTime()))) {
    return "La date limite est invalide.";
  }

  return null;
}

function donneesCarte(corps: { titre?: unknown; description?: unknown; echeance?: unknown }) {
  return {
    titre: texte(corps.titre),
    description: texte(corps.description) || null,
    echeance: texte(corps.echeance) || null
  };
}

export async function creer(req: Request, res: Response): Promise<void> {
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

    const erreur = erreurCarte(req.body || {});
    if (erreur) {
      res.status(400).json({ erreur });
      return;
    }

    const donnees = donneesCarte(req.body);

    const position = await carteModele.prochainePosition(idColonne);
    const id = await carteModele.creerCarte({ ...donnees, position, idColonne });

    res.status(201).json({
      id_carte: id,
      titre: donnees.titre,
      description: donnees.description,
      echeance: donnees.echeance,
      position_: position,
      id_colonne: idColonne
    });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de créer la carte." });
  }
}


export async function modifier(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  if (idCarte === null) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const refus = await refusModification(carte.id_tableau, idConnecte(req), "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const valeurAssignee: unknown = (req.body || {}).id_utilisateur;
    const idUtilisateur = valeurAssignee === undefined ? carte.id_utilisateur : valeurAssignee;

    if (
      idUtilisateur !== null &&
      (typeof idUtilisateur !== "number" ||
        !Number.isInteger(idUtilisateur) ||
        idUtilisateur <= 0)
    ) {
      res.status(400).json({ erreur: "Identifiant du membre assigné invalide." });
      return;
    }

    if (idUtilisateur !== null) {
      const membre = await participationModele.trouverMembre(carte.id_tableau, idUtilisateur);
      if (!membre) {
        res.status(400).json({ erreur: "Le membre choisi n'appartient pas à ce tableau." });
        return;
      }
    }

    const erreur = erreurCarte(req.body || {});
    if (erreur) {
      res.status(400).json({ erreur });
      return;
    }

    const donnees = donneesCarte(req.body);
    await carteModele.modifierCarte({ idCarte, ...donnees, idUtilisateur });

    res.json({ id_carte: idCarte, ...donnees, id_utilisateur: idUtilisateur });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de modifier la carte." });
  }
}

export async function deplacer(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  const idColonne = Number((req.body || {}).id_colonne);

  if (idCarte === null || !Number.isInteger(idColonne) || idColonne <= 0) {
    res.status(400).json({ erreur: "Identifiant invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const refus = await refusModification(carte.id_tableau, idConnecte(req), "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const colonneCible = await colonneModele.trouverParId(idColonne);
    if (!colonneCible || colonneCible.id_tableau !== carte.id_tableau) {
      res.status(400).json({ erreur: "La colonne cible n'appartient pas à ce tableau." });
      return;
    }

    const position = await carteModele.prochainePosition(idColonne);
    await carteModele.placerCarte({ idCarte, idColonne, position });

    res.json({ id_carte: idCarte, id_colonne: idColonne, position_: position });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de déplacer la carte." });
  }
}

export async function supprimer(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  if (idCarte === null) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const refus = await refusModification(carte.id_tableau, idConnecte(req), "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    await carteModele.supprimerCarte(idCarte);

    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de supprimer la carte." });
  }
}


export async function modifierEtat(req: Request, res: Response): Promise<void> {
  const idCarte = idDepuis(req.params.id);
  const fait = (req.body || {}).fait; 

  if (idCarte === null) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return;
  }

  try {
    const carte = await carteModele.trouverParId(idCarte);
    if (!carte) {
      res.status(404).json({ erreur: "Carte introuvable." });
      return;
    }

    const refus = await refusModification(carte.id_tableau, idConnecte(req), "Carte introuvable.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    await carteModele.modifierStatusCarte(idCarte, fait);
   res.json({ id_carte: idCarte, fait });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de modifier l'état de la carte." });
  }
}