"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = verifierConnexionApi;
function verifierConnexionApi(req, res, next) {
    if (!req.session.idUtilisateur) {
        res.status(401).json({ erreur: "Connexion requise." });
        return;
    }
    next();
}
