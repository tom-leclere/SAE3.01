"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listerMembres = listerMembres;
exports.trouverMembre = trouverMembre;
exports.ajouterMembre = ajouterMembre;
const connexionDb_js_1 = __importDefault(require("../config/connexionDb.js"));
async function listerMembres(idTableau) {
    const [resultat] = await connexionDb_js_1.default.query(`SELECT u.id_utilisateur, u.email, u.nom, u.prenom, p.role_membre, p.date_adhesion
     FROM \`PARTICIPER\` p
     JOIN \`UTILISATEUR\` u ON u.id_utilisateur = p.id_utilisateur
     WHERE p.id_tableau = ?
     ORDER BY u.nom, u.prenom`, [idTableau]);
    return resultat;
}
async function trouverMembre(idTableau, idUtilisateur) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT id_utilisateur, id_tableau, role_membre, date_adhesion FROM `PARTICIPER` WHERE id_tableau = ? AND id_utilisateur = ?", [idTableau, idUtilisateur]);
    return resultat[0];
}
async function ajouterMembre({ idTableau, idUtilisateur, role }) {
    await connexionDb_js_1.default.query("INSERT INTO `PARTICIPER` (id_utilisateur, id_tableau, role_membre, date_adhesion) VALUES (?, ?, ?, CURRENT_DATE)", [idUtilisateur, idTableau, role]);
}
