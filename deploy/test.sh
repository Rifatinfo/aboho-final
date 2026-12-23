#!/usr/bin/env bash
# Tries deploy.sh on Linux against a small fake server in a temporary folder.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
T=$(mktemp -d)
export SITE_HOME="$T/home" HEALTH_TRIES=6
export NODE_BIN; NODE_BIN=$(dirname "$(readlink -f "$(command -v node)")")
LIVE="$SITE_HOME/aboho-final"
SRC="$T/src"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t

live_pids() { for p in $(pgrep -u "$(id -u)" .); do case $(readlink "/proc/$p/cwd" 2>/dev/null || true) in "$LIVE"/*) echo "$p";; esac; done; }
cleanup() { kill -9 $(live_pids) 2>/dev/null || true; rm -rf "$T"; }
trap cleanup EXIT

ok()    { echo "ok   - $1"; }
# "::error::" makes GitHub show the reason on the run's summary page.
report() { echo "FAIL - $1"; tail -n 40 "$T/out" 2>/dev/null || true; echo "::error::$1%0A$(tail -n 25 "$T/out" 2>/dev/null | sed 's/%/%25/g; s/$/%0A/' | tr -d '\r\n')"; }
fail()  { trap - ERR; report "$1"; exit 1; }
trap 'report "line $LINENO: $BASH_COMMAND"' ERR
check() { local name=$1; shift; if "$@"; then ok "$name"; else fail "$name"; fi; }
serves() { [ "$(curl -s "http://127.0.0.1:$1/")" = "$2" ]; }
copies() { [ "$(for p in $(pgrep -u "$(id -u)" -f '^node app.js'); do readlink "/proc/$p/cwd"; done | grep -c "^$LIVE/$1$")" = "$2" ]; }

# A fake app answers "<version> <NODE_ENV>"; version "broken" doesn't start.
make_build() { # folder version
  local app
  for app in abaha-server abaha-client admin; do
    mkdir -p "$1/$app/node_modules/prisma/build" "$1/$app/dist" "$1/$app/.next" "$1/$app/src/generated"
    echo "$2" | tee "$1/$app/dist/version" > "$1/$app/.next/version"
    echo 'process.exit(0)' > "$1/$app/node_modules/prisma/build/index.js"
  done
}
commit() { (cd "$SRC" && echo "$1" > version.txt && git add -A && git commit -qm "$1" && git rev-parse HEAD); }
deploy() { # part version sha [force]
  rm -rf "$T/b"; mkdir "$T/b"; make_build "$T/b" "$2"
  git -C "$SRC" update-ref refs/heads/deploy "$3"
  git -C "$SRC" bundle create -q "$T/b/source.bundle" refs/heads/deploy
  tar -czf - -C "$T/b" . | SSH_ORIGINAL_COMMAND="$1 $3 ${4:-}" bash "$HERE/deploy.sh" > "$T/out" 2>&1
}

mkdir -p "$SRC" "$SITE_HOME"
git init -q -b main "$SRC"
for spec in abaha-server:dist:31007 abaha-client:.next:31005 admin:.next:31006; do
  IFS=: read -r app dir port <<< "$spec"
  mkdir -p "$SRC/$app"
  cat > "$SRC/$app/app.js" <<EOF
const v = require("fs").readFileSync("$dir/version", "utf8").trim();
if (v === "broken") process.exit(1);
const s = require("http").createServer((q, r) => r.end(v + " " + process.env.NODE_ENV));
s.on("error", () => setInterval(() => {}, 1000)); // like the real API's leftover copies
s.listen($port);
EOF
  printf '{\n  "scripts": {\n    "start": "node app.js -p %s"\n  }\n}\n' "$port" > "$SRC/$app/package.json"
done
mkdir "$SRC/cdn-all-images"; echo a > "$SRC/cdn-all-images/a.jpg"
printf 'node_modules\ndist\n.next\n.env\ngenerated\n' > "$SRC/.gitignore"
one=$(commit one)

git clone -q "$SRC" "$LIVE"
make_build "$LIVE" old
printf 'PORT=31007\nSECRET=keep\n' > "$LIVE/abaha-server/.env"
echo upload > "$LIVE/cdn-all-images/upload.jpg"
for i in 1 2 3; do (cd "$LIVE/abaha-server" && NODE_ENV=development setsid node app.js >/dev/null 2>&1 &); done
sleep 1
check "starts with 3 leftover copies" copies abaha-server 3

rm "$SRC/cdn-all-images/a.jpg"; two=$(commit two)
deploy web v2 "$two" && fail "web before api must be refused"; ok "web before api is refused"
deploy api v2 "$two" || fail "api deploy"
check "api: new version, production mode" serves 31007 "v2 production"
check "api: one copy left" copies abaha-server 1
check "source updated" grep -q two "$LIVE/version.txt"
check "uploaded image kept" test -f "$LIVE/cdn-all-images/upload.jpg"
check "image removed from git kept" test -f "$LIVE/cdn-all-images/a.jpg"
check ".env kept" grep -q keep "$LIVE/abaha-server/.env"
deploy web v2 "$two" || fail "web deploy"
check "site updated" serves 31005 "v2 production"
check "admin updated" serves 31006 "v2 production"

three=$(commit three)
deploy api broken "$three" && fail "broken build must fail"; ok "broken build is reported"
check "previous version is back" serves 31007 "v2 production"
check "previous source is back" grep -q two "$LIVE/version.txt"

echo edited >> "$LIVE/admin/app.js"
deploy api v3 "$three" && fail "edits on the server must stop the deploy"; ok "edits on the server stop the deploy"
git -C "$LIVE" checkout -q -- admin/app.js

deploy api v3 "$three" || fail "deploy after a failed one"
check "next deploy works" serves 31007 "v3 production"
deploy api v1 "$one" && fail "going back must be refused"; ok "going back is refused"
deploy api v1 "$one" force || fail "forced deploy"
check "force goes back" serves 31007 "v1 production"

SSH_ORIGINAL_COMMAND='api $(id) x' bash "$HERE/deploy.sh" > "$T/out" 2>&1 </dev/null && fail "bad input must be refused"
ok "bad input is refused"
echo "All passed"
