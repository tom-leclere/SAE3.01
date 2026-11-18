import express from "express";
import * as authControleur from "../controleur/auth.controleur.js";

const router = express.Router();

router.post("/inscription", authControleur.inscription);
router.post("/connexion", authControleur.connexion);
router.post("/deconnexion", authControleur.deconnexion);

export default router;
