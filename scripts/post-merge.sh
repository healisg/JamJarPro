#!/bin/bash
# Post-merge setup — must complete within 20s total
echo "=== Post-merge setup ==="

# ── 1. npm install (only if package.json changed) ─────────────────────────────
echo "[1/3] Checking for new dependencies..."
if git diff HEAD~1 HEAD --name-only 2>/dev/null | grep -q "^package\.json$"; then
  echo "  package.json changed — running npm install in background..."
  npm install --prefer-offline >/tmp/post-merge-npm.log 2>&1 &
else
  echo "  No package.json changes, skipping npm install"
fi

# ── 2. DB backup (background, non-blocking) ───────────────────────────────────
echo "[2/3] Scheduling database backup (background)..."
(
  BACKUP_DIR="scripts/db-backups"
  mkdir -p "$BACKUP_DIR"
  TIMESTAMP=$(date +%Y%m%d_%H%M%S)
  BACKUP_FILE="$BACKUP_DIR/dev_backup_${TIMESTAMP}.sql"
  if command -v pg_dump &>/dev/null; then
    pg_dump "$DATABASE_URL" --no-owner --no-acl > "$BACKUP_FILE" 2>/dev/null
    BACKUP_SIZE=$(wc -c < "$BACKUP_FILE" 2>/dev/null || echo 0)
    if [ "$BACKUP_SIZE" -gt 100 ]; then
      # Keep only the latest 5 backups
      ls -1t "$BACKUP_DIR"/dev_backup_*.sql 2>/dev/null | tail -n +6 | xargs rm -f 2>/dev/null
    else
      rm -f "$BACKUP_FILE" 2>/dev/null
    fi
  fi
) &

# ── 3. Schema sync (background, non-blocking) ─────────────────────────────────
echo "[3/3] Scheduling schema sync (background)..."
(
  sleep 1
  timeout 30 npm run db:push -- --force >/tmp/post-merge-dbpush.log 2>&1
) &

echo "=== Post-merge setup complete (background tasks running) ==="
