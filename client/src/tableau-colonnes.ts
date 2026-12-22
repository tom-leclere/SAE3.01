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
  filtrerCartes((document.querySelector("#recherche-carte") as HTMLInputElement).value);
}

function creerListe(colonne: Colonne): HTMLElement {
  const liste = creerElement("section", "flex max-h-full w-64 shrink-0 flex-col rounded-xl bg-stone-200 p-2");

  const entete = creerElement("div", "flex items-center justify-between gap-2 px-1 pt-1 pb-2");
  entete.append(creerElement("h2", CLASSES_TITRE_LISTE, colonne.nom));
  if (peutEditer) {
    const boutonSupprimer = creerElement("button", "cursor-pointer rounded-md bg-transparent px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50", "Supprimer");
    boutonSupprimer.type = "button";
    boutonSupprimer.addEventListener("click", () => supprimerColonne(colonne));
    entete.append(boutonSupprimer);
  }

  liste.append(entete, creerZoneCartes(colonne));
  if (peutEditer) {
    liste.append(creerFormulaireCarte(colonne));
  }
  return liste;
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
