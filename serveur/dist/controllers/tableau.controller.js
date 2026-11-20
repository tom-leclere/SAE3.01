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
exports.lire = lire;
exports.creer = creer;
exports.supprimer = supprimer;
const tableauModel = __importStar(require("../models/tableau.model.js"));
const requete_js_1 = require("../utils/requete.js");
const droits_js_1 = require("../utils/droits.js");
function donneesTableau(corps) {
    const nom = (0, requete_js_1.texte)(corps.nom);
    const description = (0, requete_js_1.texte)(corps.description);
    if (!nom || nom.length > 50) {
        return { erreur: "Le nom du tableau est requis (50 caractères maximum)." };
    }
    if (description.length > 300) {
        return { erreur: "La description ne doit pas dépasser 300 caractères." };
    }
    return { nom, description: description || null };
}
async function lister(req, res) {
    try {
        const tableaux = await tableauModel.trouverAccessibles((0, requete_js_1.idConnecte)(req));
        res.json(tableaux);
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de lire les tableaux." });
    }
}
async function lire(req, res) {
    const idTableau = (0, requete_js_1.idDepuis)(req.params.id);
    if (idTableau === null) {
        res.status(400).json({ erreur: "Identifiant de tableau invalide." });
        return;
    }
    try {
        const role = await tableauModel.roleSur(idTableau, (0, requete_js_1.idConnecte)(req));
        if (!role) {
            res.status(404).json({ erreur: "Tableau introuvable." });
            return;
        }
        const tableau = await tableauModel.trouverParId(idTableau);
        res.json({ ...tableau, mon_role: role });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de lire le tableau." });
    }
}
async function creer(req, res) {
    const donnees = donneesTableau(req.body || {});
    if ("erreur" in donnees) {
        res.status(400).json({ erreur: donnees.erreur });
        return;
    }
    try {
        const id = await tableauModel.creerTableau({
            nom: donnees.nom,
            description: donnees.description,
            idUtilisateur: (0, requete_js_1.idConnecte)(req)
        });
        res.status(201).json({ id_tableau: id, nom: donnees.nom, description: donnees.description });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de créer le tableau." });
    }
}
async function supprimer(req, res) {
    const idTableau = (0, requete_js_1.idDepuis)(req.params.id);
    if (idTableau === null) {
        res.status(400).json({ erreur: "Identifiant de tableau invalide." });
        return;
    }
    try {
        const idUtilisateur = (0, requete_js_1.idConnecte)(req);
        const refus = await (0, droits_js_1.refusCreateur)(idTableau, idUtilisateur, "Seul le créateur peut supprimer le tableau.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        await tableauModel.supprimerTableau({ idTableau, idUtilisateur });
        res.status(204).end();
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de supprimer le tableau." });
    }
}
