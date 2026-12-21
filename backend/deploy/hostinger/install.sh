#!/usr/bin/env bash
# Installs (or updates) a Sanchez Services release on Hostinger. Run from the extracted release folder,
# by hand over SSH or by the GitHub "Build & publish" workflow on every merge to main.
#
#   bash install.sh --domain sanchezproservices.com --production
#   bash install.sh --rollback --domain sanchezproservices.com --production     (restore the newest backup)
#   bash install.sh --rollback --to 20261221-030424 --domain sanchezproservices.com --production   (a specific one)
#   ls ~/ss-backups    (the first backup is the original site from before go-live; it is never pruned)
#
# Order of operations — the live site is only touched after everything that can fail has passed:
#   1. Config must exist (ss-app/config/config.php). If it doesn't, a template is created and NOTHING else changes.
#   2. The new code is checked against that config and the database (connection + migrations status).
#   3. Backups of the current app and public_html go to ~/ss-backups/<timestamp>/ (the newest 10 are kept).
#   4. The app is swapped in outside the web root and database migrations run; on failure the old app is restored.
#   5. public_html is replaced (".well-known" kept for SSL), then https://<domain>/api/health must answer ok;
#      otherwise both are rolled back automatically and the script exits non-zero.
# It never touches other domains or the database's data beyond schema migrations.
set -euo pipefail

DOMAIN="" APP_DIR="" DOCROOT="" PRODUCTION=0 ROLLBACK=0 KEEP=10 TO="" APP_ONLY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --domain) DOMAIN="$2"; shift 2 ;;
    --app-dir) APP_DIR="$2"; shift 2 ;;
    --docroot) DOCROOT="$2"; shift 2 ;;
    --production) PRODUCTION=1; shift ;;
    --rollback) ROLLBACK=1; shift ;;
    --to) TO="$2"; shift 2 ;;
    --keep-backups) KEEP="$2"; shift 2 ;;
    --app-only) APP_ONLY=1; shift ;;
    --replace-docroot) shift ;;   # accepted for compatibility; replacing is now always done after checks pass
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done
[ -n "$DOMAIN" ] || { echo "Usage: bash install.sh --domain <domain> [--production] [--rollback]" >&2; exit 2; }
case "$DOMAIN" in
  sanchezproservices.com|www.sanchezproservices.com)
    [ "$PRODUCTION" = 1 ] || { echo "Refusing to touch the live domain without --production." >&2; exit 1; }
    APP_DIR="${APP_DIR:-$HOME/ss-app}" ;;
esac
DOCROOT="${DOCROOT:-$HOME/domains/$DOMAIN/public_html}"
[ -d "$DOCROOT" ] || { echo "Document root not found: $DOCROOT" >&2; exit 1; }
APP_DIR="${APP_DIR:-$HOME/ss-app-${DOMAIN%%.*}}"
case "$APP_DIR/" in "$DOCROOT"/*) echo "The app folder must be outside public_html." >&2; exit 1 ;; esac
CONFIG="$APP_DIR/config/config.php"
# Hostinger Git deploys the website files (deploy branch) into public_html. Then this script must not touch them:
# it installs only the PHP app outside public_html; website updates arrive through hPanel → Advanced → Git.
if [ -d "$DOCROOT/.git" ]; then APP_ONLY=1; fi

# PHP 8.2+ for the command line (Hostinger: /opt/alt/php82/usr/bin/php)
PHP_BIN="${PHP:-php}"
if ! "$PHP_BIN" -r 'exit(version_compare(PHP_VERSION, "8.2.0", ">=") ? 0 : 1);' 2>/dev/null; then
  for c in /opt/alt/php82/usr/bin/php /opt/alt/php83/usr/bin/php; do [ -x "$c" ] && PHP_BIN="$c" && break; done
fi
"$PHP_BIN" -r 'exit(version_compare(PHP_VERSION, "8.2.0", ">=") ? 0 : 1);' || { echo "PHP 8.2+ not found. Set PHP=/path/to/php" >&2; exit 1; }

health() {
  local out
  out="$(curl -fsS --max-time 20 "${HEALTH_URL:-https://$DOMAIN/api/health}" 2>/dev/null || true)"
  case "$out" in *'"ok":true'*'"db":true'*) return 0 ;; *) echo "Health check failed: ${out:-no answer}" >&2; return 1 ;; esac
}

restore() {   # $1 = backup dir
  local bk="$1"
  echo "Rolling back to $bk ..." >&2
  if [ -d "$bk/app-previous" ]; then rm -rf "$APP_DIR.failed"; [ -d "$APP_DIR" ] && mv "$APP_DIR" "$APP_DIR.failed"; cp -Rp "$bk/app-previous" "$APP_DIR"; fi
  if [ "$APP_ONLY" != 1 ] && [ -f "$bk/public_html.tar.gz" ]; then
    find "$DOCROOT" -mindepth 1 -maxdepth 1 ! -name .well-known -exec rm -rf {} +
    tar -xzf "$bk/public_html.tar.gz" -C "$DOCROOT"
  fi
}

if [ "$ROLLBACK" = 1 ]; then
  if [ -n "$TO" ]; then LAST="$HOME/ss-backups/$TO/"; [ -d "$LAST" ] || { echo "No backup $TO" >&2; exit 1; }
  else LAST="$(ls -1d "$HOME"/ss-backups/*/ 2>/dev/null | sort | tail -1)"; fi
  [ -n "$LAST" ] || { echo "No backups found." >&2; exit 1; }
  restore "${LAST%/}"
  echo "Restored ${LAST%/}."
  exit 0
