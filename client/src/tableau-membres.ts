const messageMembres = document.querySelector("#message-membres") as HTMLElement;
const listeMembres = document.querySelector("#liste-membres") as HTMLElement;
const formulaireInvitation = document.querySelector("#formulaire-invitation") as HTMLFormElement;
const messageInvitation = document.querySelector("#message-invitation") as HTMLElement;

async function chargerMembres(): Promise<void> {
  const reponse = await appeler<Membre[]>("GET", `/tableaux/${idTableau}/membres`);
  (document.querySelector("#chargement-membres") as HTMLElement).hidden = true;
  if (!echecRequete(reponse, messageMembres) && reponse.donnees) {
    membresTableau = reponse.donnees;
    afficherMembres(reponse.donnees);
  }
}

function afficherMembres(membres: Membre[]): void {
  listeMembres.replaceChildren();
  listeMembres.hidden = membres.length === 0;
  (document.querySelector("#aucun-membre") as HTMLElement).hidden = membres.length > 0;
  for (const membre of membres) {
    listeMembres.append(creerLigneMembre(membre));
  }
}

function creerLigneMembre(membre: Membre): HTMLLIElement {
  const ligne = creerElement("li", "flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between");
  const infos = creerElement("div", "min-w-0");
  infos.append(
    creerElement("p", "break-words font-semibold", `${membre.prenom} ${membre.nom}`),
    creerElement("p", "break-all text-sm text-stone-600", membre.email),
    creerElement("p", "text-xs text-stone-500", "Membre depuis le " + formaterDate(membre.date_adhesion))
  );

  if (!estCreateur || membre.role_membre === "CREATEUR") {
  ligne.append(infos, badgeRole(membre.role_membre));
  return ligne;
}

const actions = creerElement("div", "flex items-center gap-2");
const choixRole = creerElement("select", "rounded-md border border-stone-300 bg-white px-2 py-1 text-sm");
choixRole.setAttribute("aria-label", `Rôle de ${membre.prenom} ${membre.nom}`);

for (const [valeur, libelle] of [["LECTEUR", "Lecteur"], ["EDITEUR", "Éditeur"]]) {
  const option = creerElement("option", "", libelle);
  option.value = valeur;
  option.selected = membre.role_membre === valeur;
  choixRole.append(option);
}

choixRole.addEventListener("change", () => modifierRoleMembreDesign(membre, choixRole));

const boutonRetirer = creerElement("button", "cursor-pointer rounded-md border border-red-200 px-2 py-1 text-sm text-red-700 hover:bg-red-50", "Retirer");
boutonRetirer.type = "button";
boutonRetirer.addEventListener("click", () => retirerMembreDesign(membre, boutonRetirer));

actions.append(choixRole, boutonRetirer);
ligne.append(infos, actions);
return ligne;
}

async function modifierRoleMembreDesign(membre: Membre, choixRole: HTMLSelectElement): Promise<void> {
  const ancienRole = membre.role_membre;
  choixRole.disabled = true;

  const reponse = await appeler(
    "PUT",
    `/tableaux/${idTableau}/membres/${membre.id_utilisateur}`,
    { role: choixRole.value }
  );

  if (echecRequete(reponse, messageMembres)) {
    choixRole.value = ancienRole;
    choixRole.disabled = false;
    return;
  }

  afficherMessage(messageMembres, "Rôle du membre modifié.", "succes");
  await chargerMembres();
}

async function retirerMembreDesign(membre: Membre, bouton: HTMLButtonElement): Promise<void> {
  if (!window.confirm(`Retirer ${membre.prenom} ${membre.nom} de ce tableau ?`)) {
    return;
  }
  

  bouton.disabled = true;
  const reponse = await appeler(
    "DELETE",
    `/tableaux/${idTableau}/membres/${membre.id_utilisateur}`
  );

  if (echecRequete(reponse, messageMembres)) {
    bouton.disabled = false;
    return;
  }

  afficherMessage(messageMembres, "Membre retiré du tableau.", "succes");
  await chargerMembres();
}

formulaireInvitation.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();
  const bouton = formulaireInvitation.querySelector("button[type='submit']") as HTMLButtonElement;
  const donnees = new FormData(formulaireInvitation);
  bouton.disabled = true;
  const reponse = await appeler("POST", `/tableaux/${idTableau}/membres`, {
    email: donnees.get("email"),
    role: donnees.get("role"),
  });
  bouton.disabled = false;

  if (!echecRequete(reponse, messageInvitation)) {
    formulaireInvitation.reset();
    afficherMessage(messageInvitation, "Membre ajouté.", "succes");
    chargerMembres();
  }
});
