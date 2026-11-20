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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inscription = inscription;
exports.connexion = connexion;
exports.deconnexion = deconnexion;
const bcrypt_1 = __importDefault(require("bcrypt"));
const utilisateurModel = __importStar(require("../models/utilisateur.model.js"));
const requete_js_1 = require("../utils/requete.js");
const MOT_DE_PASSE_MIN = 8;
const MOT_DE_PASSE_MAX = 72;
function erreurInscription({ email, nom, prenom, mdp }) {
    if (!email || email.length > 100 || !requete_js_1.REGEX_EMAIL.test(email)) {
        return "Adresse e-mail invalide (100 caractères maximum).";
    }
    if (!nom || nom.length > 50) {
        return "Le nom est requis (50 caractères maximum).";
    }
    if (!prenom || prenom.length > 50) {
        return "Le prénom est requis (50 caractères maximum).";
    }
    if (typeof mdp !== "string" || mdp.length < MOT_DE_PASSE_MIN || mdp.length > MOT_DE_PASSE_MAX) {
        return "Le mot de passe doit contenir entre 8 et 72 caractères.";
    }
    return null;
}
function ouvrirSession(req, idUtilisateur) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((erreur) => {
            if (erreur) {
                reject(erreur);
                return;
            }
            req.session.idUtilisateur = idUtilisateur;
            resolve();
        });
    });
}
async function inscription(req, res) {
    const corps = req.body || {};
    const email = (0, requete_js_1.texte)(corps.email);
    const nom = (0, requete_js_1.texte)(corps.nom);
    const prenom = (0, requete_js_1.texte)(corps.prenom);
    const mdp = corps.mdp;
    const erreur = erreurInscription({ email, nom, prenom, mdp });
    if (erreur) {
        res.status(400).json({ erreur });
        return;
    }
    try {
        if (await utilisateurModel.trouverParEmail(email)) {
            res.status(409).json({ erreur: "Cette adresse e-mail existe déjà." });
            return;
        }
        const motDePasseHash = await bcrypt_1.default.hash(mdp, 10);
        const idUtilisateur = await utilisateurModel.creerUtilisateur({
            email,
            motDePasseHash,
            nom,
            prenom,
            role: "UTILISATEUR"
        });
        await ouvrirSession(req, idUtilisateur);
        res.status(201).json({
            message: "Utilisateur enregistré avec succès.",
            utilisateur: { email, nom, prenom, role: "UTILISATEUR" }
        });
    }
    catch (erreur) {
        if ((0, requete_js_1.estDoublon)(erreur)) {
            res.status(409).json({ erreur: "Cette adresse e-mail existe déjà." });
            return;
        }
        console.error(erreur);
        res.status(500).json({ erreur: "Erreur lors de l'enregistrement de l'utilisateur." });
    }
}
async function connexion(req, res) {
    const corps = req.body || {};
    const email = (0, requete_js_1.texte)(corps.email);
    const mdp = corps.mdp;
    if (!email || typeof mdp !== "string" || !mdp) {
        res.status(400).json({ erreur: "L'adresse e-mail et le mot de passe sont requis." });
        return;
    }
    try {
        const utilisateur = await utilisateurModel.trouverParEmail(email);
        const motDePasseValide = utilisateur ? await bcrypt_1.default.compare(mdp, utilisateur.mot_de_passe) : false;
        if (!motDePasseValide) {
            res.status(401).json({ erreur: "Identifiants invalides." });
            return;
        }
        await ouvrirSession(req, utilisateur.id_utilisateur);
        res.json({
            message: "Connexion réussie.",
            utilisateur: {
                email: utilisateur.email,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                role: utilisateur.role
            }
        });
    }
    catch (erreur) {
        console.error(erreur);
        res.status(500).json({ erreur: "Erreur lors de la connexion." });
    }
}
function deconnexion(req, res) {
    req.session.destroy((erreur) => {
        if (erreur) {
            console.error(erreur);
            res.status(500).json({ erreur: "Erreur lors de la déconnexion." });
            return;
        }
        res.clearCookie("sae.sid", { path: "/" });
        res.status(204).end();
    });
}
