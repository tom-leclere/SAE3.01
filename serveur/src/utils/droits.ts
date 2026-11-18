import * as tableauModele from "../modele/tableau.modele.js";

interface Refus {
  status: number;
  erreur: string;
}

function peutModifier(role: string): boolean {
  return role === "CREATEUR" || role === "EDITEUR";
}

export async function refusLecture(idTableau: number, idUtilisateur: number, messageIntrouvable: string): Promise<Refus | null> {
  const role = await tableauModele.roleSur(idTableau, idUtilisateur);

  if (!role) {
    return { status: 404, erreur: messageIntrouvable };
  }

  return null;
}

export async function refusModification(idTableau: number, idUtilisateur: number, messageIntrouvable: string): Promise<Refus | null> {
  const role = await tableauModele.roleSur(idTableau, idUtilisateur);

  if (!role) {
    return { status: 404, erreur: messageIntrouvable };
  }
  if (!peutModifier(role)) {
    return { status: 403, erreur: "Vous n'avez pas le droit de modifier ce tableau." };
  }

  return null;
}

export async function refusCreateur(idTableau: number, idUtilisateur: number, messageInterdit: string): Promise<Refus | null> {
  const role = await tableauModele.roleSur(idTableau, idUtilisateur);

  if (!role) {
    return { status: 404, erreur: "Tableau introuvable." };
  }
  if (role !== "CREATEUR") {
    return { status: 403, erreur: messageInterdit };
  }

  return null;
}
