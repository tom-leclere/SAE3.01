interface CommentaireCarte {
  id_commentaire: number;
  contenu: string;
  date_creation: string;
  id_utilisateur: number;
  nom: string;
  prenom: string;
}

const listeCommentaires = document.querySelector("#liste-commentaires") as HTMLElement;
const messageCommentaires = document.querySelector("#message-commentaires") as HTMLElement;
const chargementCommentaires = document.querySelector("#chargement-commentaires") as HTMLElement;
const aucunCommentaire = document.querySelector("#aucun-commentaire") as HTMLElement;
const formulaireCommentaire = document.querySelector("#formulaire-commentaire") as HTMLFormElement;
const champCommentaire = document.querySelector("#contenu-commentaire") as HTMLTextAreaElement;
const boutonCommentaire = document.querySelector("#bouton-commentaire") as HTMLButtonElement;
let versionCommentaires = 0;
let derniereLectureCommentaires = 0;

function commentairesActifs(carte: Carte, version: number): boolean {
  return dialogueCarte.open && carteOuverte?.id_carte === carte.id_carte && version === versionCommentaires;
}

function ouvrirCommentaires(carte: Carte): void {
  versionCommentaires++;
  formulaireCommentaire.hidden = !peutEditer;
  champCommentaire.value = "";
  champCommentaire.disabled = false;
  boutonCommentaire.disabled = false;
  chargerCommentaires(carte, versionCommentaires);
}

async function chargerCommentaires(carte: Carte, version: number): Promise<void> {
  const lecture = ++derniereLectureCommentaires;
  listeCommentaires.replaceChildren();
  aucunCommentaire.hidden = true;
  chargementCommentaires.hidden = false;
  afficherMessage(messageCommentaires, null, "erreur");
  const reponse = await appeler<CommentaireCarte[]>("GET", `/cartes/${carte.id_carte}/commentaires`);

  if (!commentairesActifs(carte, version) || lecture !== derniereLectureCommentaires) {
    return;
  }

  chargementCommentaires.hidden = true;
  if (echecRequete(reponse, messageCommentaires) || !reponse.donnees) {
    return;
  }

  for (const commentaire of reponse.donnees) {
    const ligne = creerElement("li", "rounded-md bg-stone-50 px-3 py-2");
    const auteur = creerElement("p", "break-words text-xs font-semibold text-stone-700",
      commentaire.prenom + " " + commentaire.nom + " · " + formaterDate(commentaire.date_creation));
    const contenu = creerElement("p", "mt-1 whitespace-pre-wrap break-words text-sm text-stone-900", commentaire.contenu);
    ligne.append(auteur, contenu);
    listeCommentaires.append(ligne);
  }
  aucunCommentaire.hidden = reponse.donnees.length !== 0;
}

(document.querySelector("#recharger-commentaires") as HTMLButtonElement).addEventListener("click", () => {
  if (carteOuverte) {
    chargerCommentaires(carteOuverte, versionCommentaires);
  }
});

formulaireCommentaire.addEventListener("submit", async (evenement) => {
  evenement.preventDefault();
  const carte = carteOuverte;
  if (!carte || !peutEditer || boutonCommentaire.disabled) {
    return;
  }

  const contenu = champCommentaire.value.trim();
  if (!contenu || contenu.length > 500) {
    afficherMessage(messageCommentaires, "Le commentaire est requis (500 caractères maximum).", "erreur");
    return;
  }

  const version = versionCommentaires;
  boutonCommentaire.disabled = true;
  champCommentaire.disabled = true;
  afficherMessage(messageCommentaires, null, "erreur");
  const reponse = await appeler("POST", `/cartes/${carte.id_carte}/commentaires`, { contenu });

  if (!commentairesActifs(carte, version)) {
    if (reponse.ok && dialogueCarte.open && carteOuverte?.id_carte === carte.id_carte) {
      chargerCommentaires(carteOuverte, versionCommentaires);
    }
    return;
  }

  boutonCommentaire.disabled = false;
  champCommentaire.disabled = false;
  if (echecRequete(reponse, messageCommentaires)) {
    return;
  }

  champCommentaire.value = "";
  chargerCommentaires(carte, version);
});
