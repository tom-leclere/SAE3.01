# Tableau collaboratif - Sujet 13 - Groupe 15

Application de gestion de tâches sous forme de tableaux, avec des colonnes et des cartes, réalisée dans le cadre de la SAÉ 3.01.

Ce dépôt Git a été recréé. Nous avons ensuite tout migré vers GitHub pour pouvoir rendre le projet. L'historique des commits ne commence donc qu'à cette migration.

État du projet au 28 décembre 2026 : ce README décrit la branche `tom` avant la fusion avec `theo`. Les développements de cette dernière sont indiqués séparément dans les limites.

## Organisation du projet

```text
SAE3.01/
├── Dockerfile              # Image du site (compile le TypeScript)
├── docker-compose.yml      # Site + base MySQL
├── lancer-site.sh          # Lancement en une commande (base MariaDB + site)
├── sauvegarder-bdd.sh       # Sauvegarde et restauration de la base
├── client/
│   ├── public/             # Pages HTML, images et JavaScript compilé du navigateur
│   └── src/                # Code TypeScript du navigateur
├── Rapport/                # Rapport du PMV
├── sprint1.pdf             # Bilan du sprint 1
├── conception/             # Diagrammes de conception
├── ressources/             # Sujet et rapport d'analyse
└── serveur/
    ├── sql/                # Scripts de création et de mise à jour de la base
    └── src/
        ├── config/         # Variables d'environnement et connexion à la base
        ├── controleur/     # Traitement des requêtes HTTP
        ├── middlewares/    # Vérification de la session
        ├── modele/         # Requêtes SQL
        ├── routes/         # Adresses de l'API
        ├── utils/          # Fonctions communes
        └── serveur.ts      # Démarrage d'Express
```

Les documents de référence sont le [sujet général](ressources/sujet.pdf), le [sujet 13](ressources/sae13-tableau-collaboratif.pdf), le [rapport du PMV](Rapport/RAPPORT_PMV.pdf) et le [bilan du sprint 1](sprint1.pdf).

Le client utilise Tailwind CSS, compilé pendant le build et servi localement par Express depuis `/css/tailwind.css`. Cela évite de dépendre du CDN Tailwind pour afficher les pages.

Le serveur et le client sont écrits en TypeScript. `tsc` les compile en JavaScript : le serveur dans `serveur/dist/` et le client dans `client/public/js/`. Le build génère aussi `client/public/css/tailwind.css` à partir de `serveur/tailwind.css`, en détectant les classes utilisées dans le client. Le Dockerfile copie uniquement les fichiers nécessaires de `serveur/` et `client/` puis lance le build depuis `serveur/` ; `serveur/.env` est fourni au démarrage, pas copié dans l'image.

Le sujet impose un serveur Node.js/Express exposant une API REST en JSON, et un client web HTML/Tailwind CSS/JS. L'architecture respecte cette contrainte : les échanges de données entre le client et le serveur passent par l'API (`/api/...`).

## Lancer le projet

Deux méthodes de lancement sont disponibles depuis la racine du dépôt. Choisir une seule méthode : elles utilisent des bases et des volumes distincts.

### Docker Compose (MySQL 8.4)

C'est la commande indiquée dans la fiche de mise en service du PMV. Docker et le plugin Compose doivent être installés et démarrés (Docker Desktop sur macOS ou Windows).

```bash
docker compose up -d --build
docker compose ps
```

Le site est accessible sur `http://localhost:3000/`. Le volume `bdd-donnees` est géré par Compose. `docker compose down` arrête les conteneurs sans supprimer le volume.

### Script de lancement (MariaDB 11.4)

```bash
./lancer-site.sh
```

Sur Debian/Ubuntu, si Docker n'est pas déjà installé, le script l'installe et le démarre automatiquement. Il faut donc des droits administrateur (`root` ou `sudo`) et une connexion Internet au premier lancement pour installer Docker, télécharger les images et installer les dépendances dans l'image. Sur macOS ou Windows, Docker Desktop (ou Podman, pris en charge par le lanceur) doit être installé et démarré ; les scripts `.sh` nécessitent Bash (par exemple Git Bash sous Windows).

