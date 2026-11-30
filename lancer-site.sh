#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")"

NOM_BDD=sae-bdd
NOM_VOLUME=sae-bdd-donnees
NOM_CONTENEUR=sae-site-run
NOM_IMAGE=sae-site
IMAGE_BDD=docker.io/library/mariadb:11.4
PORT_IMPOSE="${PORT:-}"
PORT="${PORT:-3000}"
BDD_NOM=sae
BDD_UTILISATEUR=sae
BDD_MOT_DE_PASSE=sae_local
SYSTEME="$(uname -s)"

DK=""
OPTION_UTILISATEUR=""

installer_docker_linux() {
  if [[ "$SYSTEME" != "Linux" ]] || ! command -v apt-get >/dev/null 2>&1; then
    echo "Erreur : aucun moteur de conteneurs détecté. Sur Linux Debian/Ubuntu, relance avec les droits administrateur pour installer Docker automatiquement." >&2
    echo "Sur macOS ou Windows, installe Docker Desktop puis relance ce script." >&2
    exit 1
  fi

  local prefixe_sudo=()
  if [[ $EUID -ne 0 ]]; then
    if ! command -v sudo >/dev/null 2>&1; then
      echo "Erreur : Docker doit être installé avec les droits administrateur (sudo)." >&2
      exit 1
    fi
    prefixe_sudo=(sudo)
  fi

  echo "Aucun moteur de conteneurs détecté. Installation de Docker..."
  "${prefixe_sudo[@]}" apt-get update
  "${prefixe_sudo[@]}" env DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io

  if command -v systemctl >/dev/null 2>&1; then
    "${prefixe_sudo[@]}" systemctl enable --now docker
  elif command -v service >/dev/null 2>&1; then
    "${prefixe_sudo[@]}" service docker start
  else
    echo "Erreur : Docker est installé, mais aucun gestionnaire de services n'est disponible pour le démarrer." >&2
    exit 1
  fi
}

# Détecte le moteur de conteneurs disponible (Docker CLI, Docker Desktop ou Podman)
choisir_moteur() {
  if command -v docker >/dev/null 2>&1; then
    VERSION_DOCKER="$(docker --version 2>&1 || true)"
    if [[ "$VERSION_DOCKER" == *podman* ]]; then
      DK="podman --storage-opt ignore_chown_errors=true"
      OPTION_UTILISATEUR="--user 0"
    else
      DK="docker"
    fi
  elif command -v podman >/dev/null 2>&1; then
    DK="podman --storage-opt ignore_chown_errors=true"
    OPTION_UTILISATEUR="--user 0"
  else
    echo "Erreur : Docker (ou Podman) n'est pas installé." >&2
    echo "  - macOS / Windows : installe Docker Desktop (https://www.docker.com/products/docker-desktop/)" >&2
    echo "  - Linux : installe docker-ce (ou docker.io, ou podman)" >&2
    exit 1
  fi
}

# Sur Linux, si l'utilisateur n'est pas dans le groupe docker, on passe par sudo
verifier_droits() {
  if [[ "$DK" == "docker" && "$SYSTEME" == "Linux" ]]; then
    local sortie
    sortie="$(docker info 2>&1 || true)"
    if [[ "$sortie" == *"ermission denied"* ]] && command -v sudo >/dev/null 2>&1; then
      echo "Docker demande les droits administrateur : utilisation de sudo."
      DK="sudo docker"
    fi
  fi
}

docker_repond() {
  $DK info >/dev/null 2>&1
}

# Tente de démarrer le moteur selon le système
demarrer_moteur() {
  case "$SYSTEME" in
    Darwin)
      if [[ "$DK" == podman* ]]; then
        podman machine start >/dev/null 2>&1 || true
      elif [[ -d /Applications/Docker.app ]]; then
        echo "Démarrage de Docker Desktop..."
        open -a Docker
      fi
      ;;
    Linux)
      if command -v systemctl >/dev/null 2>&1; then
        echo "Démarrage du service Docker..."
        if [[ $EUID -eq 0 ]]; then
          systemctl start docker >/dev/null 2>&1 || true
        elif command -v sudo >/dev/null 2>&1; then
          sudo systemctl start docker >/dev/null 2>&1 || true
        fi
      fi
      ;;
    MINGW*|MSYS*|CYGWIN*)
      EXE_DOCKER="/c/Program Files/Docker/Docker/Docker Desktop.exe"
      if [[ -f "$EXE_DOCKER" ]]; then
        echo "Démarrage de Docker Desktop..."
        "$EXE_DOCKER" >/dev/null 2>&1 &
      fi
      ;;
  esac
}

