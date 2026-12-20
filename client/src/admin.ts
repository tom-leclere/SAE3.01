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
function creerChamp(type: string, valeur: string, placeholder = ""): HTMLInputElement {
  const champ = creerElement(
    "input",
    "w-full min-w-32 rounded-md border border-stone-300 bg-white px-2 py-1"
  );
  champ.type = type;
  champ.value = valeur;
  champ.placeholder = placeholder;
  return champ;
}

function afficherUtilisateurs(utilisateurs: Admin[]): void {
  listeUtilisateurs.replaceChildren();
  aucunUtilisateur.hidden = utilisateurs.length > 0;

  for (const utilisateur of utilisateurs) {
    const prenom = creerChamp("text", utilisateur.prenom);
    prenom.maxLength = 50;
    prenom.setAttribute("aria-label", "Prénom");

    const nom = creerChamp("text", utilisateur.nom);
    nom.maxLength = 50;
    nom.setAttribute("aria-label", "Nom");

    const email = creerChamp("email", utilisateur.email);
    email.maxLength = 100;
    email.setAttribute("aria-label", "Adresse e-mail");

    const actif = creerElement("input");
    actif.type = "checkbox";
    actif.checked = utilisateur.actif === 1;
    actif.setAttribute("aria-label", "Compte actif");

    const motDePasse = creerChamp("password", "", "Vide = inchangé");
    motDePasse.maxLength = 72;
    motDePasse.autocomplete = "new-password";

    const bouton = creerElement(
      "button",
      "rounded-md bg-teal-700 px-3 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-50",
      "Enregistrer"
    );
    bouton.type = "button";

    bouton.addEventListener("click", async () => {
      bouton.disabled = true;

      const reponse = await appeler(
        "PUT",
        "/admin/utilisateurs/" + utilisateur.id_utilisateur,
        {
          prenom: prenom.value,
          nom: nom.value,
          email: email.value,
          mdp: motDePasse.value,
          actif: actif.checked,
        }
      );

      bouton.disabled = false;

      if (echecRequete(reponse, messageAdmin)) {
        return;
      }

      afficherMessage(messageAdmin, "Compte modifié.", "succes");
      await chargerUtilisateurs();
    });

    const celluleActif = creerElement("td", "p-3");
    celluleActif.append(actif);

    const celluleMotDePasse = creerElement("td", "p-3");
    celluleMotDePasse.append(motDePasse);

    const celluleAction = creerElement("td", "p-3");
    celluleAction.append(bouton);

    const ligne = creerElement("tr", "border-t border-stone-200");
    ligne.append(
      creerElement("td", "p-3", String(utilisateur.id_utilisateur)),
      creerElement("td", "p-3").appendChild(prenom).parentElement!,
      creerElement("td", "p-3").appendChild(nom).parentElement!,
      creerElement("td", "p-3").appendChild(email).parentElement!,
      creerElement("td", "p-3", utilisateur.role),
      celluleActif,
      celluleMotDePasse,
      celluleAction
    );

    listeUtilisateurs.append(ligne);
  }
}
chargerUtilisateurs();