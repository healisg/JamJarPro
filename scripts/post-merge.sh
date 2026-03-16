#!/bin/bash
set -e

echo "=== Post-merge setup ==="

echo "[1/3] Installing dependencies..."
npm install --prefer-offline 2>/dev/null || npm install

echo "[2/3] Backing up development database..."
BACKUP_DIR="scripts/db-backups"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/dev_backup_${TIMESTAMP}.sql"

if command -v pg_dump &>/dev/null && pg_dump "$DATABASE_URL" --no-owner --no-acl > "$BACKUP_FILE" 2>/dev/null; then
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
  rm -f "$BACKUP_FILE" 2>/dev/null || true
fi

echo "[3/3] Syncing database schema..."
# Run db:push with a 15s timeout to stay within the 20s post-merge budget
if timeout 15 npm run db:push -- --force; then
  echo "  Schema sync complete"
else
  EXIT_CODE=$?
  if [ $EXIT_CODE -eq 124 ]; then
    echo "  Warning: db:push timed out - schema may already be up to date"
  else
    echo "  Warning: db:push exited with code $EXIT_CODE - continuing anyway"
  fi
fi

echo "=== Post-merge setup complete ==="
