"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.lister = lister;
exports.creer = creer;
exports.supprimer = supprimer;
const colonneModel = __importStar(require("../models/colonne.model.js"));
const carteModel = __importStar(require("../models/carte.model.js"));
const requete_js_1 = require("../utils/requete.js");
const droits_js_1 = require("../utils/droits.js");
const MESSAGE_NOM_INVALIDE = "Le nom de la colonne est requis (50 caractères maximum).";
function nomValide(corps) {
    const nom = (0, requete_js_1.texte)(corps.nom);
    if (!nom || nom.length > 50) {
        return null;
    }
    return nom;
}
async function lister(req, res) {
    const idTableau = (0, requete_js_1.idDepuis)(req.params.id);
    if (idTableau === null) {
        res.status(400).json({ erreur: "Identifiant de tableau invalide." });
        return;
    }
    try {
        const refus = await (0, droits_js_1.refusLecture)(idTableau, (0, requete_js_1.idConnecte)(req), "Tableau introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        const colonnes = await colonneModel.listerParTableau(idTableau);
        const cartes = await carteModel.listerParTableau(idTableau);
        const resultat = colonnes.map((colonne) => {
            const cartesDeLaColonne = cartes.filter((carte) => carte.id_colonne === colonne.id_colonne);
            return { ...colonne, cartes: cartesDeLaColonne };
        });
        res.json(resultat);
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de lire les colonnes." });
    }
}
async function creer(req, res) {
    const idTableau = (0, requete_js_1.idDepuis)(req.params.id);
    if (idTableau === null) {
        res.status(400).json({ erreur: "Identifiant de tableau invalide." });
        return;
    }
    try {
        const refus = await (0, droits_js_1.refusModification)(idTableau, (0, requete_js_1.idConnecte)(req), "Tableau introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        const nom = nomValide(req.body || {});
        if (!nom) {
            res.status(400).json({ erreur: MESSAGE_NOM_INVALIDE });
            return;
        }
        const position = await colonneModel.prochainePosition(idTableau);
        const id = await colonneModel.creerColonne({ nom, position, idTableau });
        res.status(201).json({ id_colonne: id, nom, position_: position, id_tableau: idTableau, cartes: [] });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de créer la colonne." });
    }
}
async function supprimer(req, res) {
    const idColonne = (0, requete_js_1.idDepuis)(req.params.id);
    if (idColonne === null) {
        res.status(400).json({ erreur: "Identifiant de colonne invalide." });
        return;
    }
    try {
        const colonne = await colonneModel.trouverParId(idColonne);
        if (!colonne) {
            res.status(404).json({ erreur: "Colonne introuvable." });
            return;
        }
        const refus = await (0, droits_js_1.refusModification)(colonne.id_tableau, (0, requete_js_1.idConnecte)(req), "Colonne introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        await colonneModel.supprimerColonne(idColonne);
        res.status(204).end();
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de supprimer la colonne." });
    }
}
