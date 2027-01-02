import express from "express";
import * as etiquetteControleur from "../controleur/etiquette.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";
import verifierAdministration from "../middlewares/verifierAdministration.js";

const router = express.Router();

router.use(verifierConnexionApi);
router.get("/", etiquetteControleur.lister);
router.get("/acces", verifierAdministration, (_req, res) => { res.status(204).end(); });
router.post("/", verifierAdministration, etiquetteControleur.creer);
router.put("/:id", verifierAdministration, etiquetteControleur.modifier);
router.delete("/:id", verifierAdministration, etiquetteControleur.supprimer);

export default router;
