const dialogueParametres = document.querySelector("#dialogue-parametres") as HTMLDialogElement;

function afficherParametres(): void {
  (document.querySelector("#actions-createur") as HTMLElement).hidden = !estCreateur;
  (document.querySelector("#section-invitation") as HTMLElement).hidden = !estCreateur;
}

(document.querySelector("#bouton-parametres") as HTMLButtonElement).addEventListener("click", () => dialogueParametres.showModal());
(document.querySelector("#fermer-parametres") as HTMLButtonElement).addEventListener("click", () => dialogueParametres.close());

(document.querySelector("#bouton-supprimer") as HTMLButtonElement).addEventListener("click", async () => {
  if (!window.confirm("Supprimer ce tableau ? Cette action est définitive.")) {
    return;
  }

  const bouton = document.querySelector("#bouton-supprimer") as HTMLButtonElement;

  bouton.disabled = true;
  const reponse = await appeler("DELETE", `/tableaux/${idTableau}`);

  if (echecRequete(reponse, document.querySelector("#message-suppression") as HTMLElement)) {
    bouton.disabled = false;
    return;
  }

  window.location.replace("/menu.html");
});
