import { Request, Response } from "express";
import * as etiquetteModele from "../modele/etiquette.modele.js";
import * as carteModele from "../modele/carte.modele.js";
import { texte, idDepuis, idConnecte, estDoublon } from "../utils/requete.js";
import { refusLecture, refusModification } from "../utils/droits.js";

function identifiantValide(id: number | null): id is number {
  return id !== null && Number.isSafeInteger(id) && id > 0;
}

function donneesEtiquette(corps: { nom?: unknown; couleur?: unknown }) {
  const nom = texte(corps.nom);
  const couleur = corps.couleur;
  if (!nom || nom.length > 50) {
    return null;
  }
  if (couleur !== undefined && couleur !== null &&
      (typeof couleur !== "string" || (couleur !== "" && !/^#[0-9a-fA-F]{6}$/.test(couleur)))) {
    return null;
  }
  return { nom, couleur: typeof couleur === "string" && couleur ? couleur : null };
}

export async function lister(req: Request, res: Response): Promise<void> {
  try {
    res.json(await etiquetteModele.listerToutes());
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les étiquettes." });
  }
}

export async function creer(req: Request, res: Response): Promise<void> {
  const donnees = donneesEtiquette(req.body || {});
  if (!donnees) {
    res.status(400).json({ erreur: "Le nom est requis (50 caractères maximum) et la couleur doit être au format #RRGGBB." });
    return;
  }
  try {
    const id = await etiquetteModele.creerEtiquette(donnees.nom, donnees.couleur);
    res.status(201).json({ id_etiquette: id, ...donnees });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de créer l'étiquette." });
  }
}

export async function modifier(req: Request, res: Response): Promise<void> {
  const id = idDepuis(req.params.id);
  if (!identifiantValide(id)) {
    res.status(400).json({ erreur: "Identifiant d'étiquette invalide." });
    return;
  }
  const donnees = donneesEtiquette(req.body || {});
  if (!donnees) {
    res.status(400).json({ erreur: "Le nom est requis (50 caractères maximum) et la couleur doit être au format #RRGGBB." });
    return;
  }
  try {
    if (!(await etiquetteModele.trouverParId(id))) {
      res.status(404).json({ erreur: "Étiquette introuvable." });
      return;
    }
    await etiquetteModele.modifierEtiquette(id, donnees.nom, donnees.couleur);
    res.json({ id_etiquette: id, ...donnees });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de modifier l'étiquette." });
  }
}

export async function supprimer(req: Request, res: Response): Promise<void> {
  const id = idDepuis(req.params.id);
  if (!identifiantValide(id)) {
    res.status(400).json({ erreur: "Identifiant d'étiquette invalide." });
    return;
  }
  try {
    if (!(await etiquetteModele.supprimerEtiquette(id))) {
      res.status(404).json({ erreur: "Étiquette introuvable." });
      return;
    }
    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de supprimer l'étiquette." });
  }
}

async function verifierCarte(req: Request, res: Response, modification: boolean): Promise<number | null> {
  const idCarte = idDepuis(req.params.id);
  if (!identifiantValide(idCarte)) {
    res.status(400).json({ erreur: "Identifiant de carte invalide." });
    return null;
  }
  const carte = await carteModele.trouverParId(idCarte);
  if (!carte) {
    res.status(404).json({ erreur: "Carte introuvable." });
    return null;
  }
  const refus = modification
    ? await refusModification(carte.id_tableau, idConnecte(req), "Carte introuvable.")
    : await refusLecture(carte.id_tableau, idConnecte(req), "Carte introuvable.");
  if (refus) {
    res.status(refus.status).json({ erreur: refus.erreur });
    return null;
  }
  return idCarte;
}

export async function listerCarte(req: Request, res: Response): Promise<void> {
  try {
    const idCarte = await verifierCarte(req, res, false);
    if (idCarte === null) {
      return;
    }
    res.json(await etiquetteModele.listerParCarte(idCarte));
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les étiquettes de la carte." });
  }
}

export async function associer(req: Request, res: Response): Promise<void> {
  try {
    const idCarte = await verifierCarte(req, res, true);
    if (idCarte === null) {
      return;
    }
    const idEtiquette = (req.body || {}).id_etiquette;
    if (typeof idEtiquette !== "number" || !identifiantValide(idEtiquette)) {
      res.status(400).json({ erreur: "Identifiant d'étiquette invalide." });
      return;
    }
    const etiquette = await etiquetteModele.trouverParId(idEtiquette);
    if (!etiquette) {
      res.status(404).json({ erreur: "Étiquette introuvable." });
      return;
    }
    await etiquetteModele.associerEtiquette(idCarte, idEtiquette);
    res.status(201).json(etiquette);
  } catch (erreur) {
    if (estDoublon(erreur)) {
      res.status(409).json({ erreur: "Cette étiquette est déjà associée à la carte." });
      return;
    }
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible d'associer l'étiquette." });
  }
}

export async function retirer(req: Request, res: Response): Promise<void> {
  try {
    const idCarte = await verifierCarte(req, res, true);
    if (idCarte === null) {
      return;
    }
    const idEtiquette = idDepuis(req.params.idEtiquette);
    if (!identifiantValide(idEtiquette)) {
      res.status(400).json({ erreur: "Identifiant d'étiquette invalide." });
      return;
    }
    if (!(await etiquetteModele.retirerEtiquette(idCarte, idEtiquette))) {
      res.status(404).json({ erreur: "Étiquette non associée à cette carte." });
      return;
    }
    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de retirer l'étiquette." });
  }
}
