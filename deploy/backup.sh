#!/usr/bin/env bash
# Daily backup of MongoDB + uploaded files. Keeps the last 14 days.
# crontab -e   →   30 2 * * * /path/to/backend/deploy/backup.sh >> /var/log/petromoney-backup.log 2>&1
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${BACKUP_DIR:-$HOME/backups/petromoney}"
DB_URI="${MONGO_URI:-mongodb://127.0.0.1:27017/EmployeeWorktrack}"
STAMP="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$DEST/$STAMP"

mongodump --uri="$DB_URI" --gzip --archive="$DEST/$STAMP/db.archive.gz"
tar -czf "$DEST/$STAMP/files.tar.gz" -C "$APP_DIR" uploads private_uploads 2>/dev/null || true

find "$DEST" -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +
echo "$(date) backup ok → $DEST/$STAMP"
# Restore:  mongorestore --uri="$DB_URI" --gzip --archive=db.archive.gz --drop
