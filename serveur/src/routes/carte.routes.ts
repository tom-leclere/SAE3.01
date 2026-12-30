import express from "express";
import * as carteControleur from "../controleur/carte.controleur.js";
import * as commentaireControleur from "../controleur/commentaire.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";

const router = express.Router();

router.use(verifierConnexionApi);

router.get("/:id/commentaires", commentaireControleur.lister);
router.post("/:id/commentaires", commentaireControleur.creer);
router.put("/:id", carteControleur.modifier);
router.put("/:id/deplacement", carteControleur.deplacer);
router.delete("/:id", carteControleur.supprimer);

export default router;
