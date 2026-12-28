import mysql, { RowDataPacket } from "mysql2/promise";

const variablesRequises = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"];
const variablesManquantes = variablesRequises.filter((nom) => !process.env[nom]);

if (variablesManquantes.length > 0) {
  throw new Error(`Configuration MySQL manquante dans le .env : ${variablesManquantes.join(", ")}`);
}

const connexion = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
});

export async function mettreAJourBase(): Promise<void> {
  const [colonnesCarte] = await connexion.query<RowDataPacket[]>(
    "SHOW COLUMNS FROM `CARTE` LIKE 'fait'"
  );

  if (colonnesCarte.length === 0) {
    await connexion.query("ALTER TABLE `CARTE` ADD COLUMN fait INT(1) NOT NULL DEFAULT 0");
  }

  const [colonnesUtilisateur] = await connexion.query<RowDataPacket[]>(
    "SHOW COLUMNS FROM `UTILISATEUR` LIKE 'actif'"
  );

  if (colonnesUtilisateur.length === 0) {
    await connexion.query("ALTER TABLE `UTILISATEUR` ADD COLUMN actif INT(1) NOT NULL DEFAULT 1");
  }
}

export default connexion;