attendre_moteur() {
  for _ in $(seq 1 90); do
    if docker_repond; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if ! command -v docker >/dev/null 2>&1 && ! command -v podman >/dev/null 2>&1; then
  installer_docker_linux
fi

choisir_moteur
verifier_droits

if ! docker_repond; then
  demarrer_moteur
  echo "Attente du démarrage de Docker..."
  if ! attendre_moteur; then
    echo "Erreur : Docker ne répond toujours pas après 3 minutes." >&2
    echo "Lance Docker Desktop (ou le service docker) à la main, puis relance la commande." >&2
    exit 1
  fi
fi

FICHIER_ENV=serveur/.env

if [[ ! -f "$FICHIER_ENV" ]]; then
  SECRET_SESSION="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  printf 'PORT=3000\nNODE_ENV=development\nSESSION_SECRET=%s\n' "$SECRET_SESSION" > "$FICHIER_ENV"
  chmod 600 "$FICHIER_ENV"
  echo "Fichier $FICHIER_ENV créé avec un secret de session généré."
fi

supprimer_conteneurs() {
  $DK rm -f "$NOM_CONTENEUR" >/dev/null 2>&1 || true
  $DK rm -f "$NOM_BDD" >/dev/null 2>&1 || true
}

if [[ "${1:-}" == "stop" ]]; then
  supprimer_conteneurs
  echo "Site et base de données arrêtés. Les données sont conservées."
  exit 0
fi

if [[ "${1:-}" == "reset" ]]; then
  supprimer_conteneurs
  $DK volume rm "$NOM_VOLUME" >/dev/null 2>&1 || true
  echo "Site et base de données arrêtés. Les données ont été supprimées."
  exit 0
fi

supprimer_conteneurs

port_occupe() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

if [[ -z "$PORT_IMPOSE" ]]; then
  while port_occupe "$PORT"; do
    PORT=$((PORT + 1))
  done
fi

echo "Démarrage de la base de données..."
$DK run -d --name "$NOM_BDD" -p "$PORT":3000 \
  -v "$NOM_VOLUME":/var/lib/mysql \
  --entrypoint sh "$IMAGE_BDD" -c '
    if [ ! -d /var/lib/mysql/mysql ]; then
      mariadb-install-db --user=root --datadir=/var/lib/mysql --auth-root-authentication-method=normal >/dev/null
    fi
    exec mariadbd --user=root --datadir=/var/lib/mysql --bind-address=127.0.0.1
  ' >/dev/null

echo "Attente de la base de données..."
base_prete=false
for _ in $(seq 1 60); do
  if $DK exec "$NOM_BDD" mariadb-admin -uroot ping >/dev/null 2>&1; then
    base_prete=true
    break
  fi
  sleep 1
done
if [[ "$base_prete" != true ]]; then
  echo "La base de données ne répond pas. Journaux :" >&2
  $DK logs "$NOM_BDD" 2>&1 | tail -20 >&2
  exit 1
fi

$DK exec -i "$NOM_BDD" mariadb -uroot <<SQL
CREATE DATABASE IF NOT EXISTS $BDD_NOM CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS '$BDD_UTILISATEUR'@'localhost' IDENTIFIED BY '$BDD_MOT_DE_PASSE';
CREATE USER IF NOT EXISTS '$BDD_UTILISATEUR'@'127.0.0.1' IDENTIFIED BY '$BDD_MOT_DE_PASSE';
GRANT ALL PRIVILEGES ON $BDD_NOM.* TO '$BDD_UTILISATEUR'@'localhost';
GRANT ALL PRIVILEGES ON $BDD_NOM.* TO '$BDD_UTILISATEUR'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL
$DK exec -i "$NOM_BDD" mariadb -u"$BDD_UTILISATEUR" -p"$BDD_MOT_DE_PASSE" "$BDD_NOM" < serveur/sql/schema.sql

echo "Construction de l'image $NOM_IMAGE..."
$DK build -t "$NOM_IMAGE" .

echo "Démarrage du site..."
$DK run -d --name "$NOM_CONTENEUR" $OPTION_UTILISATEUR \
  --network container:"$NOM_BDD" --env-file "$FICHIER_ENV" \
  -e NODE_ENV=development -e PORT=3000 \
  -e DB_HOST=127.0.0.1 -e DB_PORT=3306 \
  -e DB_USER="$BDD_UTILISATEUR" -e DB_PASSWORD="$BDD_MOT_DE_PASSE" -e DB_NAME="$BDD_NOM" \
  "$NOM_IMAGE" >/dev/null

site_pret=false
for _ in $(seq 1 30); do
  if $DK logs "$NOM_CONTENEUR" 2>&1 | grep -q "Serveur en ligne"; then
    site_pret=true
    break
  fi
  sleep 1
done
if [[ "$site_pret" != true ]]; then
  echo "Le site ne répond pas. Journaux :" >&2
  $DK logs "$NOM_CONTENEUR" 2>&1 | tail -20 >&2
  exit 1
fi

echo "Site en ligne : http://localhost:$PORT/"