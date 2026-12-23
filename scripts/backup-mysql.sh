#!/usr/bin/env bash
# Sauvegarde MySQL pour EST-Stage.
# Usage:
#   DB_HOST=127.0.0.1 DB_PORT=3306 DB_NAME=est_stage DB_USER=root DB_PASS=secret ./scripts/backup-mysql.sh
# Ou avec un fichier d'environnement (non versionné):
#   ENV_FILE=frontend/backend/.env ./scripts/backup-mysql.sh

set -euo pipefail

if [ "${ENV_FILE:-}" != "" ] && [ -f "$ENV_FILE" ]; then
  # Charge les variables DB_* depuis le fichier .env
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
fi

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_NAME="${DB_NAME:-est_stage}"
DB_USER="${DB_USER:-root}"
DB_PASS="${DB_PASS:-}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUTPUT="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql"

mkdir -p "$BACKUP_DIR"

export MYSQL_PWD="$DB_PASS"
mysqldump --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --single-transaction --routines --triggers --no-tablespaces \
  "$DB_NAME" > "$OUTPUT"
unset MYSQL_PWD

echo "Sauvegarde créée: $OUTPUT"