Le site est ensuite disponible à l'adresse affichée par le script (`http://localhost:3000/` par défaut). Le volume utilisé est `sae-bdd-donnees`. `./lancer-site.sh stop` arrête les conteneurs sans supprimer les données.

Dans les deux cas, Node.js, npm, MySQL/MariaDB et Tailwind n'ont pas besoin d'être installés sur la machine hôte. Pour la démonstration C3, utiliser la méthode et l'adresse de la VM effectivement configurées dans la fiche de mise en service.

Le script `lancer-site.sh` a été réalisé avec l'aide de l'IA (Claude).

## Base de données

La base est relationnelle (MySQL avec Docker Compose, MariaDB avec `lancer-site.sh`) : les données sont fortement liées entre elles (tableaux, colonnes, cartes, membres) et le rapport d'analyse en décrit le schéma. Le code utilise `mysql2`, compatible avec les deux.

- `serveur/sql/schema.sql` crée les tables `UTILISATEUR`, `TABLEAU`, `PARTICIPER`, `COLONNE`, `CARTE`, `COMMENTAIRE`, `ETIQUETTE` et `CARTE_ETIQUETTE`.
- Au démarrage, le serveur ajoute les colonnes `CARTE.fait` et `UTILISATEUR.actif` si elles manquent dans une base existante. Les cartes et comptes existants sont conservés (`fait` vaut 0 et `actif` vaut 1 par défaut), et les démarrages suivants ne modifient pas les valeurs déjà enregistrées. Il n'est pas nécessaire de supprimer le volume de la base. Ces colonnes préparent les fonctionnalités de la branche `theo` ; elles ne suffisent pas à les rendre accessibles sur `tom`.
- Par rapport au rapport d'analyse, la table `PARTICIPER` contient en plus la colonne `role_membre` (`LECTEUR` ou `EDITEUR`) pour gérer les deux niveaux d'accès demandés par le client. Le créateur d'un tableau est repéré par `TABLEAU.id_utilisateur`.
- `serveur/sql/mise_a_jour_mvp.sql` sert uniquement à mettre à jour l'ancien schéma d'avant le PMV, après une sauvegarde. Il ajoute l'auto-incrément, les valeurs par défaut des dates, la suppression en cascade et crée la table `PARTICIPER` si elle manque. Il suppose les anciennes contraintes : ne pas le rejouer sur une base créée avec le schéma actuel.

### Sauvegarde et restauration

Le script `sauvegarder-bdd.sh` utilise les outils SQL déjà présents dans le conteneur. Il sauvegarde la structure et les données de l'application dans un fichier SQL, sans les modifier. La base doit être démarrée. Utiliser le mode correspondant à la méthode de lancement choisie.

Exécuter le script avec l'utilisateur de la VM qui a accès à Docker. Sur Debian, le script utilise `sudo docker` si l'accès à Docker est refusé et que `sudo` est disponible. Lancer le script lui-même sans `sudo` afin que le fichier SQL reste la propriété de l'utilisateur, avec les droits de lecture et d'écriture réservés à celui-ci (`600`). Au besoin, ajouter `sudo` devant les commandes `docker` d'arrêt et de démarrage du site ci-dessous.

Avec Docker Compose (MySQL) :

```bash
mkdir -p "$HOME/sae-sauvegardes"
./sauvegarder-bdd.sh compose sauvegarder "$HOME/sae-sauvegardes/sae.sql"
```

Avec `lancer-site.sh` (MariaDB), utiliser `lanceur` à la place de `compose` :

```bash
mkdir -p "$HOME/sae-sauvegardes"
./sauvegarder-bdd.sh lanceur sauvegarder "$HOME/sae-sauvegardes/sae.sql"
```

Pour le rendu C3, transférer la sauvegarde hors de la VM. Depuis le poste client, remplacer l'utilisateur et l'adresse de la VM dans cette commande :

```bash
scp -p utilisateur@adresse_vm:sae-sauvegardes/sae.sql ./sae-test.sql
```

Après la modification des données de test, renvoyer cette copie sur la VM sous un autre nom :

