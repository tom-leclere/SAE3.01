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

DK=""
OPTION_UTILISATEUR=""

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
  echo "Erreur : Docker n'est pas installé." >&2
  exit 1
fi

if ! $DK info >/dev/null 2>&1 && [[ "$(uname)" == "Darwin" ]] && [[ -d /Applications/Docker.app ]]; then
  echo "Démarrage de Docker Desktop..."
  open -a Docker
  for _ in $(seq 1 90); do
    if $DK info >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done
fi

if ! $DK info >/dev/null 2>&1; then
  echo "Erreur : Docker ne répond pas. Vérifie qu'il est démarré et que tu as le droit de l'utiliser." >&2
  exit 1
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

IMAGE_BASE="$(grep -m1 '^FROM' Dockerfile | cut -d' ' -f2)"
$DK pull "$IMAGE_BASE" >/dev/null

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
