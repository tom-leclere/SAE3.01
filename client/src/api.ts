const LIBELLES_ROLE: Record<string, string> = {
  CREATEUR: "Créateur",
  EDITEUR: "Éditeur",
  LECTEUR: "Lecteur",
};

const CLASSES_MESSAGE: Record<string, string> = {
  erreur: "rounded-md bg-red-50 px-3 py-2 text-[0.8125rem] text-red-800",
  succes: "rounded-md bg-green-50 px-3 py-2 text-[0.8125rem] text-green-800",
};

const CLASSES_BADGE = "inline-block whitespace-nowrap rounded-full bg-teal-100 px-2 py-0.5 text-[0.6875rem] font-semibold text-teal-800";

const CLASSES_BOUTON = "inline-flex cursor-pointer items-center justify-center rounded-md border px-3 py-2 text-[0.8125rem] font-semibold disabled:cursor-not-allowed disabled:opacity-50";
const CLASSES_BOUTON_PRINCIPAL = CLASSES_BOUTON + " border-transparent bg-teal-700 text-white hover:enabled:bg-teal-800";
const CLASSES_BOUTON_SECONDAIRE = CLASSES_BOUTON + " border-stone-300 bg-white text-stone-900 hover:enabled:bg-stone-50";

const CLASSES_CHAMP = "w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-teal-700 focus:outline-none focus:ring-[3px] focus:ring-teal-700/20";

async function appeler<T>(methode: string, chemin: string, corps?: object): Promise<ReponseApi<T>> {
  const options: { method: string; headers: Record<string, string>; body?: string } = { method: methode, headers: {} };

  if (corps !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(corps);
  }

  let reponse: Response;
  try {
    reponse = await fetch("/api" + chemin, options);
  } catch (erreurReseau) {
    return { ok: false, status: 0, donnees: null, erreur: "Impossible de joindre le serveur." };
  }

  let donnees: T | null = null;
  if (reponse.status !== 204) {
    donnees = await reponse.json().catch(() => null);
  }

  let erreur = null;
  if (!reponse.ok) {
    const contenu = donnees as { erreur?: string } | null;
    erreur = (contenu && contenu.erreur) || "Une erreur est survenue.";
  }

  return { ok: reponse.ok, status: reponse.status, donnees: donnees, erreur: erreur };
}

function sessionExpiree(reponse: ReponseApi<unknown>): boolean {
  if (reponse.status === 401) {
    window.location.replace("/authentification.html");
    return true;
  }

  return false;
}

function afficherMessage(element: HTMLElement, texte: string | null, type: string): void {
  element.textContent = texte || "";
  element.hidden = !texte;
  element.className = CLASSES_MESSAGE[type] || "";
}

function echecRequete(reponse: ReponseApi<unknown>, zoneMessage: HTMLElement): boolean {
  if (sessionExpiree(reponse)) {
    return true;
  }
  if (!reponse.ok) {
    afficherMessage(zoneMessage, reponse.erreur, "erreur");
    return true;
  }
  return false;
}

function creerElement<K extends keyof HTMLElementTagNameMap>(balise: K, classe?: string, texte?: string | null): HTMLElementTagNameMap[K] {
  const element = document.createElement(balise);

  if (classe) {
    element.className = classe;
  }
  if (texte !== undefined && texte !== null) {
    element.textContent = texte;
  }

  return element;
}

function badgeRole(role: string): HTMLSpanElement {
  return creerElement("span", CLASSES_BADGE, LIBELLES_ROLE[role] || role);
}

function formaterDate(valeur: string | null): string {
  if (!valeur) {
    return "";
  }

  return new Date(valeur).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function brancherDeconnexion(bouton: HTMLButtonElement): void {
  bouton.addEventListener("click", async () => {
    bouton.disabled = true;
    await appeler("POST", "/auth/deconnexion");
    window.location.replace("/authentification.html");
  });
}
