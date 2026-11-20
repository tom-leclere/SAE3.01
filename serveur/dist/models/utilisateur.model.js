"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.trouverParEmail = trouverParEmail;
exports.creerUtilisateur = creerUtilisateur;
const connexionDb_js_1 = __importDefault(require("../config/connexionDb.js"));
async function trouverParEmail(email) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT * FROM `UTILISATEUR` WHERE email = ?", [email]);
    return resultat[0];
}
async function creerUtilisateur({ email, motDePasseHash, nom, prenom, role }) {
    const [resultat] = await connexionDb_js_1.default.query("INSERT INTO `UTILISATEUR` (email, mot_de_passe, nom, prenom, role) VALUES (?, ?, ?, ?, ?)", [email, motDePasseHash, nom, prenom, role]);
    return resultat.insertId;
}
