interface ReponseApi<T> {
  ok: boolean;
  status: number;
  donnees: T | null;
  erreur: string | null;
}

interface Carte {
  id_carte: number;
  titre: string;
  description: string | null;
  echeance: string | null;
  position_: number;
  id_colonne: number;
  fait: boolean;
  id_utilisateur: number | null;
  assigne_prenom: string | null;
  assigne_nom: string | null;
}

interface Colonne {
  id_colonne: number;
  nom: string;
  position_: number;
  cartes: Carte[];
}

interface Admin {
  id_utilisateur: number;
  prenom: string;
  nom: string;
  email: string;
  role: string;
  actif : number;
}

interface Membre {
  id_utilisateur: number;
  email: string;
  nom: string;
  prenom: string;
  role_membre: string;
  date_adhesion: string;
}

interface Tableau {
  id_tableau: number;
  nom: string;
  description: string | null;
  date_creation: string;
  mon_role: string;
}
