import { Request, Response } from "express";
import bcrypt from "bcrypt";
import * as utilisateurModele from "../modele/utilisateur.modele.js";
import { REGEX_EMAIL, texte, estDoublon } from "../utils/requete.js";

const MOT_DE_PASSE_MIN = 8;
const MOT_DE_PASSE_MAX = 72;

function erreurInscription({ email, nom, prenom, mdp }: { email: string; nom: string; prenom: string; mdp: unknown }): string | null {
  if (!email || email.length > 100 || !REGEX_EMAIL.test(email)) {
    return "Adresse e-mail invalide (100 caractères maximum).";
  }
  if (!nom || nom.length > 50) {
    return "Le nom est requis (50 caractères maximum).";
  }
  if (!prenom || prenom.length > 50) {
    return "Le prénom est requis (50 caractères maximum).";
  }
  if (typeof mdp !== "string" || mdp.length < MOT_DE_PASSE_MIN || mdp.length > MOT_DE_PASSE_MAX) {
    return "Le mot de passe doit contenir entre 8 et 72 caractères.";
  }

  return null;
}

function ouvrirSession(req: Request, idUtilisateur: number): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((erreur) => {
      if (erreur) {
        reject(erreur);
        return;
      }

      req.session.idUtilisateur = idUtilisateur;
      resolve();
    });
  });
}

export async function inscription(req: Request, res: Response): Promise<void> {
  const corps = req.body || {};
  const email = texte(corps.email);
  const nom = texte(corps.nom);
  const prenom = texte(corps.prenom);
  const mdp = corps.mdp;

  const erreur = erreurInscription({ email, nom, prenom, mdp });
  if (erreur) {
    res.status(400).json({ erreur });
    return;
  }

  try {
    if (await utilisateurModele.trouverParEmail(email)) {
      res.status(409).json({ erreur: "Cette adresse e-mail existe déjà." });
      return;
    }

    const motDePasseHash = await bcrypt.hash(mdp, 10);
    const idUtilisateur = await utilisateurModele.creerUtilisateur({
      email,
      motDePasseHash,
      nom,
      prenom,
      role: "UTILISATEUR"
    });

    await ouvrirSession(req, idUtilisateur);

    res.status(201).json({
      message: "Utilisateur enregistré avec succès.",
      utilisateur: { email, nom, prenom, role: "UTILISATEUR" }
    });
  } catch (erreur) {
    if (estDoublon(erreur)) {
      res.status(409).json({ erreur: "Cette adresse e-mail existe déjà." });
      return;
    }

    console.error(erreur);
    res.status(500).json({ erreur: "Erreur lors de l'enregistrement de l'utilisateur." });
  }
}

export async function connexion(req: Request, res: Response): Promise<void> {
  const corps = req.body || {};
  const email = texte(corps.email);
  const mdp = corps.mdp;

  if (!email || typeof mdp !== "string" || !mdp) {
    res.status(400).json({ erreur: "L'adresse e-mail et le mot de passe sont requis." });
    return;
  }

  try {
    const utilisateur = await utilisateurModele.trouverParEmail(email);
    const motDePasseValide = utilisateur && utilisateur.actif === 1 ? await bcrypt.compare(mdp, utilisateur.mot_de_passe) : false;

    if (!motDePasseValide) {
      res.status(401).json({ erreur: "Identifiants invalides." });
      return;
    }

    await ouvrirSession(req, utilisateur.id_utilisateur);

    res.json({
      message: "Connexion réussie.",
      utilisateur: {
        email: utilisateur.email,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        role: utilisateur.role
      }
    });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Erreur lors de la connexion." });
  }
}

export function deconnexion(req: Request, res: Response): void {
  req.session.destroy((erreur) => {
    if (erreur) {
      console.error(erreur);
      res.status(500).json({ erreur: "Erreur lors de la déconnexion." });
      return;
    }

    res.clearCookie("sae.sid", { path: "/" });
    res.status(204).end();
  });
}
