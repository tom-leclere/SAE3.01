const formulaireInscription = document.querySelector("#formulaire-inscription") as HTMLFormElement;
const messageInscription = document.querySelector("#message") as HTMLElement;

formulaireInscription.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();

  const bouton = formulaireInscription.querySelector("button[type='submit']") as HTMLButtonElement;
  const donnees = new FormData(formulaireInscription);

  bouton.disabled = true;
  const reponse = await appeler("POST", "/auth/inscription", {
    email: donnees.get("email"),
    mdp: donnees.get("mdp"),
    nom: donnees.get("nom"),
    prenom: donnees.get("prenom"),
  });
  bouton.disabled = false;

  if (reponse.ok) {
    window.location.href = "/menu.html";
    return;
  }

  afficherMessage(messageInscription, reponse.erreur, "erreur");
});