```bash
scp -p ./sae-test.sql utilisateur@adresse_vm:sae-sauvegardes/sae-restauration.sql
```

Le fichier contient les données des utilisateurs, dont les hashes des mots de passe : ne pas le déposer sur Git ni le partager publiquement. Ne pas mélanger les sauvegardes MySQL et MariaDB.

Une restauration remplace les données par celles du fichier SQL. La vérifier d'abord sur une base de test, jamais sur une base utilisée par les autres membres. Arrêter seulement le site pour empêcher les modifications des utilisateurs, en laissant la base en marche. Le script demande `--confirmer` et crée une sauvegarde de secours de la base actuelle à côté du fichier avant de restaurer.

Avec Docker Compose :

```bash
docker compose stop site
./sauvegarder-bdd.sh compose restaurer "$HOME/sae-sauvegardes/sae-restauration.sql" --confirmer && docker compose start site
```

Avec le lanceur :

```bash
docker stop sae-site-run
./sauvegarder-bdd.sh lanceur restaurer "$HOME/sae-sauvegardes/sae-restauration.sql" --confirmer && docker start sae-site-run
```

Si le lanceur utilise Podman, remplacer `docker` par `podman` dans les commandes d'arrêt et de démarrage. En cas d'échec de restauration, laisser le site arrêté et restaurer la sauvegarde de secours créée par le script. Ne pas utiliser `lancer-site.sh reset` ni `docker compose down -v`, car ces commandes suppriment les données du volume.

Pour vérifier le résultat depuis le client distant, créer une carte de test, sauvegarder la base et transférer la sauvegarde sur le poste client. Modifier cette carte, renvoyer la copie sur la VM et la restaurer. Redémarrer le site, se reconnecter et vérifier que la carte est revenue à son état initial. Redémarrer ensuite la VM et vérifier à nouveau l'accès au site et la conservation de la carte. Si nécessaire, relancer le site avec la commande de démarrage habituelle et noter cette action manuelle. Ces vérifications doivent être effectuées sur la VM et le poste distant pour compléter la fiche C3 ; la procédure ci-dessus n'atteste pas encore de leur résultat.

## API

Les réponses qui contiennent des données sont au format JSON. Une déconnexion ou une suppression réussie renvoie `204` sans corps. Les routes `/api/auth/...` sont accessibles sans session ; les autres routes listées ci-dessous répondent `401` si l'utilisateur n'est pas connecté. Les erreurs gérées par l'application renvoient `{ "erreur": "..." }`.

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| POST | `/api/auth/inscription` | Créer un compte et ouvrir la session |
| POST | `/api/auth/connexion` | Se connecter |
| POST | `/api/auth/deconnexion` | Fermer la session |
| GET | `/api/tableaux` | Lister les tableaux accessibles |
| POST | `/api/tableaux` | Créer un tableau (`nom`, `description` facultative) |
| GET, DELETE | `/api/tableaux/:id` | Lire ou supprimer un tableau (seul le créateur le supprime) |
| GET | `/api/tableaux/:id/membres` | Lister les membres |
| POST | `/api/tableaux/:id/membres` | Inviter un membre (`email`, `role` : `LECTEUR` ou `EDITEUR`) |
| GET | `/api/tableaux/:id/colonnes` | Lister les colonnes avec leurs cartes |
| GET | `/api/tableaux/:id/recherche` | Chercher les identifiants de cartes par critères combinables |
| POST | `/api/tableaux/:id/colonnes` | Créer une colonne (`nom`) |
| PUT, DELETE | `/api/colonnes/:id` | Renommer (`nom`, 50 caractères maximum) ou supprimer une colonne |
| POST | `/api/colonnes/:id/cartes` | Créer une carte (`titre`, `description`, `echeance` au format `AAAA-MM-JJ`) |
| PUT, DELETE | `/api/cartes/:id` | Modifier ou supprimer une carte |
| GET, POST | `/api/cartes/:id/commentaires` | Consulter ou ajouter des commentaires (`contenu`, 500 caractères maximum) |
| GET | `/api/etiquettes` | Consulter le catalogue |
| GET | `/api/etiquettes/acces` | Vérifier les droits administrateur (204) |
| POST | `/api/etiquettes` | Créer une étiquette (administrateur, `nom`, `couleur` facultative au format `#RRGGBB`) |
| PUT, DELETE | `/api/etiquettes/:id` | Modifier ou supprimer une étiquette (administrateur) |
| GET, POST | `/api/cartes/:id/etiquettes` | Consulter ou ajouter une étiquette (`id_etiquette`) à une carte |
| DELETE | `/api/cartes/:id/etiquettes/:idEtiquette` | Retirer une étiquette d'une carte |
| PUT | `/api/cartes/:id/deplacement` | Déplacer une carte à la fin d'une autre colonne (`id_colonne`) |

