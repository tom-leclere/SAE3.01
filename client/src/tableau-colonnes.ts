const formulaireColonne = document.querySelector("#formulaire-colonne") as HTMLFormElement;
const ouvrirAjoutListe = document.querySelector("#ouvrir-ajout-liste") as HTMLButtonElement;

const CLASSES_TITRE_LISTE = "min-w-0 px-1 py-1 text-sm font-semibold text-stone-900 [overflow-wrap:anywhere]";

async function chargerColonnes(): Promise<void> {
  const reponse = await appeler<Colonne[]>("GET", `/tableaux/${idTableau}/colonnes`);
  if (echecRequete(reponse, messageTableau) || !reponse.donnees) {
    return;
  }
  colonnes = reponse.donnees;
  afficherColonnes();
}

function afficherColonnes(): void {
  const zone = document.querySelector("#zone-colonnes") as HTMLElement;
  zone.replaceChildren();
  for (const colonne of colonnes) {
    zone.append(creerListe(colonne));
  }
}

function creerListe(colonne: Colonne): HTMLElement {
  const liste = creerElement("section", "flex max-h-full w-64 shrink-0 flex-col rounded-xl bg-stone-200 p-2");

  const entete = creerElement("div", "flex items-center justify-between gap-2 px-1 pt-1 pb-2");
  entete.append(creerElement("h2", CLASSES_TITRE_LISTE, colonne.nom));
  liste.append(entete);
  if (peutEditer) {
    const boutonRenommer = creerElement("button", "cursor-pointer rounded-md bg-transparent px-1 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-700/10 disabled:opacity-50", "Renommer");
    boutonRenommer.type = "button";
    const boutonSupprimer = creerElement("button", "cursor-pointer rounded-md bg-transparent px-1 py-1 text-xs font-semibold text-red-700 hover:bg-red-50", "Supprimer");
    boutonSupprimer.type = "button";
    boutonSupprimer.addEventListener("click", () => supprimerColonne(colonne));
    const actions = creerElement("div", "flex shrink-0 items-center gap-1");
    actions.append(boutonRenommer, boutonSupprimer);
    entete.append(actions);
    liste.append(creerFormulaireRenommage(colonne, boutonRenommer));
  }

  liste.append(creerZoneCartes(colonne));
  if (peutEditer) {
    liste.append(creerFormulaireCarte(colonne));
  }
  return liste;
}

function creerFormulaireRenommage(colonne: Colonne, boutonRenommer: HTMLButtonElement): HTMLFormElement {
  const formulaire = creerElement("form", "mb-2 flex flex-col gap-2 px-1 [&[hidden]]:hidden");
  formulaire.hidden = true;
  const champ = creerElement("input", CLASSES_CHAMP + " py-2");
  champ.type = "text";
  champ.maxLength = 50;
  champ.required = true;
  champ.setAttribute("aria-label", "Nouveau nom de la liste");
  const boutonValider = creerElement("button", CLASSES_BOUTON_PRINCIPAL, "Enregistrer");
  boutonValider.type = "submit";
  const boutonAnnuler = creerElement("button", CLASSES_BOUTON_SECONDAIRE, "Annuler");
  boutonAnnuler.type = "button";
  const actions = creerElement("div", "flex flex-wrap gap-2");
  actions.append(boutonValider, boutonAnnuler);
  formulaire.append(champ, actions);

  boutonRenommer.addEventListener("click", () => {
    champ.value = colonne.nom;
    formulaire.hidden = false;
    boutonRenommer.disabled = true;
    champ.focus();
    champ.select();
  });
  boutonAnnuler.addEventListener("click", () => {
    formulaire.hidden = true;
    boutonRenommer.disabled = false;
  });
  formulaire.addEventListener("submit", async (evenement) => {
    evenement.preventDefault();
    const nom = champ.value.trim();
    if (!nom || nom.length > 50) {
      afficherMessage(messageTableau, "Le nom de la colonne est requis (50 caractères maximum).", "erreur");
      return;
    }

    champ.disabled = true;
    boutonValider.disabled = true;
    boutonAnnuler.disabled = true;
    const reponse = await appeler("PUT", `/colonnes/${colonne.id_colonne}`, { nom });

    champ.disabled = false;
    boutonValider.disabled = false;
    boutonAnnuler.disabled = false;
    if (!echecRequete(reponse, messageTableau)) {
      afficherMessage(messageTableau, null, "erreur");
      chargerColonnes();
    }
  });

  return formulaire;
}

async function supprimerColonne(colonne: Colonne): Promise<void> {
  if (!window.confirm(`Supprimer la liste « ${colonne.nom} » et toutes ses cartes ?`)) {
    return;
  }
  const reponse = await appeler("DELETE", `/colonnes/${colonne.id_colonne}`);
  if (!echecRequete(reponse, messageTableau)) {
    chargerColonnes();
  }
}

function fermerAjoutListe(): void {
  formulaireColonne.reset();
  formulaireColonne.hidden = true;
  ouvrirAjoutListe.hidden = false;
}

ouvrirAjoutListe.addEventListener("click", () => {
  ouvrirAjoutListe.hidden = true;
  formulaireColonne.hidden = false;
  (document.querySelector("#nom-colonne") as HTMLInputElement).focus();
});

(document.querySelector("#annuler-ajout-liste") as HTMLButtonElement).addEventListener("click", fermerAjoutListe);

formulaireColonne.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();
  const nom = (document.querySelector("#nom-colonne") as HTMLInputElement).value.trim();
  if (!nom) {
    return;
  }
  const reponse = await appeler("POST", `/tableaux/${idTableau}/colonnes`, { nom: nom });
  if (!echecRequete(reponse, messageTableau)) {
    fermerAjoutListe();
    chargerColonnes();
  }
});
