import { Request, Response, NextFunction } from "express";
import { estCompteActif } from "../modele/utilisateur.modele.js";

export default async function verifierConnexionApi(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.idUtilisateur) {
    res.status(401).json({ erreur: "Connexion requise." });
    return;
  }

  try {
    if (!(await estCompteActif(req.session.idUtilisateur))) {
      req.session.destroy((erreur) => {
        if (erreur) {
          console.error(erreur);
        }
        res.clearCookie("sae.sid", { path: "/" });
        res.status(401).json({ erreur: "Connexion requise." });
      });
      return;
    }

    next();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: "Impossible de vérifier la connexion." });
  }
}
