interface EtiquetteCarte {
  id_etiquette: number;
  nom: string;
  couleur: string | null;
}

const listeEtiquettes = document.querySelector("#liste-etiquettes") as HTMLElement;
const messageEtiquettes = document.querySelector("#message-etiquettes") as HTMLElement;
const chargementEtiquettes = document.querySelector("#chargement-etiquettes") as HTMLElement;
const aucuneEtiquette = document.querySelector("#aucune-etiquette") as HTMLElement;
const formulaireEtiquette = document.querySelector("#formulaire-etiquette") as HTMLFormElement;
const champEtiquette = document.querySelector("#choix-etiquette") as HTMLSelectElement;
const boutonEtiquette = document.querySelector("#bouton-etiquette") as HTMLButtonElement;
const rechargerEtiquettes = document.querySelector("#recharger-etiquettes") as HTMLButtonElement;
let versionEtiquettes = 0;
let derniereLectureEtiquettes = 0;
let modificationEtiquette = false;

function etiquettesActives(carte: Carte, version: number): boolean {
  return dialogueCarte.open && carteOuverte?.id_carte === carte.id_carte && version === versionEtiquettes;
}

function ouvrirEtiquettes(carte: Carte): void {
  versionEtiquettes++;
  modificationEtiquette = false;
  formulaireEtiquette.hidden = true;
  rechargerEtiquettes.disabled = false;
  chargerEtiquettes(carte, versionEtiquettes);
}

function afficherEtiquettes(etiquettes: EtiquetteCarte[], carte: Carte, version: number): void {
  listeEtiquettes.replaceChildren();
  for (const etiquette of etiquettes) {
    const ligne = creerElement("li", "flex items-center justify-between gap-2 rounded-md bg-stone-50 px-3 py-1");
    const nom = creerElement("span", "flex min-w-0 items-center gap-2 break-all text-sm");
    const couleur = creerElement("span", "size-3 shrink-0 rounded-full bg-stone-300");
    if (etiquette.couleur && /^#[0-9a-fA-F]{6}$/.test(etiquette.couleur)) {
      couleur.style.backgroundColor = etiquette.couleur;
    }
    nom.append(couleur, creerElement("span", "", etiquette.nom));
    ligne.append(nom);
    if (peutEditer) {
      const bouton = creerElement("button", CLASSES_BOUTON_SECONDAIRE, "Retirer");
      bouton.type = "button";
      bouton.setAttribute("aria-label", "Retirer " + etiquette.nom);
      bouton.addEventListener("click", () => modifierEtiquetteCarte(carte, version, "DELETE", etiquette.id_etiquette));
      ligne.append(bouton);
    }
    listeEtiquettes.append(ligne);
  }
  aucuneEtiquette.hidden = etiquettes.length !== 0;
}

async function chargerEtiquettes(carte: Carte, version: number): Promise<void> {
  const lecture = ++derniereLectureEtiquettes;
  listeEtiquettes.replaceChildren();
  aucuneEtiquette.hidden = true;
  formulaireEtiquette.hidden = true;
  chargementEtiquettes.hidden = false;
  afficherMessage(messageEtiquettes, null, "erreur");
  const reponse = await appeler<EtiquetteCarte[]>("GET", `/cartes/${carte.id_carte}/etiquettes`);
  if (!etiquettesActives(carte, version) || lecture !== derniereLectureEtiquettes) {
    return;
  }
  chargementEtiquettes.hidden = true;
  if (echecRequete(reponse, messageEtiquettes) || !reponse.donnees) {
    return;
  }
  afficherEtiquettes(reponse.donnees, carte, version);
  if (!peutEditer) {
    return;
  }
  const catalogue = await appeler<EtiquetteCarte[]>("GET", "/etiquettes");
  if (!etiquettesActives(carte, version) || lecture !== derniereLectureEtiquettes) {
    return;
  }
  if (echecRequete(catalogue, messageEtiquettes) || !catalogue.donnees) {
    return;
  }
  champEtiquette.replaceChildren();
  const ids = reponse.donnees.map(etiquette => etiquette.id_etiquette);
  for (const etiquette of catalogue.donnees) {
    if (!ids.includes(etiquette.id_etiquette)) {
      const option = creerElement("option", "", etiquette.nom);
      option.value = String(etiquette.id_etiquette);
      champEtiquette.append(option);
    }
  }
  champEtiquette.disabled = champEtiquette.options.length === 0;
  boutonEtiquette.disabled = champEtiquette.disabled;
  if (champEtiquette.disabled) {
    const option = creerElement("option", "", "Aucune étiquette disponible");
    option.value = "";
    champEtiquette.append(option);
  }
  formulaireEtiquette.hidden = false;
}

async function modifierEtiquetteCarte(carte: Carte, version: number, methode: "POST" | "DELETE", id: number): Promise<void> {
  if (!peutEditer || modificationEtiquette || !etiquettesActives(carte, version)) {
    return;
  }
  modificationEtiquette = true;
  derniereLectureEtiquettes++;
  const boutons = listeEtiquettes.querySelectorAll("button");
  boutons.forEach(bouton => bouton.disabled = true);
  boutonEtiquette.disabled = true;
  champEtiquette.disabled = true;
  rechargerEtiquettes.disabled = true;
  afficherMessage(messageEtiquettes, null, "erreur");
  const chemin = `/cartes/${carte.id_carte}/etiquettes`;
  const reponse = methode === "POST"
    ? await appeler("POST", chemin, { id_etiquette: id })
    : await appeler("DELETE", chemin + "/" + id);

  if (!etiquettesActives(carte, version)) {
    if (reponse.ok && dialogueCarte.open && carteOuverte?.id_carte === carte.id_carte && !modificationEtiquette) {
      chargerEtiquettes(carteOuverte, versionEtiquettes);
    }
    return;
  }
  modificationEtiquette = false;
  rechargerEtiquettes.disabled = false;
  if (echecRequete(reponse, messageEtiquettes)) {
    boutons.forEach(bouton => bouton.disabled = false);
    champEtiquette.disabled = champEtiquette.options.length === 0 || !champEtiquette.value;
    boutonEtiquette.disabled = champEtiquette.disabled;
    return;
  }
  chargerEtiquettes(carte, version);
}

rechargerEtiquettes.addEventListener("click", () => {
  if (carteOuverte && !modificationEtiquette) {
    chargerEtiquettes(carteOuverte, versionEtiquettes);
  }
});

formulaireEtiquette.addEventListener("submit", evenement => {
  evenement.preventDefault();
  const id = Number(champEtiquette.value);
  if (carteOuverte && Number.isSafeInteger(id) && id > 0) {
    modifierEtiquetteCarte(carteOuverte, versionEtiquettes, "POST", id);
  }
});
