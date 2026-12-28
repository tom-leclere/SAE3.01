# Tableau collaboratif - Sujet 13 - Groupe 15

Application de gestion de tâches sous forme de tableaux, avec des colonnes et des cartes, réalisée dans le cadre de la SAÉ 3.01.

Ce dépôt Git a été recréé. Nous avons ensuite tout migré vers GitHub pour pouvoir rendre le projet. L'historique des commits ne commence donc qu'à cette migration.

## Organisation du projet

```text
SAE/
├── Dockerfile              # Image du site (compile le TypeScript)
├── docker-compose.yml      # Site + base MySQL
├── lancer-site.sh          # Lancement en une commande (base MariaDB + site)
├── sauvegarder-bdd.sh       # Sauvegarde et restauration de la base
├── client/
│   ├── public/             # Pages HTML, images et JavaScript compilé du navigateur
│   └── src/                # Code TypeScript du navigateur
├── .dockerignore           # Fichiers non copiés dans l'image Docker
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

Le client utilise Tailwind CSS, compilé pendant le build et servi localement par Express depuis `/css/tailwind.css`. Cela évite de dépendre du CDN Tailwind pour afficher les pages.

Le serveur et le client sont écrits en TypeScript. `tsc` les compile en JavaScript : le serveur dans `serveur/dist/` et le client dans `client/public/js/`. Le build génère aussi `client/public/css/tailwind.css` à partir de `serveur/tailwind.css`, en détectant les classes utilisées dans le client.

Le sujet impose un serveur Node.js/Express exposant une API REST en JSON, et un client web HTML/Tailwind CSS/JS. L'architecture respecte cette contrainte : le client ne parle au serveur que par l'API (`/api/...`).

## Lancer le projet

Depuis un dossier cloné du projet, lance :

```bash
./lancer-site.sh
```

Sur Debian/Ubuntu, si Docker n'est pas déjà installé, le script l'installe et le démarre automatiquement. Il faut donc des droits administrateur (`root` ou `sudo`) et une connexion Internet au premier lancement pour installer Docker, télécharger les images et installer les dépendances dans l'image. Node.js, npm, MySQL/MariaDB et Tailwind n'ont pas besoin d'être installés sur la machine hôte. Sur macOS ou Windows, Docker Desktop doit être installé et démarré.

Le site est ensuite disponible à l'adresse affichée par le script (`http://localhost:3000/` par défaut).

Le script `lancer-site.sh` a été réalisé avec l'aide de l'IA (Claude).

## Base de données

La base est relationnelle (MySQL avec Docker Compose, MariaDB avec `lancer-site.sh`) : les données sont fortement liées entre elles (tableaux, colonnes, cartes, membres) et le rapport d'analyse en décrit le schéma. Le code utilise `mysql2`, compatible avec les deux.

- `schema.sql` crée les tables `UTILISATEUR`, `TABLEAU`, `PARTICIPER`, `COLONNE`, `CARTE`, `COMMENTAIRE`, `ETIQUETTE` et `CARTE_ETIQUETTE`.
- Au démarrage, le serveur ajoute les colonnes `CARTE.fait` et `UTILISATEUR.actif` si elles manquent dans une base existante. Les cartes et comptes existants sont conservés, et les démarrages suivants ne modifient pas les valeurs déjà enregistrées. Il n'est pas nécessaire de supprimer le volume de la base.
- Par rapport au rapport d'analyse, la table `PARTICIPER` contient en plus la colonne `role_membre` (`LECTEUR` ou `EDITEUR`) pour gérer les deux niveaux d'accès demandés par le client. Le créateur d'un tableau est repéré par `TABLEAU.id_utilisateur`.
- Pour une base créée avec une ancienne version du schéma, exécuter une seule fois `serveur/sql/mise_a_jour_mvp.sql`. Il ajoute l'auto-incrément, les valeurs par défaut des dates, la suppression en cascade et crée la table `PARTICIPER` si elle manque.

### Sauvegarde et restauration

Le script `sauvegarder-bdd.sh` utilise les outils SQL déjà présents dans le conteneur. Il sauvegarde la structure et les données de l'application dans un fichier SQL, sans les modifier. La base doit être démarrée.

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

Pour vérifier le résultat depuis le client distant, créer une carte de test, sauvegarder la base et transférer la sauvegarde sur le poste client. Modifier cette carte, renvoyer la copie sur la VM et la restaurer. Redémarrer le site, se reconnecter et vérifier que la carte est revenue à son état initial. Redémarrer ensuite la VM et vérifier à nouveau l'accès au site et la conservation de la carte. Si nécessaire, relancer le site avec la commande de démarrage habituelle et noter cette action manuelle.

## API

Toutes les réponses sont au format JSON. Sans session, les routes de l'API répondent `401`. Les erreurs renvoient `{ "erreur": "..." }`.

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
| POST | `/api/tableaux/:id/colonnes` | Créer une colonne (`nom`) |
| DELETE | `/api/colonnes/:id` | Supprimer une colonne |
| POST | `/api/colonnes/:id/cartes` | Créer une carte (`titre`, `description`, `echeance` au format `AAAA-MM-JJ`) |
| PUT, DELETE | `/api/cartes/:id` | Modifier ou supprimer une carte |
| PUT | `/api/cartes/:id/deplacement` | Déplacer une carte à la fin d'une autre colonne (`id_colonne`) |

Les lecteurs peuvent consulter un tableau mais reçoivent `403` s'ils tentent de le modifier. Une personne sans accès reçoit `404`.

## Sécurité

- Les mots de passe sont enregistrés sous forme de hash `bcrypt`, jamais en clair.
- Le cookie de session est `HttpOnly` et `SameSite=Lax`, et expire après une heure. En production, il est aussi `Secure` : l'application doit alors être servie en HTTPS.
- Les requêtes SQL utilisent des paramètres (`?`) pour toutes les données envoyées par l'utilisateur.
- Les identifiants de la base restent dans `serveur/.env`, qui n'est jamais publié.

## Limites et suites possibles

- La police Inter est chargée depuis Google Fonts ; sans accès à Internet, le navigateur utilise les polices de remplacement définies par Tailwind.
- Les sessions sont stockées en mémoire : elles sont perdues au redémarrage du serveur.
- Les identifiants de la base dans `docker-compose.yml` et `lancer-site.sh` sont des valeurs de développement. Elles ne doivent pas servir telles quelles pour un déploiement réel.
- La gestion de la concurrence (deux personnes qui modifient la même carte en même temps) n'est pas encore faite, alors que le sujet y accorde une attention particulière.
- Il n'y a pas encore de route de vérification de l'état du serveur.
- Fonctionnalités du sujet non réalisées : rôle administrateur et espace d'administration (utilisateurs, étiquettes, tableaux), étiquettes, commentaires, recherche et filtres combinables, assignation des cartes, mises à jour en temps réel. Le rapport prévoit aussi les priorités, les pièces jointes, le glisser-déposer, le renommage des colonnes, la modification et le retrait des membres.
- Les tests automatiques ne sont pas encore écrits.
