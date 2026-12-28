#!/usr/bin/env bash

set -euo pipefail
umask 077

if [[ $# -lt 3 || $# -gt 4 ]]; then
  echo "Usage : $0 compose|lanceur sauvegarder|restaurer fichier.sql [--confirmer]" >&2
  exit 1
fi

MODE="$1"
ACTION="$2"
FICHIER="$3"
CONFIRMATION="${4:-}"

if [[ "$FICHIER" != /* ]]; then
  FICHIER="$PWD/$FICHIER"
fi

cd "$(dirname "$0")"

if [[ "$MODE" != compose && "$MODE" != lanceur ]]; then
  echo "Choisis compose ou lanceur." >&2
  exit 1
fi

DK=(docker)
if [[ "$MODE" == lanceur ]] && command -v podman >/dev/null 2>&1; then
  if ! command -v docker >/dev/null 2>&1 || [[ "$(docker --version 2>&1)" == *podman* ]]; then
    DK=(podman --storage-opt ignore_chown_errors=true)
  fi
fi

if [[ "${DK[0]}" == docker && "$(uname -s)" == Linux ]]; then
  SORTIE="$(docker info 2>&1 || true)"
  if [[ "$SORTIE" == *"ermission denied"* ]] && command -v sudo >/dev/null 2>&1; then
    echo "Docker demande les droits administrateur : utilisation de sudo." >&2
    DK=(sudo docker)
  fi
fi

export MSYS_NO_PATHCONV=1

exporter_bdd() {
  if [[ "$MODE" == compose ]]; then
    "${DK[@]}" compose exec -T bdd sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -u"$MYSQL_USER" --single-transaction --skip-lock-tables --no-tablespaces --set-gtid-purged=OFF "$MYSQL_DATABASE"'
  else
    "${DK[@]}" exec sae-bdd mariadb-dump -uroot --single-transaction --skip-lock-tables sae
  fi
}

sauvegarder() {
  local destination="$1"
  if [[ -e "$destination" || -L "$destination" ]]; then
    echo "Ce fichier existe déjà : $destination" >&2
    return 1
  fi

  local temporaire
  temporaire="$(mktemp "${destination}.XXXXXX")" || return 1
  if ! exporter_bdd > "$temporaire" || [[ ! -s "$temporaire" ]]; then
    rm -f "$temporaire"
    echo "La sauvegarde a échoué." >&2
    return 1
  fi

  if ! ln "$temporaire" "$destination"; then
    rm -f "$temporaire"
    return 1
  fi
  rm -f "$temporaire"
  echo "Sauvegarde créée : $destination"
}

verifier_site_arrete() {
  local conteneurs
  if [[ "$MODE" == compose ]]; then
    conteneurs="$("${DK[@]}" compose ps --status running -q site)" || return 1
    if [[ -n "$conteneurs" ]]; then
      echo "Arrête le site avec docker compose stop site avant de restaurer." >&2
      return 1
    fi
  else
    conteneurs="$("${DK[@]}" ps --format '{{.Names}}')" || return 1
    if grep -Fxq sae-site-run <<< "$conteneurs"; then
      echo "Arrête uniquement les conteneurs du site (docker stop sae-site-run) avant de restaurer." >&2
      return 1
    fi
  fi
}

restaurer() {
  if [[ "$CONFIRMATION" != --confirmer || ! -f "$FICHIER" || ! -r "$FICHIER" || ! -s "$FICHIER" ]]; then
    echo "La restauration nécessite un fichier SQL lisible non vide et --confirmer." >&2
    return 1
  fi

  verifier_site_arrete || return 1
  local secours="${FICHIER}.avant-restauration-$(date +%Y%m%d-%H%M%S).sql"
  sauvegarder "$secours" || return 1

  if [[ "$MODE" == compose ]]; then
    "${DK[@]}" compose exec -T bdd sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" "$MYSQL_DATABASE"' < "$FICHIER" || return 1
  else
    "${DK[@]}" exec -i sae-bdd mariadb -uroot sae < "$FICHIER" || return 1
  fi
  echo "Base restaurée. Tu peux redémarrer le site."
}

case "$ACTION" in
  sauvegarder)
    if [[ -n "$CONFIRMATION" ]]; then
      echo "L'option --confirmer est réservée à la restauration." >&2
      exit 1
    fi
    sauvegarder "$FICHIER"
    ;;
  restaurer)
    restaurer
    ;;
  *)
    echo "Choisis sauvegarder ou restaurer." >&2
    exit 1
    ;;
esac
