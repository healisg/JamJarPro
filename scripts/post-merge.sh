#!/bin/bash
set -e

echo "=== Post-merge setup ==="

echo "[1/3] Installing dependencies..."
npm install

echo "[2/3] Backing up development database..."
BACKUP_DIR="scripts/db-backups"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/dev_backup_${TIMESTAMP}.sql"

if pg_dump "$DATABASE_URL" --no-owner --no-acl > "$BACKUP_FILE" 2>/dev/null; then
  BACKUP_SIZE=$(wc -c < "$BACKUP_FILE")
  if [ "$BACKUP_SIZE" -gt 100 ]; then
    echo "  Backup saved to $BACKUP_FILE ($BACKUP_SIZE bytes)"
    BACKUP_COUNT=$(ls -1 "$BACKUP_DIR"/dev_backup_*.sql 2>/dev/null | wc -l)
    if [ "$BACKUP_COUNT" -gt 5 ]; then
      ls -1t "$BACKUP_DIR"/dev_backup_*.sql | tail -n +6 | xargs rm -f
      echo "  Cleaned old backups (kept latest 5)"
    fi
  else
    echo "  Warning: Backup appears empty, skipping"
    rm -f "$BACKUP_FILE"
  fi
else
  echo "  Warning: pg_dump not available or failed, skipping backup"
  rm -f "$BACKUP_FILE"
fi

echo "[3/3] Syncing database schema..."
npm run db:push -- --force

echo "=== Post-merge setup complete ==="
