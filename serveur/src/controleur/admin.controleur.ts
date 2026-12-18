import { Request, Response } from "express";
import * as utilisateurModele from "../modele/utilisateur.modele.js";
import { idConnecte } from "../utils/requete.js";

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