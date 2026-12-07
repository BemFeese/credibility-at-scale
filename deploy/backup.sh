#!/bin/sh
# Nightly backup for Credibility at Scale.
#
# Runs inside the `backup` image (see deploy/Dockerfile) with:
#   /storage  read-only  (SQLite database and uploaded media)
#   /backups  writable   (local staging volume)
#
# Required environment:
#   BACKUP_TARGET          rclone destination, e.g. cas:credibility-at-scale
#   BACKUP_AGE_RECIPIENT   age public key; the private key stays offline
# Optional:
#   BACKUP_RETENTION_DAYS  local staging retention (default 14)
#
# The script fails loudly if either required value is missing, if the database
# is absent, or if the off-box copy cannot be verified.

set -eu
umask 077

BACKUP_DIR="${BACKUP_DIR:-/backups}"
STORAGE_DIR="${STORAGE_DIR:-/storage}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
DATABASE="${STORAGE_DIR}/db/app.sqlite"

fail() {
  echo "backup: $*" >&2
  exit 1
}

[ -n "${BACKUP_TARGET:-}" ] || fail "BACKUP_TARGET is not set"
[ -n "${BACKUP_AGE_RECIPIENT:-}" ] || fail "BACKUP_AGE_RECIPIENT is not set"
[ -f "$DATABASE" ] || fail "database not found at $DATABASE"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DAY="$(date -u +%Y-%m-%d)"
REMOTE_DIR="${BACKUP_TARGET}/$(date -u +%Y/%m)"
WORK_DIR="${BACKUP_DIR}/${DAY}"

mkdir -p "$WORK_DIR"

DB_PLAIN="${WORK_DIR}/app-${STAMP}.sqlite"
DB_FILE="${DB_PLAIN}.age"
MEDIA_PLAIN="${WORK_DIR}/media-${STAMP}.tar.gz"
MEDIA_FILE="${MEDIA_PLAIN}.age"

echo "backup: snapshotting database"
sqlite3 "$DATABASE" ".backup '${DB_PLAIN}'"
age -r "$BACKUP_AGE_RECIPIENT" -o "$DB_FILE" "$DB_PLAIN"
rm -f "$DB_PLAIN"

FILES="app-${STAMP}.sqlite.age"

if [ -d "${STORAGE_DIR}/media" ]; then
  echo "backup: archiving media"
  tar -czf "$MEDIA_PLAIN" -C "$STORAGE_DIR" media
  age -r "$BACKUP_AGE_RECIPIENT" -o "$MEDIA_FILE" "$MEDIA_PLAIN"
  rm -f "$MEDIA_PLAIN"
  FILES="${FILES} media-${STAMP}.tar.gz.age"
fi

echo "backup: copying to ${REMOTE_DIR}"
rclone copy "$WORK_DIR" "$REMOTE_DIR" --include "*${STAMP}*"

for name in $FILES; do
  if ! rclone lsf "$REMOTE_DIR" --include "$name" | grep -qx "$name"; then
    fail "remote verification failed for $name"
  fi
done

echo "backup: pruning local snapshots older than ${RETENTION_DAYS} days"
find "$BACKUP_DIR" -type f -mtime "+${RETENTION_DAYS}" -delete
find "$BACKUP_DIR" -mindepth 1 -type d -empty -delete

echo "backup: complete (${FILES})"
