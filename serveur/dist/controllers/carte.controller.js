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
exports.creer = creer;
exports.modifier = modifier;
exports.deplacer = deplacer;
exports.supprimer = supprimer;
const colonneModel = __importStar(require("../models/colonne.model.js"));
const carteModel = __importStar(require("../models/carte.model.js"));
const requete_js_1 = require("../utils/requete.js");
const droits_js_1 = require("../utils/droits.js");
const REGEX_DATE = /^\d{4}-\d{2}-\d{2}$/;
function donneesCarte(corps) {
    const titre = (0, requete_js_1.texte)(corps.titre);
    const description = (0, requete_js_1.texte)(corps.description);
    const echeance = (0, requete_js_1.texte)(corps.echeance);
    if (!titre || titre.length > 100) {
        return { erreur: "Le titre de la carte est requis (100 caractères maximum)." };
    }
    if (description.length > 100) {
        return { erreur: "La description ne doit pas dépasser 100 caractères." };
    }
    if (echeance && (!REGEX_DATE.test(echeance) || isNaN(new Date(echeance).getTime()))) {
        return { erreur: "La date limite est invalide." };
    }
    return {
        titre,
        description: description || null,
        echeance: echeance || null
    };
}
function donneesDeplacement(req) {
    const corps = req.body || {};
    const idCarte = (0, requete_js_1.idDepuis)(req.params.id);
    const idColonne = Number(corps.id_colonne);
    if (idCarte === null || !Number.isInteger(idColonne) || idColonne <= 0) {
        return { erreur: "Identifiant invalide." };
    }
    return { idCarte, idColonne };
}
async function creer(req, res) {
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
        const donnees = donneesCarte(req.body || {});
        if ("erreur" in donnees) {
            res.status(400).json({ erreur: donnees.erreur });
            return;
        }
        const position = await carteModel.prochainePosition(idColonne);
        const id = await carteModel.creerCarte({ ...donnees, position, idColonne });
        res.status(201).json({
            id_carte: id,
            titre: donnees.titre,
            description: donnees.description,
            echeance: donnees.echeance,
            position_: position,
            id_colonne: idColonne
        });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de créer la carte." });
    }
}
async function modifier(req, res) {
    const idCarte = (0, requete_js_1.idDepuis)(req.params.id);
    if (idCarte === null) {
        res.status(400).json({ erreur: "Identifiant de carte invalide." });
        return;
    }
    try {
        const carte = await carteModel.trouverParId(idCarte);
        if (!carte) {
            res.status(404).json({ erreur: "Carte introuvable." });
            return;
        }
        const refus = await (0, droits_js_1.refusModification)(carte.id_tableau, (0, requete_js_1.idConnecte)(req), "Carte introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        const donnees = donneesCarte(req.body || {});
        if ("erreur" in donnees) {
            res.status(400).json({ erreur: donnees.erreur });
            return;
        }
        await carteModel.modifierCarte({ idCarte, ...donnees });
        res.json({ id_carte: idCarte, ...donnees });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de modifier la carte." });
    }
}
async function deplacer(req, res) {
    const deplacement = donneesDeplacement(req);
    if ("erreur" in deplacement) {
        res.status(400).json({ erreur: deplacement.erreur });
        return;
    }
    const { idCarte, idColonne } = deplacement;
    try {
        const carte = await carteModel.trouverParId(idCarte);
        if (!carte) {
            res.status(404).json({ erreur: "Carte introuvable." });
            return;
        }
        const refus = await (0, droits_js_1.refusModification)(carte.id_tableau, (0, requete_js_1.idConnecte)(req), "Carte introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        const colonneCible = await colonneModel.trouverParId(idColonne);
        if (!colonneCible || colonneCible.id_tableau !== carte.id_tableau) {
            res.status(400).json({ erreur: "La colonne cible n'appartient pas à ce tableau." });
            return;
        }
        const position = await carteModel.prochainePosition(idColonne);
        await carteModel.placerCarte({ idCarte, idColonne, position });
        res.json({ id_carte: idCarte, id_colonne: idColonne, position_: position });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de déplacer la carte." });
    }
}
async function supprimer(req, res) {
    const idCarte = (0, requete_js_1.idDepuis)(req.params.id);
    if (idCarte === null) {
        res.status(400).json({ erreur: "Identifiant de carte invalide." });
        return;
    }
    try {
        const carte = await carteModel.trouverParId(idCarte);
        if (!carte) {
            res.status(404).json({ erreur: "Carte introuvable." });
            return;
        }
        const refus = await (0, droits_js_1.refusModification)(carte.id_tableau, (0, requete_js_1.idConnecte)(req), "Carte introuvable.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        await carteModel.supprimerCarte(idCarte);
        res.status(204).end();
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de supprimer la carte." });
    }
}
