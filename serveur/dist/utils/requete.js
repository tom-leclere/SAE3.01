"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REGEX_EMAIL = void 0;
exports.texte = texte;
exports.idDepuis = idDepuis;
exports.idConnecte = idConnecte;
exports.estDoublon = estDoublon;
exports.REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function texte(valeur) {
    return typeof valeur === "string" ? valeur.trim() : "";
}
function idDepuis(valeur) {
    return typeof valeur === "string" && /^\d+$/.test(valeur) ? Number(valeur) : null;
}
function idConnecte(req) {
    return req.session.idUtilisateur;
}
function estDoublon(erreur) {
    return typeof erreur === "object" && erreur !== null && "code" in erreur && erreur.code === "ER_DUP_ENTRY";
}
