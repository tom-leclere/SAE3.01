const dialogueCarte = document.querySelector("#dialogue-carte") as HTMLDialogElement;
const formulaireCarte = document.querySelector("#formulaire-carte") as HTMLFormElement;
const messageCarte = document.querySelector("#message-carte") as HTMLElement;
const champRechercheCarte = document.querySelector("#recherche-carte") as HTMLInputElement;
const messageAucunResultat = document.querySelector("#aucun-resultat-recherche") as HTMLElement;

function creerZoneCartes(colonne: Colonne): HTMLElement {
  const zone = creerElement("div", "flex min-h-0 flex-col gap-2 overflow-y-auto px-0.5");
  for (const carte of colonne.cartes) {
    zone.append(creerCarte(carte));
  }

  return zone;
}

function creerFormulaireCarte(colonne: Colonne): HTMLElement {
  const pied = creerElement("div", "pt-2");
  const boutonOuvrir = creerElement("button", "w-full cursor-pointer rounded-md border-0 bg-transparent px-2 py-2 text-left text-[0.8125rem] text-stone-600 hover:bg-stone-900/5", "+ Ajouter une carte");
  boutonOuvrir.type = "button";

  const formulaire = creerElement("form", "flex flex-col gap-2 [&[hidden]]:hidden");
  formulaire.hidden = true;
  const champ = creerElement("textarea", CLASSES_CHAMP + " py-2");
  champ.rows = 2;
  champ.maxLength = 100;
  champ.placeholder = "Titre de la carte";
  const boutonValider = creerElement("button", CLASSES_BOUTON_PRINCIPAL, "Ajouter la carte");
  boutonValider.type = "submit";
  const boutonAnnuler = creerElement("button", CLASSES_BOUTON_SECONDAIRE, "Annuler");
  boutonAnnuler.type = "button";
  const actions = creerElement("div", "flex items-center gap-2");
  actions.append(boutonValider, boutonAnnuler);
  formulaire.append(champ, actions);
  pied.append(boutonOuvrir, formulaire);

  boutonOuvrir.addEventListener("click", () => {
    boutonOuvrir.hidden = true;
    formulaire.hidden = false;
    champ.focus();
  });
  boutonAnnuler.addEventListener("click", () => {
    champ.value = "";
    formulaire.hidden = true;
    boutonOuvrir.hidden = false;
  });
  formulaire.addEventListener("submit", (evenement) => {
    evenement.preventDefault();
    ajouterCarte(colonne, champ.value.trim(), boutonValider);
  });

  return pied;
}

async function ajouterCarte(colonne: Colonne, titre: string, bouton: HTMLButtonElement): Promise<void> {
  if (!titre) {
    return;
  }

  bouton.disabled = true;
  const reponse = await appeler("POST", `/colonnes/${colonne.id_colonne}/cartes`, { titre: titre });
  bouton.disabled = false;

  if (!echecRequete(reponse, messageTableau)) {
    chargerColonnes();
  }
}

function creerCarte(carte: Carte): HTMLElement {
  const article = creerElement("article", "cursor-pointer rounded-md bg-white px-3 py-2 text-[0.8125rem] shadow-sm hover:shadow-md");
  article.dataset.titreRecherche = normaliserRecherche(carte.titre);
  const caseFaite = creerElement("input", "mt-0.5 h-4 w-4 shrink-0 accent-teal-700");
caseFaite.type = "checkbox";
caseFaite.checked = carte.fait;
caseFaite.disabled = !peutEditer;
caseFaite.setAttribute("aria-label", `Marquer « ${carte.titre} » comme faite`);
caseFaite.addEventListener("click", (evenement) => evenement.stopPropagation());

const titre = creerElement(
  "p",
  carte.fait
    ? "break-words font-medium text-stone-500 line-through"
    : "break-words font-medium text-stone-900",
  carte.titre
);
article.append(caseFaite, titre);

if (carte.assigne_prenom && carte.assigne_nom) {
  article.append(
    creerElement(
      "p",
      "mt-1 text-xs text-stone-500",
      ` ${carte.assigne_prenom} ${carte.assigne_nom}`
    )
  );
}
  article.addEventListener("click", () => ouvrirDialogueCarte(carte));
  caseFaite.addEventListener("change", () => modifierEtatCarte(carte, caseFaite));
  return article;
}

async function modifierEtatCarte(carte: Carte, caseFaite: HTMLInputElement): Promise<void> {
  const etatPrecedent = carte.fait;
  const fait = caseFaite.checked;
  caseFaite.disabled = true;

  const reponse = await appeler("PUT", `/cartes/${carte.id_carte}/etat`, { fait });
  caseFaite.disabled = !peutEditer;

  if (echecRequete(reponse, messageTableau)) {
    caseFaite.checked = etatPrecedent;
    return;
  }

  carte.fait = fait;
  chargerColonnes();
}

