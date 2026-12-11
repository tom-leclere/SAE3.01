const messageAdmin = document.querySelector("#message-admin") as HTMLElement;
const chargementUtilisateurs = document.querySelector("#chargement-utilisateurs") as HTMLElement;
const listeUtilisateurs = document.querySelector("#liste-utilisateurs") as HTMLTableSectionElement;
const aucunUtilisateur = document.querySelector("#aucun-utilisateur") as HTMLElement;

async function chargerUtilisateurs(): Promise<void> {
  const reponse = await appeler<Admin[]>("GET", "/admin/utilisateurs");
  chargementUtilisateurs.hidden = true;

  if (echecRequete(reponse, messageAdmin) || !reponse.donnees) {
    return;
  }

  afficherUtilisateurs(reponse.donnees);
}

function afficherUtilisateurs(utilisateurs: Admin[]): void {
  listeUtilisateurs.replaceChildren();
  aucunUtilisateur.hidden = utilisateurs.length > 0;

  for (const utilisateur of utilisateurs) {
    const ligne = creerElement("tr", "border-t border-stone-200");
    ligne.append(
      creerElement("td", "p-3", String(utilisateur.id_utilisateur)),
      creerElement("td", "p-3", utilisateur.prenom),
      creerElement("td", "p-3", utilisateur.nom),
      creerElement("td", "p-3", utilisateur.email),
      creerElement("td", "p-3", utilisateur.role)
    );
    listeUtilisateurs.append(ligne);
  }
}

chargerUtilisateurs();