import { Request, Response, NextFunction } from "express";

export default function verifierConnexionApi(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.idUtilisateur) {
    res.status(401).json({ erreur: "Connexion requise." });
    return;
  }

  next();
}
