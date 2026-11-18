import { Request, Response, NextFunction } from "express";

export default function verifierConnexionPage(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.idUtilisateur) {
    res.redirect("/authentification.html");
    return;
  }

  next();
}
