# CI/CD

- **Pull request to `main`**: GitHub builds and tests everything. The live server is not touched.
- **Push or merge to `main`**: GitHub builds everything, then updates the VPS: the API first, then the site and the admin.

The VPS never builds anything (it has too little memory for that). If a new version doesn't start, the
previous one is put back. `.env` files and uploaded images are never touched. Before a database migration
a backup is saved in `/home/realo/.aboho-deploy/db-backups` (the last 7 are kept). A migration itself is
not undone when a version is put back.

## Setup (once)

On the VPS, as root:

```bash
git clone https://github.com/Rifatinfo/aboho-final.git /root/aboho-setup
bash /root/aboho-setup/deploy/setup-vps.sh
```

It prints a private key. Save it on GitHub under **Settings > Secrets and variables > Actions > New
repository secret** with the name `VPS_SSH_KEY`. The key can only run the deploy script, as user `realo`.

After changing `deploy.sh`, update it on the VPS:

```bash
git -C /root/aboho-setup pull && bash /root/aboho-setup/deploy/setup-vps.sh
```

## When something goes wrong

- Every deploy: GitHub > **Actions** > CI/CD. The last one is also in `/home/realo/.aboho-deploy/last-deploy.log`.
- "Files were edited directly on the VPS": make the change in git instead, then undo it on the VPS.
- Don't run `git pull` or `npm run build` in `/home/realo/aboho-final` by hand any more.
- In Webuzo, `NODE_ENV` must be `production` for all three apps: Webuzo uses its own setting when it starts them.
