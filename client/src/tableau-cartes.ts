const dialogueCarte = document.querySelector("#dialogue-carte") as HTMLDialogElement;
const formulaireCarte = document.querySelector("#formulaire-carte") as HTMLFormElement;
const messageCarte = document.querySelector("#message-carte") as HTMLElement;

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
  article.append(creerElement("p", "break-words font-medium text-stone-900", carte.titre));
  if (carte.echeance) {
    article.append(creerElement("p", "mt-1 text-xs text-stone-500", "Échéance : " + formaterDate(carte.echeance)));
  }
  article.addEventListener("click", () => ouvrirDialogueCarte(carte));
  return article;
}

function ouvrirDialogueCarte(carte: Carte): void {
  carteOuverte = carte;
  const champTitre = document.querySelector("#carte-titre") as HTMLInputElement;
  const champDescription = document.querySelector("#carte-description") as HTMLTextAreaElement;
  const champEcheance = document.querySelector("#carte-echeance") as HTMLInputElement;
  const champColonne = document.querySelector("#carte-colonne") as HTMLSelectElement;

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
  ouvrirCommentaires(carte);
  ouvrirEtiquettes(carte);
  messageCarte.hidden = true;
  dialogueCarte.showModal();
}

(document.querySelector("#fermer-carte") as HTMLButtonElement).addEventListener("click", () => dialogueCarte.close());

formulaireCarte.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();
  const carte = carteOuverte;
  if (!carte) {
    return;
  }
  const bouton = document.querySelector("#bouton-enregistrer-carte") as HTMLButtonElement;
  const nouvelleColonne = Number((document.querySelector("#carte-colonne") as HTMLSelectElement).value);

  bouton.disabled = true;
  const reponse = await appeler("PUT", `/cartes/${carte.id_carte}`, {
    titre: (document.querySelector("#carte-titre") as HTMLInputElement).value,
    description: (document.querySelector("#carte-description") as HTMLTextAreaElement).value,
    echeance: (document.querySelector("#carte-echeance") as HTMLInputElement).value,
  });
  if (echecRequete(reponse, messageCarte)) {
    bouton.disabled = false;
    return;
  }
  if (nouvelleColonne !== carte.id_colonne) {
    const deplacement = await appeler("PUT", `/cartes/${carte.id_carte}/deplacement`, { id_colonne: nouvelleColonne });
    if (!deplacement.ok) {
      bouton.disabled = false;
      if (sessionExpiree(deplacement)) {
        return;
      }
      dialogueCarte.close();
      afficherMessage(messageTableau, "Carte enregistrée, déplacement non confirmé. " + (deplacement.erreur || ""), "erreur");
      chargerColonnes();
      return;
    }
  }
  bouton.disabled = false;
  afficherMessage(messageTableau, null, "erreur");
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
