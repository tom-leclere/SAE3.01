import "./config/environnement.js";
import { mettreAJourBase } from "./config/connexionDb.js";
import path from "path";
import express from "express";
import session from "express-session";
import authRoutes from "./routes/auth.routes.js";
import tableauRoutes from "./routes/tableau.routes.js";
import etiquetteRoutes from "./routes/etiquette.routes.js";
import colonneRoutes from "./routes/colonne.routes.js";
import carteRoutes from "./routes/carte.routes.js";
import verifierAdministration from "./middlewares/verifierAdministration.js";
import verifierConnexionPage from "./middlewares/verifierConnexionPage.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const dossierPublic = path.resolve(__dirname, "..", "..", "client", "public");
const secretSession = process.env.SESSION_SECRET;

if (!secretSession) {
  throw new Error("La variable SESSION_SECRET doit être définie dans serveur/.env");
}

app.use(express.json());
app.use(session({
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

app.use("/api/auth", authRoutes);
app.use("/api/tableaux", tableauRoutes);
app.use("/api/etiquettes", etiquetteRoutes);
app.use("/api/colonnes", colonneRoutes);
app.use("/api/cartes", carteRoutes);

app.get("/", (req, res) => {
  res.redirect(req.session.idUtilisateur ? "/menu.html" : "/authentification.html");
});

app.get("/menu.html", verifierConnexionPage, (req, res) => {
  res.sendFile(path.join(dossierPublic, "menu.html"));
});

app.get("/tableau.html", verifierConnexionPage, (req, res) => {
  res.sendFile(path.join(dossierPublic, "tableau.html"));
});

app.get("/etiquettes.html", verifierConnexionPage, verifierAdministration, (req, res) => {
  res.sendFile(path.join(dossierPublic, "etiquettes.html"));
});

app.use(express.static(dossierPublic));

async function demarrer(): Promise<void> {
  await mettreAJourBase();
  app.listen(port, () => {
    console.log(`Serveur en ligne sur le port ${port}`);
  });
}

demarrer().catch((erreur) => {
  console.error("Impossible de mettre à jour la base de données :", erreur);
  process.exit(1);
});
