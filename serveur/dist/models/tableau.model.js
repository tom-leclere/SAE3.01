"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.trouverAccessibles = trouverAccessibles;
exports.trouverParId = trouverParId;
exports.roleSur = roleSur;
exports.creerTableau = creerTableau;
exports.supprimerTableau = supprimerTableau;
const connexionDb_js_1 = __importDefault(require("../config/connexionDb.js"));
async function trouverAccessibles(idUtilisateur) {
    const [resultat] = await connexionDb_js_1.default.query(`SELECT t.id_tableau, t.nom, t.description, t.date_creation,
            CASE WHEN t.id_utilisateur = ? THEN 'CREATEUR' ELSE p.role_membre END AS mon_role
     FROM \`TABLEAU\` t
     LEFT JOIN \`PARTICIPER\` p ON p.id_tableau = t.id_tableau AND p.id_utilisateur = ?
     WHERE t.id_utilisateur = ? OR p.id_utilisateur IS NOT NULL
     ORDER BY t.date_creation DESC, t.id_tableau DESC`, [idUtilisateur, idUtilisateur, idUtilisateur]);
    return resultat;
}
async function trouverParId(idTableau) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT id_tableau, nom, description, date_creation FROM `TABLEAU` WHERE id_tableau = ?", [idTableau]);
    return resultat[0];
}
async function roleSur(idTableau, idUtilisateur) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT t.id_utilisateur AS id_createur, p.role_membre FROM `TABLEAU` t LEFT JOIN `PARTICIPER` p ON p.id_tableau = t.id_tableau AND p.id_utilisateur = ? WHERE t.id_tableau = ?", [idUtilisateur, idTableau]);
    const ligne = resultat[0];
    if (!ligne) {
        return null;
    }
    if (ligne.id_createur === idUtilisateur) {
        return "CREATEUR";
    }
    return ligne.role_membre;
}
async function creerTableau({ nom, description, idUtilisateur }) {
    const [resultat] = await connexionDb_js_1.default.query("INSERT INTO `TABLEAU` (nom, description, id_utilisateur) VALUES (?, ?, ?)", [nom, description, idUtilisateur]);
    return resultat.insertId;
}
async function supprimerTableau({ idTableau, idUtilisateur }) {
    await connexionDb_js_1.default.query("DELETE FROM `TABLEAU` WHERE id_tableau = ? AND id_utilisateur = ?", [idTableau, idUtilisateur]);
}
