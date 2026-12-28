import { Request, Response, NextFunction } from "express";
import { estCompteActif } from "../modele/utilisateur.modele.js";

export default async function verifierConnexionPage(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.idUtilisateur) {
    res.redirect("/authentification.html");
    return;
  }

  try {
    if (!(await estCompteActif(req.session.idUtilisateur))) {
      req.session.destroy((erreur) => {
        if (erreur) {
          console.error(erreur);
        }
        res.clearCookie("sae.sid", { path: "/" });
        res.redirect("/authentification.html");
      });
      return;
    }

    next();
  } catch (erreur) {
    console.error(erreur);
    res.status(500).send("Impossible de vérifier la connexion.");
  }
}
