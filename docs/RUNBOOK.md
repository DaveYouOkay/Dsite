# Runbook

Server: OVH VPS-2, Debian 13. Everything lives in `/opt/dsite/infra` and runs as the `deploy` user.

## 1. First-time server setup

1. **DNS** (OVH Manager › Domains › david-bezin.fr › DNS zone). Point these at the VPS IPv4, and add `AAAA` records too if you use IPv6:

   | Type | Name                 | Target |
   | ---- | -------------------- | ------ |
   | A    | `@` (david-bezin.fr) | VPS IP |
   | A    | `www`                | VPS IP |
   | A    | `stats`              | VPS IP |
   | A    | `status`             | VPS IP |
   | A    | `monitor`            | VPS IP |

   Remove any old `A`/`CNAME` records for these names that point to the shared hosting.

2. **Bootstrap the VPS** from your machine:

   ```bash
   scp infra/scripts/bootstrap-vps.sh debian@<VPS_IP>:
   ssh debian@<VPS_IP> 'sudo bash bootstrap-vps.sh'
   ssh deploy@<VPS_IP>   # in a NEW terminal: confirm you can still log in
   ```

3. **Secrets on the server** (as `deploy`). Copy the infra files first, either by letting the first CI deploy do it or manually with `rsync -az infra/ deploy@<VPS_IP>:/opt/dsite/infra/`, then:

   ```bash
   cd /opt/dsite/infra
   cp proxy/.env.example proxy/.env          && nano proxy/.env
   cp portfolio/.env.example portfolio/.env  && nano portfolio/.env
   openssl rand -base64 32   # use for UMAMI_DB_PASSWORD and UMAMI_APP_SECRET
   chmod 600 */.env
   ```

4. **Registry access.** New GHCR packages are private. Either make `dsite-web` and `dsite-api` public (GitHub › Packages › Settings), or log in on the VPS with a classic token that has only `read:packages`:

   ```bash
   echo <TOKEN> | docker login ghcr.io -u <github-user> --password-stdin
   ```

5. **GitHub repo settings**
   - _Secrets_ (Settings › Secrets and variables › Actions):
     - `DEPLOY_HOST`: the VPS IP or hostname.
     - `DEPLOY_SSH_KEY`: the private key of a **new** key pair made only for CI. Generate it with `ssh-keygen -t ed25519 -f dsite-deploy -N ""` and append `dsite-deploy.pub` to `/home/deploy/.ssh/authorized_keys`.
     - `DEPLOY_KNOWN_HOSTS`: the output of `ssh-keyscan <VPS_IP>`.
   - _Variables_: `SITE_URL=https://david-bezin.fr`, and `PUBLIC_UMAMI_WEBSITE_ID` once you have it (step 7).
   - _Environments_: create `production`. You can optionally require your own approval before each deploy.

6. **First deploy:** push to `main`, or use Actions › Deploy › Run workflow. Caddy fetches the TLS certificates automatically on the first request.

7. **Umami:** open https://stats.david-bezin.fr. The default login is `admin` / `umami`, so **change it immediately**. Then go to Settings › Websites › Add `david-bezin.fr`, copy the Website ID into the GitHub variable `PUBLIC_UMAMI_WEBSITE_ID`, and re-run the deploy.

8. **Uptime Kuma:** open https://status.david-bezin.fr, create the admin account, then add HTTP monitors for `https://david-bezin.fr/` and `https://david-bezin.fr/api/health`, with email notifications.

9. **Beszel (server monitoring):** open https://monitor.david-bezin.fr and create the admin account. Click **Add System**, choose **Docker**, name it `vps`, and set the host to `/beszel_socket/beszel.sock`. Copy the **public key** and **token** it shows into `BESZEL_KEY` and `BESZEL_TOKEN` in `portfolio/.env`, then restart the agent:

   ```bash
   cd /opt/dsite/infra/portfolio && docker compose --env-file .env --env-file .image.env up -d beszel-agent
   ```

   Until those two values are set, the agent keeps restarting; that is expected. Under Settings › Notifications you can add alerts (e.g. RAM or disk above 90%).

10. **Search Console:** add the domain property, then submit `https://david-bezin.fr/sitemap-index.xml`.

## 2. Day-to-day

| Task                              | How                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------- |
| Deploy                            | `git push` to `main`                                                             |
| Roll back to the previous version | `ssh deploy@<VPS_IP> /opt/dsite/infra/scripts/rollback.sh`                       |
| Roll back to a specific commit    | `… rollback.sh <commit-sha>`                                                     |
| Logs                              | `cd /opt/dsite/infra/portfolio && docker compose logs -f api`                    |
| Status                            | `docker ps` (all containers should be `healthy`)                                 |
| Manual compose commands           | `docker compose --env-file .env --env-file .image.env <cmd>`                     |
| Update Umami / Kuma / Postgres    | Bump the tag in `compose.yml` or `.env`, push, and check the release notes first |

## 3. Backups and restore

- Every night at 03:00, Umami's Postgres data, Uptime Kuma's data and Beszel's data are archived to `infra/portfolio/backups/` (7 days kept). The database is briefly stopped during the snapshot so the copy is consistent.
- **Off-site copy:** set the `BACKUP_SSH_*` variables to send each archive to the OVH shared hosting over SFTP. SSH/SFTP access depends on your hosting plan, so check it in the OVH Manager › Hosting › FTP-SSH. OVH's own _Automated Backup_ of the VPS is a third layer.
- Run a backup now: `docker compose --env-file .env --env-file .image.env exec backup backup`
- Restore:
  ```bash
  cd /opt/dsite/infra/portfolio
  docker compose --env-file .env --env-file .image.env stop umami db kuma beszel
  mkdir -p /tmp/restore && tar -xzf backups/portfolio-<date>.tar.gz -C /tmp/restore
  # copy each folder back into its volume, e.g.:
  docker run --rm -v portfolio_umami-db:/target -v /tmp/restore/backup/umami-db:/src alpine \
    sh -c 'rm -rf /target/* && cp -a /src/. /target/'
  docker compose --env-file .env --env-file .image.env up -d
  ```

## 4. Adding another project to the VPS

1. Give the project its own compose stack (e.g. `/opt/<project>`). Its public services join the external `proxy` network with a unique alias.
2. Add `infra/proxy/sites/<project>.caddy` **in this repo**: this repo owns the shared proxy, and its deploy `rsync --delete` would remove site files it doesn't know about.
3. Add DNS records and push. Caddy reloads and fetches certificates automatically.

## 5. Security checklist

- [ ] `PasswordAuthentication no` and root login disabled (done by the bootstrap script)
- [ ] ufw: only 22, 80 and 443 are open (`sudo ufw status`)
- [ ] Umami default password changed
- [ ] `.env` files are `chmod 600` and never committed
- [ ] Postgres only on the `internal` network (it is never published)
