"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("./config/environnement.js");
const path_1 = __importDefault(require("path"));
const express_1 = __importDefault(require("express"));
const express_session_1 = __importDefault(require("express-session"));
const auth_routes_js_1 = __importDefault(require("./routes/auth.routes.js"));
const tableau_routes_js_1 = __importDefault(require("./routes/tableau.routes.js"));
const colonne_routes_js_1 = __importDefault(require("./routes/colonne.routes.js"));
const carte_routes_js_1 = __importDefault(require("./routes/carte.routes.js"));
const verifierConnexionPage_js_1 = __importDefault(require("./middlewares/verifierConnexionPage.js"));
const app = (0, express_1.default)();
const port = Number(process.env.PORT || 3000);
const dossierPublic = path_1.default.resolve(__dirname, "..", "..", "client", "public");
const secretSession = process.env.SESSION_SECRET;
if (!secretSession) {
    throw new Error("La variable SESSION_SECRET doit être définie dans serveur/.env");
}
app.use(express_1.default.json());
app.use((0, express_session_1.default)({
    name: "sae.sid",
    secret: secretSession,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 1000,
    },
}));
app.use("/api/auth", auth_routes_js_1.default);
app.use("/api/tableaux", tableau_routes_js_1.default);
app.use("/api/colonnes", colonne_routes_js_1.default);
app.use("/api/cartes", carte_routes_js_1.default);
app.get("/", (req, res) => {
    res.redirect(req.session.idUtilisateur ? "/menu.html" : "/authentification.html");
});
app.get("/menu.html", verifierConnexionPage_js_1.default, (req, res) => {
    res.sendFile(path_1.default.join(dossierPublic, "menu.html"));
});
app.get("/tableau.html", verifierConnexionPage_js_1.default, (req, res) => {
    res.sendFile(path_1.default.join(dossierPublic, "tableau.html"));
});
app.use(express_1.default.static(dossierPublic));
app.listen(port, () => {
    console.log(`Serveur en ligne sur le port ${port}`);
});