function ouvrirDialogueCarte(carte: Carte): void {
  carteOuverte = carte;
  const champTitre = document.querySelector("#carte-titre") as HTMLInputElement;
  const champDescription = document.querySelector("#carte-description") as HTMLTextAreaElement;
  const champEcheance = document.querySelector("#carte-echeance") as HTMLInputElement;
  const champColonne = document.querySelector("#carte-colonne") as HTMLSelectElement;
  const champAssignee = document.querySelector("#carte-assignee") as HTMLSelectElement;

  champTitre.value = carte.titre;
  champDescription.value = carte.description || "";
  champEcheance.value = carte.echeance || "";
  champColonne.replaceChildren();
  for (const colonne of colonnes) {
    const option = creerElement("option", "", colonne.nom);
    option.value = String(colonne.id_colonne);
    option.selected = colonne.id_colonne === carte.id_colonne;
    champColonne.append(option);
  }

  champTitre.disabled = !peutEditer;
  champDescription.disabled = !peutEditer;
  champEcheance.disabled = !peutEditer;
  champColonne.disabled = !peutEditer;
  (document.querySelector("#bouton-enregistrer-carte") as HTMLButtonElement).hidden = !peutEditer;
  (document.querySelector("#bouton-supprimer-carte") as HTMLButtonElement).hidden = !peutEditer;
  messageCarte.hidden = true;
  dialogueCarte.showModal();

  champAssignee.replaceChildren();

  const optionVide = creerElement("option", "", "Non assignée");
  optionVide.value = "";
  champAssignee.append(optionVide);

  for (const membre of membresTableau) {
   const option = creerElement("option", "", `${membre.prenom} ${membre.nom}`);
   option.value = String(membre.id_utilisateur);
   option.selected = membre.id_utilisateur === carte.id_utilisateur;
   champAssignee.append(option);
  }

  champAssignee.value = carte.id_utilisateur === null ? "" : String(carte.id_utilisateur);
  champAssignee.disabled = !peutEditer;

}

(document.querySelector("#fermer-carte") as HTMLButtonElement).addEventListener("click", () => dialogueCarte.close());

formulaireCarte.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();
  const carte = carteOuverte;
  if (!carte) {
    return;
  }
  const champAssignee = document.querySelector("#carte-assignee") as HTMLSelectElement;
  const bouton = document.querySelector("#bouton-enregistrer-carte") as HTMLButtonElement;
  const nouvelleColonne = Number((document.querySelector("#carte-colonne") as HTMLSelectElement).value);

  bouton.disabled = true;
  const reponse = await appeler("PUT", `/cartes/${carte.id_carte}`, {
    titre: (document.querySelector("#carte-titre") as HTMLInputElement).value,
    description: (document.querySelector("#carte-description") as HTMLTextAreaElement).value,
    echeance: (document.querySelector("#carte-echeance") as HTMLInputElement).value,
    id_utilisateur: champAssignee.value ? Number(champAssignee.value) : null,
  });
  bouton.disabled = false;

  if (echecRequete(reponse, messageCarte)) {
    return;
  }
  if (nouvelleColonne !== carte.id_colonne) {
    await appeler("PUT", `/cartes/${carte.id_carte}/deplacement`, { id_colonne: nouvelleColonne });
  }
  dialogueCarte.close();
  chargerColonnes();
});

(document.querySelector("#bouton-supprimer-carte") as HTMLButtonElement).addEventListener("click", async () => {
  const carte = carteOuverte;
  if (!carte) {
    return;
  }
  if (!window.confirm(`Supprimer la carte « ${carte.titre} » ?`)) {
    return;
  }
  const reponse = await appeler("DELETE", `/cartes/${carte.id_carte}`);
  if (echecRequete(reponse, messageCarte)) {
    return;
  }
  dialogueCarte.close();
  chargerColonnes();
});

function normaliserRecherche(texte : string) : string {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "") .toLocaleLowerCase("fr").trim();
}

function filtrerCartes(recherche : string): void {
  const normal = normaliserRecherche(recherche); 
  const cartes = document.querySelectorAll<HTMLElement>("#zone-colonnes article");
  let nbVisible = 0;

  for(const carte of cartes){
    const titre = carte.dataset.titreRecherche || ""; 
    const correspond = titre.includes(normal);
      carte.hidden = !correspond; 
      if(correspond){
        nbVisible ++; 
      }
  }

messageAucunResultat.hidden = normal === ""   || nbVisible > 0; 
}

champRechercheCarte.addEventListener("input", () => {
  filtrerCartes(champRechercheCarte.value);
});