fi

SRC="$(cd "$(dirname "$0")" && pwd)"
[ -d "$SRC/ss-app" ] && [ -d "$SRC/public_html" ] || { echo "Run this from the extracted release folder." >&2; exit 1; }

# 1) Config gate — nothing is changed until the config exists
if [ ! -f "$CONFIG" ]; then
  mkdir -p "$APP_DIR/config"; chmod 750 "$APP_DIR"
  cp "$SRC/ss-app/config/config.example.php" "$CONFIG"; chmod 640 "$CONFIG"
  echo "Created $CONFIG from the template. Nothing else was changed; the current site is untouched."
  echo "NEXT: fill it in (nano $CONFIG), then run this installer again."
  exit 3
fi

# 2) New code vs config + database (fails here => nothing changed)
SS_CONFIG="$CONFIG" "$PHP_BIN" "$SRC/ss-app/bin/migrate.php" --status >/dev/null \
  || { echo "The config could not connect to the database. Nothing was changed." >&2; exit 1; }

# 3) Backups (keep the newest $KEEP)
TS="$(date +%Y%m%d-%H%M%S)"
BK="$HOME/ss-backups/$TS"
mkdir -p "$BK"; chmod 700 "$HOME/ss-backups" "$BK"
[ "$APP_ONLY" = 1 ] || tar -czf "$BK/public_html.tar.gz" -C "$DOCROOT" .
[ -d "$APP_DIR/src" ] && cp -Rp "$APP_DIR" "$BK/app-previous"
ls -1d "$HOME"/ss-backups/*/ | sort | tail -n +2 | head -n -"$KEEP" | while read -r old; do rm -rf "$old"; done
echo "Backup: $BK"

# 4) App swap + migrations
NEW="$APP_DIR.new-$TS"
cp -R "$SRC/ss-app" "$NEW"
cp -p "$CONFIG" "$NEW/config/config.php"
if [ -d "$APP_DIR/storage" ]; then rm -rf "$NEW/storage"; cp -Rp "$APP_DIR/storage" "$NEW/storage"; fi
mkdir -p "$NEW/storage/logs"
rm -rf "$APP_DIR.old"; mv "$APP_DIR" "$APP_DIR.old"; mv "$NEW" "$APP_DIR"; chmod 750 "$APP_DIR"
if ! "$PHP_BIN" "$APP_DIR/bin/migrate.php"; then
  echo "Migration failed; restoring the previous app." >&2
  rm -rf "$APP_DIR"; mv "$APP_DIR.old" "$APP_DIR"; exit 1
fi
rm -rf "$APP_DIR.old"

# 5) Web root + health check (automatic rollback)
if [ "$APP_ONLY" = 1 ]; then
  echo "Website files are managed by Hostinger Git (public_html is a Git checkout): leaving them alone."
  ROOT_FILE="$DOCROOT/api/app-root.php"
  if [ ! -f "$ROOT_FILE" ] || ! grep -q "'$APP_DIR'" "$ROOT_FILE"; then
    echo "WARNING: $ROOT_FILE does not point to $APP_DIR. Deploy the latest 'deploy' branch in hPanel → Advanced → Git." >&2
  fi
  cp "$SRC/COMMIT" "$APP_DIR/RELEASE" 2>/dev/null || echo "$TS" > "$APP_DIR/RELEASE"
else
  find "$DOCROOT" -mindepth 1 -maxdepth 1 ! -name .well-known -exec rm -rf {} +
  cp -R "$SRC/public_html/." "$DOCROOT/"
  printf "<?php\nreturn %s;\n" "'$APP_DIR'" > "$DOCROOT/api/app-root.php"
  cat "$SRC/COMMIT" > "$DOCROOT/.ss-release" 2>/dev/null || echo "$TS" > "$DOCROOT/.ss-release"
  cp "$DOCROOT/.ss-release" "$DOCROOT/version.txt"   # public: which commit is live
fi
sleep 2
if ! health; then
  restore "$BK"
  echo "Release NOT installed; the previous site was restored." >&2
  exit 1
fi

echo
echo "Installed release $(cat "$APP_DIR/RELEASE" 2>/dev/null || cat "$DOCROOT/.ss-release") on https://$DOMAIN"
echo "  App: $APP_DIR    Web root: $DOCROOT    Backup: $BK"
echo "  Cron (hPanel → Advanced → Cron Jobs, every 5 minutes):  $PHP_BIN $APP_DIR/bin/job.php due"
echo "  Status report:  $PHP_BIN $APP_DIR/bin/staging-check.php"
