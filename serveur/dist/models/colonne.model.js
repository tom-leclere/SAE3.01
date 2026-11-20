"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listerParTableau = listerParTableau;
exports.trouverParId = trouverParId;
exports.prochainePosition = prochainePosition;
exports.creerColonne = creerColonne;
exports.supprimerColonne = supprimerColonne;
const connexionDb_js_1 = __importDefault(require("../config/connexionDb.js"));
async function listerParTableau(idTableau) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT id_colonne, nom, position_ FROM `COLONNE` WHERE id_tableau = ? ORDER BY position_, id_colonne", [idTableau]);
    return resultat;
}
async function trouverParId(idColonne) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT id_colonne, nom, position_, id_tableau FROM `COLONNE` WHERE id_colonne = ?", [idColonne]);
    return resultat[0];
}
async function prochainePosition(idTableau) {
    const [resultat] = await connexionDb_js_1.default.query("SELECT COALESCE(MAX(position_), 0) + 1 AS position FROM `COLONNE` WHERE id_tableau = ?", [idTableau]);
    return resultat[0].position;
}
async function creerColonne({ nom, position, idTableau }) {
    const [resultat] = await connexionDb_js_1.default.query("INSERT INTO `COLONNE` (nom, position_, id_tableau) VALUES (?, ?, ?)", [nom, position, idTableau]);
    return resultat.insertId;
}
async function supprimerColonne(idColonne) {
    await connexionDb_js_1.default.query("DELETE FROM `COLONNE` WHERE id_colonne = ?", [idColonne]);
}
