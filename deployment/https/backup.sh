#!/bin/sh
# Install for the application service account. Credentials belong in a 0600 pgpass.
set -eu
umask 077
: "${PGDATABASE:?Set PGDATABASE}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a private absolute directory}"
: "${PGPASSFILE:?Set PGPASSFILE to the private pgpass file}"
case "$BACKUP_DIR" in /*) ;; *) echo 'BACKUP_DIR must be absolute' >&2; exit 1;; esac
mkdir -p "$BACKUP_DIR"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="$BACKUP_DIR/database-$stamp.dump"
pg_dump --format=custom --no-owner --file="$target" "$PGDATABASE"
pg_restore --list "$target" > "$target.list"
sha256sum "$target" > "$target.sha256"
echo 'Private database backup created and archive catalog checked.'
# No automatic retention/deletion. Copy encrypted backup off-host separately.
