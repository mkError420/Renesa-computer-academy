#!/usr/bin/env bash
# Automated timestamped backup script with 30-day retention rotation.
# Supports both local SQLite database backups and MySQL mysqldump backups.

set -euo pipefail

BACKUP_ROOT="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
STAMP="$(date -u +"%Y-%m-%dT%H-%M-%SZ")"

mkdir -p "${BACKUP_ROOT}"

if [[ -n "${MYSQL_HOST:-}" && -n "${MYSQL_USER:-}" && -n "${MYSQL_DATABASE:-}" ]]; then
  echo "Running MySQL backup for ${MYSQL_DATABASE}..."
  MYSQL_PWD="${MYSQL_PASSWORD:-}" mysqldump \
    --single-transaction \
    --quick \
    --routines \
    --triggers \
    -h "${MYSQL_HOST}" \
    -u "${MYSQL_USER}" \
    "${MYSQL_DATABASE}" | gzip > "${BACKUP_ROOT}/mysql-${STAMP}.sql.gz"
  echo "Saved ${BACKUP_ROOT}/mysql-${STAMP}.sql.gz"
elif [[ -f "${DB_PATH:-./data/alden.db}" ]]; then
  SRC_DB="${DB_PATH:-./data/alden.db}"
  cp "${SRC_DB}" "${BACKUP_ROOT}/sqlite-${STAMP}.db"
  gzip -f "${BACKUP_ROOT}/sqlite-${STAMP}.db"
  echo "Saved ${BACKUP_ROOT}/sqlite-${STAMP}.db.gz"
else
  echo "No active database file found yet; skipping file backup."
fi

# Prune archives older than RETENTION_DAYS
find "${BACKUP_ROOT}" -type f \( -name "*.gz" -o -name "*.json" \) -mtime +"${RETENTION_DAYS}" -delete || true
