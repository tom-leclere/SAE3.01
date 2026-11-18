brancherDeconnexion(document.querySelector("#deconnexion") as HTMLButtonElement);

if (!idTableau || !/^\d+$/.test(idTableau)) {
  window.location.replace("/menu.html");
} else {
  demarrer();
}

async function demarrer(): Promise<void> {
  const reponse = await appeler<Tableau>("GET", `/tableaux/${idTableau}`);
  if (sessionExpiree(reponse)) {
    return;
  }

  (document.querySelector("#chargement") as HTMLElement).hidden = true;

  if (!reponse.ok || !reponse.donnees) {
    (document.querySelector("#erreur-page-texte") as HTMLElement).textContent = reponse.erreur;
    (document.querySelector("#erreur-page") as HTMLElement).hidden = false;
    return;
  }

  afficherTableau(reponse.donnees);
  chargerColonnes();
  chargerMembres();
}

function afficherTableau(tableau: Tableau): void {
  estCreateur = tableau.mon_role === "CREATEUR";
  peutEditer = estCreateur || tableau.mon_role === "EDITEUR";

  afficherNomTableau(tableau.nom);
  (document.querySelector("#mon-role") as HTMLElement).textContent = LIBELLES_ROLE[tableau.mon_role] || tableau.mon_role;
  (document.querySelector("#ajout-liste") as HTMLElement).hidden = !peutEditer;
  afficherParametres();
  (document.querySelector("#contenu") as HTMLElement).hidden = false;
}
