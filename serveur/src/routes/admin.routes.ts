import express from "express";
import * as adminControleur from "../controleur/admin.controleur.js";
import verifierConnexionApi from "../middlewares/verifierConnexionApi.js";

const router = express.Router();

router.use(verifierConnexionApi);
router.get("/utilisateurs", adminControleur.lister);

export default router;