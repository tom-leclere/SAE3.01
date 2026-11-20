"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listerParTableau = listerParTableau;
exports.trouverParId = trouverParId;
exports.prochainePosition = prochainePosition;
exports.creerCarte = creerCarte;
exports.modifierCarte = modifierCarte;
exports.placerCarte = placerCarte;
exports.supprimerCarte = supprimerCarte;
const connexionDb_js_1 = __importDefault(require("../config/connexionDb.js"));
async function listerParTableau(idTableau) {
    const [resultat] = await connexionDb_js_1.default.query(`SELECT c.id_carte, c.titre, c.description, DATE_FORMAT(c.echeance, '%Y-%m-%d') AS echeance,
            c.position_, c.id_colonne
     FROM \`CARTE\` c
     JOIN \`COLONNE\` col ON col.id_colonne = c.id_colonne
     WHERE col.id_tableau = ?
     ORDER BY c.position_, c.id_carte`, [idTableau]);
    return resultat;
}
async function trouverParId(idCarte) {
    const [resultat] = await connexionDb_js_1.default.query(`SELECT c.id_carte, c.titre, c.description, DATE_FORMAT(c.echeance, '%Y-%m-%d') AS echeance,
            c.position_, c.id_colonne, col.id_tableau
     FROM \`CARTE\` c
     JOIN \`COLONNE\` col ON col.id_colonne = c.id_colonne
     WHERE c.id_carte = ?`, [idCarte]);
    return resultat[0];
}
async function prochainePosition(idColonne) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT COALESCE(MAX(position_), 0) + 1 AS position FROM `CARTE` WHERE id_colonne = ?", [idColonne]);
    return resultat[0].position;
}
async function creerCarte({ titre, description, echeance, position, idColonne }) {
    const [resultat] = await connexionDb_js_1.default.query("INSERT INTO `CARTE` (titre, description, echeance, position_, id_colonne) VALUES (?, ?, ?, ?, ?)", [titre, description, echeance, position, idColonne]);
    return resultat.insertId;
}
async function modifierCarte({ idCarte, titre, description, echeance }) {
    await connexionDb_js_1.default.query("UPDATE `CARTE` SET titre = ?, description = ?, echeance = ? WHERE id_carte = ?", [titre, description, echeance, idCarte]);
}
async function placerCarte({ idCarte, idColonne, position }) {
    await connexionDb_js_1.default.query("UPDATE `CARTE` SET id_colonne = ?, position_ = ? WHERE id_carte = ?", [idColonne, position, idCarte]);
}
async function supprimerCarte(idCarte) {
    await connexionDb_js_1.default.query("DELETE FROM `CARTE` WHERE id_carte = ?", [idCarte]);
}
