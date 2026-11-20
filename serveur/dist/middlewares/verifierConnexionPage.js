"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = verifierConnexionPage;
function verifierConnexionPage(req, res, next) {
    if (!req.session.idUtilisateur) {
        res.redirect("/authentification.html");
        return;
    }
    next();
}
