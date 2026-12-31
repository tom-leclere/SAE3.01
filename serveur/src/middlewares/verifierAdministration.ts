import { Request, Response, NextFunction } from "express";
import { estAdministrateur } from "../modele/utilisateur.modele.js";
import { idConnecte } from "../utils/requete.js";

export default async function verifierAdministration(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!(await estAdministrateur(idConnecte(req)))) {
      res.status(403).json({ erreur: "Accès réservé à l'administration." });
      return;
    }
    next();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de vérifier les droits d'administration." });
  }
}
