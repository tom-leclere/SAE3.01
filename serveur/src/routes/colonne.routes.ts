import express from "express";
import * as colonneControleur from "../controleur/colonne.controleur.js";
import * as carteControleur from "../controleur/carte.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";

const router = express.Router();

router.use(verifierConnexionApi);

router.put("/:id", colonneControleur.renommer);
router.delete("/:id", colonneControleur.supprimer);
router.post("/:id/cartes", carteControleur.creer);

export default router;
