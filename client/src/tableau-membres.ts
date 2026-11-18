const messageMembres = document.querySelector("#message-membres") as HTMLElement;
const listeMembres = document.querySelector("#liste-membres") as HTMLElement;
const formulaireInvitation = document.querySelector("#formulaire-invitation") as HTMLFormElement;
const messageInvitation = document.querySelector("#message-invitation") as HTMLElement;

async function chargerMembres(): Promise<void> {
  const reponse = await appeler<Membre[]>("GET", `/tableaux/${idTableau}/membres`);
  (document.querySelector("#chargement-membres") as HTMLElement).hidden = true;
  if (!echecRequete(reponse, messageMembres) && reponse.donnees) {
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

  ligne.append(infos, badgeRole(membre.role_membre));
  return ligne;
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
