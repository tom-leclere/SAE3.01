const formulaireCreation = document.querySelector("#formulaire-creation") as HTMLFormElement;
const messageCreation = document.querySelector("#message-creation") as HTMLElement;
const messageListe = document.querySelector("#message-liste") as HTMLElement;
const listeTableaux = document.querySelector("#liste-tableaux") as HTMLElement;
const lienAdministration = document.querySelector("#bouton-administration") as HTMLAnchorElement;
const messageAdminMenu = document.querySelector("#message-admin-menu") as HTMLElement;

brancherDeconnexion(document.querySelector("#deconnexion") as HTMLButtonElement);

async function afficherBoutonAdministration(): Promise<void>{
    const reponse = await appeler<Tableau[]>("GET", "/admin/acces");

    if(reponse.status === 403){ 
      return;
    }
    if(echecRequete(reponse , messageAdminMenu)){
      return;
    }
    lienAdministration.hidden = false; 
}
afficherBoutonAdministration();

async function chargerTableaux(): Promise<void> {
  const reponse = await appeler<Tableau[]>("GET", "/tableaux");
  (document.querySelector("#chargement") as HTMLElement).hidden = true;

  if (echecRequete(reponse, messageListe) || !reponse.donnees) {
    return;
  }

  afficherTableaux(reponse.donnees);
}

function afficherTableaux(tableaux: Tableau[]): void {
  listeTableaux.replaceChildren();
  listeTableaux.hidden = tableaux.length === 0;
  (document.querySelector("#aucun-tableau") as HTMLElement).hidden = tableaux.length > 0;

  for (const tableau of tableaux) {
    listeTableaux.append(creerTuile(tableau));
  }
}

function creerTuile(tableau: Tableau): HTMLLIElement {
  const lien = creerElement("a", "flex min-h-[5.5rem] flex-col rounded-xl bg-teal-700 px-4 py-3 text-white no-underline hover:bg-teal-800");
  lien.href = `/tableau.html?id=${tableau.id_tableau}`;
  lien.append(creerElement("h3", "break-words text-base font-bold", tableau.nom));

  if (tableau.description) {
    lien.append(creerElement("p", "mt-1 line-clamp-2 break-words text-sm text-teal-100", tableau.description));
  }

  const pied = creerElement("div", "mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-teal-100");
  pied.append(badgeRole(tableau.mon_role), creerElement("span", "", "Créé le " + formaterDate(tableau.date_creation)));
  lien.append(pied);

  const ligne = creerElement("li", "");
  ligne.append(lien);
  return ligne;
}

formulaireCreation.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();

  const bouton = formulaireCreation.querySelector("button[type='submit']") as HTMLButtonElement;
  const donnees = new FormData(formulaireCreation);

  bouton.disabled = true;
  const reponse = await appeler("POST", "/tableaux", {
    nom: donnees.get("nom"),
    description: donnees.get("description"),
  });
  bouton.disabled = false;

  if (!echecRequete(reponse, messageCreation)) {
    formulaireCreation.reset();
    afficherMessage(messageCreation, "Tableau créé.", "succes");
    chargerTableaux();
  }
});

chargerTableaux();
