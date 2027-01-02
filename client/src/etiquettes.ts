interface EtiquetteCatalogue {
  id_etiquette: number;
  nom: string;
  couleur: string | null;
}

const formulaireCatalogue = document.querySelector("#formulaire-catalogue") as HTMLFormElement;
const champNomEtiquette = document.querySelector("#nom-etiquette") as HTMLInputElement;
const champCouleurEtiquette = document.querySelector("#couleur-etiquette") as HTMLInputElement;
const messageCatalogue = document.querySelector("#message-catalogue") as HTMLElement;
const listeCatalogue = document.querySelector("#liste-catalogue") as HTMLElement;
const titreFormulaireEtiquette = document.querySelector("#titre-formulaire-etiquette") as HTMLElement;
const enregistrerEtiquette = document.querySelector("#enregistrer-etiquette") as HTMLButtonElement;
const annulerEtiquette = document.querySelector("#annuler-etiquette") as HTMLButtonElement;
const actualiserCatalogue = document.querySelector("#actualiser-catalogue") as HTMLButtonElement;
let etiquetteModifiee: number | null = null;
let catalogueOccupe = false;

brancherDeconnexion(document.querySelector("#deconnexion") as HTMLButtonElement);

function bloquerCatalogue(bloquer: boolean): void {
  catalogueOccupe = bloquer;
  champNomEtiquette.disabled = bloquer;
  champCouleurEtiquette.disabled = bloquer;
  enregistrerEtiquette.disabled = bloquer;
  annulerEtiquette.disabled = bloquer;
  actualiserCatalogue.disabled = bloquer;
  listeCatalogue.querySelectorAll("button").forEach(bouton => bouton.disabled = bloquer);
}

function reinitialiserCatalogue(): void {
  etiquetteModifiee = null;
  formulaireCatalogue.reset();
  titreFormulaireEtiquette.textContent = "Créer une étiquette";
  enregistrerEtiquette.textContent = "Créer";
  annulerEtiquette.hidden = true;
}

function ouvrirModificationEtiquette(etiquette: EtiquetteCatalogue): void {
  etiquetteModifiee = etiquette.id_etiquette;
  champNomEtiquette.value = etiquette.nom;
  champCouleurEtiquette.value = etiquette.couleur || "";
  titreFormulaireEtiquette.textContent = "Modifier une étiquette";
  enregistrerEtiquette.textContent = "Enregistrer";
  annulerEtiquette.hidden = false;
  afficherMessage(messageCatalogue, null, "erreur");
  champNomEtiquette.focus();
}

async function chargerCatalogue(): Promise<void> {
  bloquerCatalogue(true);
  const chargement = document.querySelector("#chargement-catalogue") as HTMLElement;
  chargement.hidden = false;
  const reponse = await appeler<EtiquetteCatalogue[]>("GET", "/etiquettes");
  chargement.hidden = true;
  if (!echecRequete(reponse, messageCatalogue) && reponse.donnees) {
    listeCatalogue.replaceChildren();
    for (const etiquette of reponse.donnees) {
      const ligne = creerElement("li", "flex flex-wrap items-center justify-between gap-3 py-3");
      const nom = creerElement("span", "flex min-w-0 items-center gap-2 break-all text-sm");
      const couleur = creerElement("span", "size-4 shrink-0 rounded-full bg-stone-300");
      if (etiquette.couleur && /^#[0-9a-fA-F]{6}$/.test(etiquette.couleur)) {
        couleur.style.backgroundColor = etiquette.couleur;
      }
      nom.append(couleur, creerElement("span", "", etiquette.nom));
      const actions = creerElement("div", "flex gap-2");
      const modifier = creerElement("button", CLASSES_BOUTON_SECONDAIRE, "Modifier");
      modifier.type = "button";
      modifier.setAttribute("aria-label", "Modifier " + etiquette.nom);
      modifier.addEventListener("click", () => ouvrirModificationEtiquette(etiquette));
      const supprimer = creerElement("button", CLASSES_BOUTON_SECONDAIRE, "Supprimer");
      supprimer.type = "button";
      supprimer.setAttribute("aria-label", "Supprimer " + etiquette.nom);
      supprimer.addEventListener("click", () => supprimerDuCatalogue(etiquette));
      actions.append(modifier, supprimer);
      ligne.append(nom, actions);
      listeCatalogue.append(ligne);
    }
    (document.querySelector("#catalogue-vide") as HTMLElement).hidden = reponse.donnees.length > 0;
  }
  bloquerCatalogue(false);
}

async function supprimerDuCatalogue(etiquette: EtiquetteCatalogue): Promise<void> {
  if (catalogueOccupe || !window.confirm(`Supprimer « ${etiquette.nom} » de toutes les cartes ? Les cartes seront conservées.`)) {
    return;
  }
  bloquerCatalogue(true);
  afficherMessage(messageCatalogue, null, "erreur");
  const reponse = await appeler("DELETE", `/etiquettes/${etiquette.id_etiquette}`);
  if (echecRequete(reponse, messageCatalogue)) {
    bloquerCatalogue(false);
    return;
  }
  if (etiquetteModifiee === etiquette.id_etiquette) {
    reinitialiserCatalogue();
  }
  afficherMessage(messageCatalogue, "Étiquette supprimée.", "succes");
  await chargerCatalogue();
}

formulaireCatalogue.addEventListener("submit", async evenement => {
  evenement.preventDefault();
  if (catalogueOccupe) {
    return;
  }
  const nom = champNomEtiquette.value.trim();
  const couleur = champCouleurEtiquette.value.trim();
  if (!nom || nom.length > 50 || (couleur && !/^#[0-9a-fA-F]{6}$/.test(couleur))) {
    afficherMessage(messageCatalogue, "Nom requis et couleur au format #RRGGBB.", "erreur");
    return;
  }
  bloquerCatalogue(true);
  afficherMessage(messageCatalogue, null, "erreur");
  const reponse = etiquetteModifiee === null
    ? await appeler("POST", "/etiquettes", { nom, couleur: couleur || null })
    : await appeler("PUT", `/etiquettes/${etiquetteModifiee}`, { nom, couleur: couleur || null });
  if (echecRequete(reponse, messageCatalogue)) {
    bloquerCatalogue(false);
    return;
  }
  reinitialiserCatalogue();
  afficherMessage(messageCatalogue, "Étiquette enregistrée.", "succes");
  await chargerCatalogue();
});

annulerEtiquette.addEventListener("click", () => {
  reinitialiserCatalogue();
  afficherMessage(messageCatalogue, null, "erreur");
});
actualiserCatalogue.addEventListener("click", () => {
  afficherMessage(messageCatalogue, null, "erreur");
  chargerCatalogue();
});

chargerCatalogue();
