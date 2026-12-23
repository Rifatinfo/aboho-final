#!/usr/bin/env bash
# One-time setup, run as root on the VPS from the folder holding deploy.sh.
# Safe to run again, e.g. after deploy.sh changed: it then keeps the same key.
set -euo pipefail

SITE_USER=realo
APP_DIR=/home/realo/aboho-final
KEY=/root/.ssh/aboho_github_actions
HERE=$(cd "$(dirname "$0")" && pwd)

[ "$(id -u)" -eq 0 ] || { echo "Run this as root."; exit 1; }
[ -d "$APP_DIR/.git" ] || { echo "$APP_DIR not found."; exit 1; }

install -o root -g root -m 755 "$HERE/deploy.sh" /usr/local/bin/aboho-deploy
# Files that root's own git commands left behind.
chown -R "$SITE_USER:$SITE_USER" "$APP_DIR"

install -d -m 700 /root/.ssh
touch /root/.ssh/authorized_keys
chmod 600 /root/.ssh/authorized_keys
if grep -q ' aboho-github-actions$' /root/.ssh/authorized_keys; then
  echo "Deploy script updated. The key was already set up."
  exit 0
fi

rm -f "$KEY" "$KEY.pub"
ssh-keygen -q -t ed25519 -N '' -C aboho-github-actions -f "$KEY"
# This key can do one thing only: run the deploy script, as the site's user.
[ -z "$(tail -c1 /root/.ssh/authorized_keys)" ] || echo >> /root/.ssh/authorized_keys
printf 'restrict,command="/usr/sbin/runuser -u %s -- /usr/local/bin/aboho-deploy" %s\n' \
  "$SITE_USER" "$(cat "$KEY.pub")" >> /root/.ssh/authorized_keys

echo
echo "Copy everything below, including the BEGIN and END lines, into the GitHub"
echo "secret VPS_SSH_KEY. Don't share it or send it in a chat or screenshot."
echo
cat "$KEY"
rm -f "$KEY" "$KEY.pub"
