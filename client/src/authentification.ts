const formulaireConnexion = document.querySelector("#formulaire-connexion") as HTMLFormElement;
const messageConnexion = document.querySelector("#message") as HTMLElement;

formulaireConnexion.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();

  const bouton = formulaireConnexion.querySelector("button[type='submit']") as HTMLButtonElement;
  const donnees = new FormData(formulaireConnexion);

  bouton.disabled = true;
  const reponse = await appeler("POST", "/auth/connexion", {
    email: donnees.get("email"),
    mdp: donnees.get("mdp"),
  });
  bouton.disabled = false;

  if (reponse.ok) {
    window.location.href = "/menu.html";
    return;
  }

  afficherMessage(messageConnexion, reponse.erreur, "erreur");
});
