import { Request, Response } from "express";
import * as utilisateurModele from "../modele/utilisateur.modele.js";
import * as participationModele from "../modele/participation.modele.js";
import { REGEX_EMAIL, texte, idDepuis, idConnecte, estDoublon } from "../utils/requete.js";
import { refusLecture, refusCreateur } from "../utils/droits.js";

const ROLES_MEMBRE = ["LECTEUR", "EDITEUR"];

function erreurInvitation(corps: { email?: unknown; role?: unknown }): string | null {
  const email = texte(corps.email);
  const role = texte(corps.role).toUpperCase();

  if (!email || email.length > 100 || !REGEX_EMAIL.test(email)) {
    return "Adresse e-mail invalide.";
  }
  if (!ROLES_MEMBRE.includes(role)) {
    return "Le rôle doit être LECTEUR ou EDITEUR.";
  }

  return null;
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

    const membres = await participationModele.listerMembres(idTableau);

    res.json(membres);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les membres." });
  }
}

export async function inviter(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  if (idTableau === null) {
    res.status(400).json({ erreur: "Identifiant de tableau invalide." });
    return;
  }

  const erreur = erreurInvitation(req.body || {});
  if (erreur) {
    res.status(400).json({ erreur });
    return;
  }

  const email = texte(req.body.email);
  const role = texte(req.body.role).toUpperCase();

  try {
    const idUtilisateur = idConnecte(req);
    const refus = await refusCreateur(idTableau, idUtilisateur, "Seul le créateur du tableau peut inviter des membres.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const cible = await utilisateurModele.trouverParEmail(email);
    if (!cible) {
      res.status(404).json({ erreur: "Utilisateur introuvable." });
      return;
    }
    if (cible.id_utilisateur === idUtilisateur) {
      res.status(400).json({ erreur: "Vous êtes déjà le créateur de ce tableau." });
      return;
    }
    if (await participationModele.trouverMembre(idTableau, cible.id_utilisateur)) {
      res.status(409).json({ erreur: "Cet utilisateur est déjà membre du tableau." });
      return;
    }

    await participationModele.ajouterMembre({ idTableau, idUtilisateur: cible.id_utilisateur, role });

    res.status(201).json({
      id_utilisateur: cible.id_utilisateur,
      email: cible.email,
      nom: cible.nom,
      prenom: cible.prenom,
      role_membre: role
    });
  } catch (erreur) {
    if (estDoublon(erreur)) {
      res.status(409).json({ erreur: "Cet utilisateur est déjà membre du tableau." });
      return;
    }

    console.error(erreur);
    res.status(500).json({ erreur: "Impossible d'inviter ce membre." });
  }
}

export async function modifierRole(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  const idUtilisateur = idDepuis(req.params.idUtilisateur);
  const role = texte((req.body || {}).role).toUpperCase();

  if (idTableau === null || idUtilisateur === null) {
    res.status(400).json({ erreur: "Identifiant invalide." });
    return;
  }
  if (!ROLES_MEMBRE.includes(role)) {
    res.status(400).json({ erreur: "Le rôle doit être LECTEUR ou EDITEUR." });
    return;
  }

  try {
    const refus = await refusCreateur(idTableau, idConnecte(req), "Seul le créateur peut modifier les membres.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const membre = await participationModele.trouverMembre(idTableau, idUtilisateur);
    if (!membre) {
      res.status(404).json({ erreur: "Membre introuvable dans ce tableau." });
      return;
    }

    await participationModele.modificationRole({ idTableau, idUtilisateur, role });
    res.json({ id_utilisateur: idUtilisateur, role_membre: role });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de modifier le rôle du membre." });
  }
}

export async function retirer(req: Request, res: Response): Promise<void> {
  const idTableau = idDepuis(req.params.id);
  const idUtilisateur = idDepuis(req.params.idUtilisateur);

  if (idTableau === null || idUtilisateur === null) {
    res.status(400).json({ erreur: "Identifiant invalide." });
    return;
  }

  try {
    const refus = await refusCreateur(idTableau, idConnecte(req), "Seul le créateur peut retirer un membre.");
    if (refus) {
      res.status(refus.status).json({ erreur: refus.erreur });
      return;
    }

    const membre = await participationModele.trouverMembre(idTableau, idUtilisateur);
    if (!membre) {
      res.status(404).json({ erreur: "Membre introuvable dans ce tableau." });
      return;
    }

    await participationModele.retirerMembre({ idTableau, idUtilisateur });
    res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de retirer le membre." });
  }
}