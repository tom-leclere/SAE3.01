const idTableau = new URLSearchParams(window.location.search).get("id");
const messageTableau = document.querySelector("#message-tableau") as HTMLElement;

let estCreateur = false;
let peutEditer = false;
let colonnes: Colonne[] = [];
let carteOuverte: Carte | null = null;
let membresTableau: Membre[] = [];

function afficherNomTableau(nom: string): void {
  document.title = `${nom} · OneBoard`;
  (document.querySelector("#titre") as HTMLElement).textContent = nom;
}