Dans les détails d'une carte, les membres peuvent consulter ses étiquettes et leurs couleurs. Le créateur et les éditeurs peuvent associer ou retirer une étiquette du catalogue, indépendamment de l'enregistrement du titre ou de la description. Les administrateurs accèdent au catalogue depuis « Mes tableaux » pour créer, modifier ou supprimer les étiquettes.

La recherche accepte les paramètres facultatifs `mot` (titre ou description, insensible à la casse et aux accents), `etiquette`, `membre` (identifiant ou `aucun`), `colonne` et `echeance` (date exacte au format AAAA-MM-JJ). Les critères renseignés sont combinés par ET. Seuls les membres du tableau peuvent rechercher ses cartes ; l’API renvoie leurs identifiants, sans modifier les données.

Les lecteurs peuvent consulter un tableau mais reçoivent `403` s'ils tentent de le modifier. Une personne sans accès reçoit `404`.

## Sécurité

- Les mots de passe sont enregistrés sous forme de hash `bcrypt`, jamais en clair.
- Le cookie de session est `HttpOnly` et `SameSite=Lax`, et expire après une heure. En production, il est aussi `Secure` : l'application doit alors être servie en HTTPS.
- Les requêtes SQL utilisent des paramètres (`?`) pour toutes les données envoyées par l'utilisateur.
- Les variables de connexion sont fournies par `serveur/.env` ou par la configuration Docker. Le fichier `serveur/.env` est actuellement suivi par Git : il doit contenir seulement des valeurs de développement, comme celles de `docker-compose.yml` et `lancer-site.sh`. Ne pas y mettre de vrais identifiants ni de secret de session de production. Une configuration de déploiement doit utiliser des valeurs distinctes et non publiées ; un secret réel publié doit être remplacé.

## Limites et suites possibles

- La police Inter est chargée depuis Google Fonts ; sans accès à Internet, le navigateur utilise les polices de remplacement définies par Tailwind.
- Les sessions sont stockées en mémoire : elles sont perdues au redémarrage du serveur.
- La gestion de la concurrence (deux personnes qui modifient la même carte en même temps) n'est pas encore faite, alors que le sujet y accorde une attention particulière.
- Il n'y a pas encore de route de vérification de l'état du serveur.
- Sur `tom`, le créateur peut inviter des membres et les consulter ; il ne peut pas encore modifier leurs droits ou les retirer. L'état des cartes, leur assignation et l'administration des comptes ne sont pas accessibles sur cette branche. L'API de recherche est disponible ; l'interface reste à compléter.
- La branche `theo`, non fusionnée, contient la modification et le retrait des membres, l'assignation et le marquage des cartes, la recherche par titre et une première page d'administration des comptes (liste et modification). Il reste à intégrer et vérifier ces développements ; ils ne constituent pas encore le CRUD administrateur complet.
- Les commentaires sont disponibles dans les détails des cartes sur `tom` : les lecteurs peuvent les consulter, les éditeurs et le créateur peuvent en ajouter. L'API des étiquettes est disponible sur `tom` (catalogue administrateur et association aux cartes) ; l'association aux cartes est disponible dans les détails. Le catalogue est accessible aux administrateurs ; l'interface des filtres combinables reste à réaliser. Il reste aussi les mises à jour en temps réel, les priorités, les pièces jointes et le glisser-déposer. La modification du nom et de la description d'un tableau n'est pas exposée par l'API actuelle.
- Les tests automatiques ne sont pas encore écrits.
