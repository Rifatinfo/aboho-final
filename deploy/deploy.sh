#!/usr/bin/env bash
# Puts a build made by GitHub Actions live. Installed on the VPS as
# /usr/local/bin/aboho-deploy by setup-vps.sh; after changing this file, run
# setup-vps.sh again. It runs as the site's own user, never as root.
#
# Called over SSH as:  <api|web> <commit> [force]   with the build on stdin.
# If the new version doesn't start, the previous one is put back.
# Never touched: .env files and uploaded images.
set -euo pipefail

export HOME="${SITE_HOME:-/home/realo}"
APP_DIR="${APP_DIR:-$HOME/aboho-final}"
NODE_BIN="${NODE_BIN:-/usr/local/apps/nodejs22/bin}"
STATE="$HOME/.aboho-deploy"
STAGE="$STATE/stage"
export PATH="$NODE_BIN:/usr/local/bin:/usr/bin:/bin:/usr/local/sbin:/usr/sbin:/sbin"

say()  { printf '\n==> %s\n' "$*"; }
warn() { printf 'WARNING: %s\n' "$*"; }
die()  { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

live_git() { git -c core.fileMode=false -C "$APP_DIR" "$@"; }

domain() {
  case $1 in
    abaha-server) echo api.aboho.net ;;
    abaha-client) echo aboho.net ;;
    admin) echo admin.aboho.net ;;
  esac
}

items() {
  if [ "$1" = abaha-server ]; then echo "node_modules dist src/generated"; else echo "node_modules .next"; fi
}

# ── Processes ─────────────────────────────────────────────
app_port() {
  if [ "$1" = abaha-server ]; then
    sed -nE 's/^[[:space:]]*PORT[[:space:]]*=[[:space:]]*"?([0-9]+).*/\1/p' "$APP_DIR/$1/.env" | tail -1
  else
    sed -nE 's/.*"start":.*-p ([0-9]+).*/\1/p' "$APP_DIR/$1/package.json"
  fi
}

# Every process of this user working in the app's folder. This also finds old
# copies that the hosting panel left running.
app_pids() {
  local p
  for p in $(pgrep -u "$(id -u)" . || true); do
    if [ "$(readlink "/proc/$p/cwd" 2>/dev/null || true)" = "$APP_DIR/$1" ]; then echo "$p"; fi
  done
}

stop_app() {
  local pids i
  pids=$(app_pids "$1" | xargs)
  [ -n "$pids" ] || return 0
  echo "Stopping $1 (processes: $pids)"
  kill $pids 2>/dev/null || true
  # The API gives itself 10 seconds to finish open requests.
  for i in $(seq 1 24); do
    [ -n "$(app_pids "$1")" ] || return 0
    sleep 0.5
  done
  pids=$(app_pids "$1" | xargs)
  if [ -n "$pids" ]; then kill -9 $pids 2>/dev/null || true; sleep 1; fi
}

# Same command and log file as the hosting panel (Webuzo) uses, except that it
# always runs in production mode.
start_app() {
  local app=$1 log
  log=$(ls -t "$HOME/$(domain "$app")"_*.log 2>/dev/null | head -1 || true)
  log=${log:-$HOME/$(domain "$app").log}
  mkdir -p "$HOME/tmp"
  env -i HOME="$HOME" USER="$(id -un)" LANG=C.UTF-8 PATH="$PATH" setsid sh -c \
    "cd $APP_DIR/$app && export PATH=$PATH && export TMPDIR=$HOME/tmp && export NODE_ENV=production && npm start >> $log 2>&1 &" \
    </dev/null >/dev/null 2>&1 9>&-
  LOG=$log
}

# Any answer below 500 counts: the admin redirects to its login page.
healthy() {
  local port code i
  port=$(app_port "$1")
  for i in $(seq 1 "${HEALTH_TRIES:-40}"); do
    sleep 1
    code=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "http://127.0.0.1:$port/" || true)
    if [ "${code:-000}" -ge 200 ] && [ "$code" -lt 500 ]; then return 0; fi
  done
  return 1
}

# ── Files ─────────────────────────────────────────────────
swap_in() {
  local app=$1 item
  rm -rf "$STATE/prev/$app"
  for item in $(items "$app"); do
    mkdir -p "$(dirname "$STATE/prev/$app/$item")" "$(dirname "$APP_DIR/$app/$item")"
    if [ -e "$APP_DIR/$app/$item" ]; then mv "$APP_DIR/$app/$item" "$STATE/prev/$app/$item"; fi
    mv "$STAGE/$app/$item" "$APP_DIR/$app/$item"
  done
}

swap_back() {
  local app=$1 item
  for item in $(items "$app"); do
    [ -e "$STATE/prev/$app/$item" ] || continue
    rm -rf "${APP_DIR:?}/$app/$item"
    mv "$STATE/prev/$app/$item" "$APP_DIR/$app/$item"
  done
}

# Moves the live source files to a commit. Images that exist on the server are
# kept even when the commit doesn't have them.
set_source() {
  local images="$STATE/images"
  rm -rf "$images"
  cp -al "$APP_DIR/cdn-all-images" "$images"
  live_git reset -q --hard "$1"
  mkdir -p "$APP_DIR/cdn-all-images"
  cp -an "$images/." "$APP_DIR/cdn-all-images/" || true
  rm -rf "$images"
}

