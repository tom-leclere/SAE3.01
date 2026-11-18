import { Request } from "express";

export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur.trim() : "";
}

export function idDepuis(valeur: unknown): number | null {
  return typeof valeur === "string" && /^\d+$/.test(valeur) ? Number(valeur) : null;
}

export function idConnecte(req: Request): number {
  return req.session.idUtilisateur as number;
}

export function estDoublon(erreur: any): boolean {
  return erreur.code === "ER_DUP_ENTRY";
}
