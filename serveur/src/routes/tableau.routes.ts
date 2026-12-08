import express from "express";
import * as tableauControleur from "../controleur/tableau.controleur.js";
import * as participationControleur from "../controleur/participation.controleur.js";
import * as colonneControleur from "../controleur/colonne.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";

const router = express.Router();

router.use(verifierConnexionApi);

router.get("/", tableauControleur.lister);
router.post("/", tableauControleur.creer);
router.get("/:id", tableauControleur.lire);
router.delete("/:id", tableauControleur.supprimer);

router.get("/:id/membres", participationControleur.lister);
router.post("/:id/membres", participationControleur.inviter);
router.put("/:id/membres/:idUtilisateur", participationControleur.modifierRole);
router.delete("/:id/membres/:idUtilisateur", participationControleur.retirer);

router.get("/:id/colonnes", colonneControleur.lister);
router.post("/:id/colonnes", colonneControleur.creer);



export default router;