release() {
  local app=$1
  say "Releasing $app"
  stop_app "$app"
  swap_in "$app"
  if [ "$app" = abaha-server ]; then set_source "$SHA"; fi
  start_app "$app"
  if healthy "$app"; then
    echo "$app is running on port $(app_port "$app")"
    return 0
  fi
  warn "$app did not start. Last lines of its log:"
  tail -n 30 "$LOG" || true
  warn "Putting the previous version back."
  stop_app "$app"
  swap_back "$app"
  if [ "$app" = abaha-server ]; then set_source "$PREVIOUS"; fi
  start_app "$app"
  if healthy "$app"; then die "$app: the new version failed, the previous one is running again."; fi
  die "$app: the new version failed and the previous one doesn't answer either. Log: $LOG"
}

# ── Database ──────────────────────────────────────────────
migrate() {
  local url dir="$STATE/db-backups"
  say "Database"
  cp -p "$APP_DIR/abaha-server/.env" "$STAGE/abaha-server/.env"
  cd "$STAGE/abaha-server"
  if node node_modules/prisma/build/index.js migrate status; then
    cd /
    return 0
  fi
  mkdir -p "$dir"
  chmod 700 "$dir"
  # pg_dump doesn't know Prisma's own "schema" option.
  url=$(node -e '
    require("dotenv").config({ quiet: true });
    const u = new URL(process.env.DATABASE_URL); u.searchParams.delete("schema"); console.log(u.href)')
  (umask 077; PGCONNECT_TIMEOUT=15 pg_dump -Fc -d "$url" -f "$dir/$(date +%Y%m%d-%H%M%S).dump") ||
    die "The database needs a migration but could not be backed up. Nothing was changed."
  echo "Backup saved in $dir"
  find "$dir" -name '*.dump' | sort -r | tail -n +8 | xargs -r rm -f
  node node_modules/prisma/build/index.js migrate deploy || die "The migration failed. The live code was not changed."
  cd /
}

main() {
  local part=${1:-} force=${3:-} apps app changed foreign
  SHA=${2:-}
  case $part in
    api) apps="abaha-server" ;;
    web) apps="abaha-client admin" ;;
    *) die "Usage: <api|web> <commit> [force]" ;;
  esac
  [[ $SHA =~ ^[0-9a-f]{40}$ ]] || die "Invalid commit."
  [ -z "$force" ] || [ "$force" = force ] || die "Invalid option."
  [ "$(id -u)" -ne 0 ] || die "Must not run as root."

  cd /
  mkdir -p "$STATE"
  exec 9>"$STATE/lock"
  flock -w 60 9 || die "Another deploy is still running."
  # A dropped SSH connection must not stop a half-finished swap: ignore it, and
  # keep the output going to a file.
  trap '' HUP PIPE
  exec > >(exec tee -p "$STATE/last-deploy.log" 9>&-) 2>&1

  say "Receiving the build"
  rm -rf "$STAGE"
  mkdir -p "$STAGE"
  tar -xzf - -C "$STAGE" --no-same-owner
  for app in $apps; do
    [ -d "$STAGE/$app/node_modules" ] || die "The build is incomplete: $app"
    [ -n "$(app_port "$app")" ] || die "No port found for $app."
  done

  PREVIOUS=$(live_git rev-parse HEAD)
  echo "Live now:  $PREVIOUS"
  echo "Deploying: $SHA ($part)"

  if [ "$part" = api ]; then
    foreign=$(find "$APP_DIR" -path '*/node_modules' -prune -o ! -user "$(id -un)" -print -quit)
    [ -z "$foreign" ] || die "Some files belong to another user (e.g. $foreign). Run as root: chown -R $(id -un): $APP_DIR"
    live_git fetch -q "$STAGE/source.bundle" "+refs/heads/deploy:refs/aboho/deploy"
    [ "$(live_git rev-parse refs/aboho/deploy)" = "$SHA" ] || die "The build doesn't belong to $SHA."
    changed=$(live_git status --porcelain --untracked-files=no -- . ':!cdn-all-images' ':!*package-lock.json')
    [ -z "$changed" ] || die "Files were edited directly on the VPS and would be lost. Commit or undo them first:
$changed"
    if [ -z "$force" ] && ! live_git merge-base --is-ancestor "$PREVIOUS" "$SHA"; then
      die "The VPS has commits that are not in this version of main. Merge them first, or run the workflow by hand with 'force'."
    fi
    migrate
  else
    [ "$PREVIOUS" = "$SHA" ] || die "Deploy 'api' of this commit first."
  fi

  for app in $apps; do release "$app"; done
  rm -rf "$STAGE"
  say "Done: $part $SHA is live"
}

# With a restricted SSH key the arguments arrive in SSH_ORIGINAL_COMMAND.
if [ $# -eq 0 ] && [ -n "${SSH_ORIGINAL_COMMAND:-}" ]; then
  read -ra request <<< "$SSH_ORIGINAL_COMMAND"
  set -- "${request[@]}"
fi
main "$@"
