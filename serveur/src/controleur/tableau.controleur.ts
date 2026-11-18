import { Request, Response } from "express";
import * as tableauModele from "../modele/tableau.modele.js";
import { texte, idDepuis, idConnecte } from "../utils/requete.js";
import { refusCreateur } from "../utils/droits.js";

function erreurTableau(corps: { nom?: unknown; description?: unknown }): string | null {
  const nom = texte(corps.nom);
  const description = texte(corps.description);

  if (!nom || nom.length > 50) {
    return "Le nom du tableau est requis (50 caractères maximum).";
  }
  if (description.length > 300) {
    return "La description ne doit pas dépasser 300 caractères.";
  }

  return null;
}

export async function lister(req: Request, res: Response): Promise<void> {
  try {
    const tableaux = await tableauModele.trouverAccessibles(idConnecte(req));

    res.json(tableaux);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les tableaux." });
  }
}

export async function lire(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  if (idTableau === null) {
    res.status(400).json({ erreur: "Identifiant de tableau invalide." });
    return;
  }

  try {
    const role = await tableauModele.roleSur(idTableau, idConnecte(req));
    if (!role) {
      res.status(404).json({ erreur: "Tableau introuvable." });
      return;
    }

    const tableau = await tableauModele.trouverParId(idTableau);

    res.json({ ...tableau, mon_role: role });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire le tableau." });
  }
}

export async function creer(req: Request, res: Response): Promise<void> {
  const erreur = erreurTableau(req.body || {});
  if (erreur) {
    res.status(400).json({ erreur });
    return;
  }

  const nom = texte(req.body.nom);
  const description = texte(req.body.description) || null;

  try {
    const id = await tableauModele.creerTableau({
      nom,
      description,
      idUtilisateur: idConnecte(req)
    });

    res.status(201).json({ id_tableau: id, nom, description });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de créer le tableau." });
  }
}

export async function supprimer(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  if (idTableau === null) {
    res.status(400).json({ erreur: "Identifiant de tableau invalide." });
    return;
  }

  try {
    const idUtilisateur = idConnecte(req);
    const refus = await refusCreateur(idTableau, idUtilisateur, "Seul le créateur peut supprimer le tableau.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    await tableauModele.supprimerTableau({ idTableau, idUtilisateur });

    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de supprimer le tableau." });
  }
}
