import express from "express";
import * as carteControleur from "../controleur/carte.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";

const router = express.Router();

router.use(verifierConnexionApi);

router.put("/:id", carteControleur.modifier);
router.put("/:id/deplacement", carteControleur.deplacer);
router.delete("/:id", carteControleur.supprimer);
router.put("/:id/etat", carteControleur.modifierEtat );

export default router;
