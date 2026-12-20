import { Request, Response } from "express";
import * as utilisateurModele from "../modele/utilisateur.modele.js";
import { idConnecte, idDepuis, texte } from "../utils/requete.js";
import bcrypt from "bcrypt";
import { REGEX_EMAIL, estDoublon } from "../utils/requete.js";

export async function lister(req: Request, res: Response): Promise<void> {
  try {
    const role = await utilisateurModele.trouverRoleParId(idConnecte(req));

    if (role !== "ADMINISTRATEUR") {
      res.status(403).json({ erreur: "Accès réservé à l'administration." });
      return;
    }

    res.json(await utilisateurModele.listerTous());
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de lire les comptes." });
  }
}

export async function verifierAcces(req : Request, res :Response) : Promise<void>{
   try {
    const role = await utilisateurModele.trouverRoleParId(idConnecte(req));

    if (role !== "ADMINISTRATEUR") {
      res.status(403).json({ erreur: "Accès réservé à l'administration." });
      return;
    }

  res.status(204).end();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de vérifier les droits d'administration." });
  }

}

export async function modifier(req: Request, res: Response): Promise<void> {
  const idUtilisateur = idDepuis(req.params.id);
  const corps = req.body || {};
  const prenom = texte(corps.prenom);
  const nom = texte(corps.nom);
  const email = texte(corps.email);
  const actif = corps.actif;
  const mdp = corps.mdp;

  if (idUtilisateur === null || idUtilisateur <= 0) {
    res.status(400).json({ erreur: "Identifiant invalide." });
    return;
  }

  if (!prenom || prenom.length > 50 || !nom || nom.length > 50) {
    res.status(400).json({ erreur: "Le prénom et le nom sont requis (50 caractères maximum)." });
    return;
  }

  if (!email || email.length > 100 || !REGEX_EMAIL.test(email)) {
    res.status(400).json({ erreur: "Adresse e-mail invalide (100 caractères maximum)." });
    return;
  }

  if (typeof actif !== "boolean") {
    res.status(400).json({ erreur: "État du compte invalide." });
    return;
  }

  if (mdp !== undefined && mdp !== "" &&
      (typeof mdp !== "string" || mdp.length < 8 || mdp.length > 72)) {
    res.status(400).json({ erreur: "Le nouveau mot de passe doit contenir entre 8 et 72 caractères." });
    return;
  }

  try {
    const roleAdmin = await utilisateurModele.trouverRoleParId(idConnecte(req));

    if (roleAdmin !== "ADMINISTRATEUR") {
      res.status(403).json({ erreur: "Accès réservé à l'administration." });
      return;
    }

    if (await utilisateurModele.trouverRoleParId(idUtilisateur) === null) {
      res.status(404).json({ erreur: "Compte introuvable." });
      return;
    }

    const motDePasseHash =
      typeof mdp === "string" && mdp.length > 0
        ? await bcrypt.hash(mdp, 10)
        : null;

    await utilisateurModele.modifierCompte({
      idUtilisateur,
      prenom,
      nom,
      email,
      actif,
      motDePasseHash,
    });

    res.json({ message: "Compte modifié." });
  } catch (erreur) {
    if (estDoublon(erreur)) {
      res.status(409).json({ erreur: "Cette adresse e-mail est déjà utilisée." });
      return;
    }

    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de modifier le compte." });
  }
}