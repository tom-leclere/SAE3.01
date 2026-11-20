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
exports.inviter = inviter;
const utilisateurModel = __importStar(require("../models/utilisateur.model.js"));
const participationModel = __importStar(require("../models/participation.model.js"));
const requete_js_1 = require("../utils/requete.js");
const droits_js_1 = require("../utils/droits.js");
const ROLES_MEMBRE = ["LECTEUR", "EDITEUR"];
function donneesInvitation(corps) {
    const email = (0, requete_js_1.texte)(corps.email);
    const role = (0, requete_js_1.texte)(corps.role).toUpperCase();
    if (!email || email.length > 100 || !requete_js_1.REGEX_EMAIL.test(email)) {
        return { erreur: "Adresse e-mail invalide." };
    }
    if (!ROLES_MEMBRE.includes(role)) {
        return { erreur: "Le rôle doit être LECTEUR ou EDITEUR." };
    }
    return { email, role };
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
        const membres = await participationModel.listerMembres(idTableau);
        res.json(membres);
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible de lire les membres." });
    }
}
async function inviter(req, res) {
    const idTableau = (0, requete_js_1.idDepuis)(req.params.id);
    if (idTableau === null) {
        res.status(400).json({ erreur: "Identifiant de tableau invalide." });
        return;
    }
    const donnees = donneesInvitation(req.body || {});
    if ("erreur" in donnees) {
        res.status(400).json({ erreur: donnees.erreur });
        return;
    }
    const { email, role } = donnees;
    try {
        const idUtilisateur = (0, requete_js_1.idConnecte)(req);
        const refus = await (0, droits_js_1.refusCreateur)(idTableau, idUtilisateur, "Seul le créateur du tableau peut inviter des membres.");
        if (refus) {
            res.status(refus.status).json({ erreur: refus.erreur });
            return;
        }
        const cible = await utilisateurModel.trouverParEmail(email);
        if (!cible) {
            res.status(404).json({ erreur: "Utilisateur introuvable." });
            return;
        }
        if (cible.id_utilisateur === idUtilisateur) {
            res.status(400).json({ erreur: "Vous êtes déjà le créateur de ce tableau." });
            return;
        }
        if (await participationModel.trouverMembre(idTableau, cible.id_utilisateur)) {
            res.status(409).json({ erreur: "Cet utilisateur est déjà membre du tableau." });
            return;
        }
        await participationModel.ajouterMembre({ idTableau, idUtilisateur: cible.id_utilisateur, role });
        res.status(201).json({
            id_utilisateur: cible.id_utilisateur,
            email: cible.email,
            nom: cible.nom,
            prenom: cible.prenom,
            role_membre: role
        });
    }
    catch (erreur) {
        if ((0, requete_js_1.estDoublon)(erreur)) {
            res.status(409).json({ erreur: "Cet utilisateur est déjà membre du tableau." });
            return;
        }
        console.error(erreur);
        res.status(500).json({ erreur: "Impossible d'inviter ce membre." });
    }
}
