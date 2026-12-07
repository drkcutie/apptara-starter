# Deploy with Docker Compose on one server per environment

Every environment runs the same two images (API and web, built from `apps/*/Dockerfile`) with Docker Compose: `compose.yml` is the base, `compose.dev.yml` adds local credentials, ports and seeding, and `compose.prod.yml` swaps builds for images in GitHub Container Registry, adds Caddy for HTTPS and routing, and restarts services on failure. Kubernetes, a PaaS and Vercel were rejected: one server per environment is enough until load says otherwise, and Compose keeps local and production identical.

## How it works

- `.github/workflows/deploy.yml` builds both images, pushes them as `ghcr.io/<owner>/<repo>-api:<commit sha>` and `-web:<commit sha>`, writes the server's `.env` from the GitHub Environment, copies `compose.yml`, `compose.prod.yml` and `Caddyfile`, then runs `docker compose up --wait`.
- Merging to `main` deploys staging. Production is deployed by hand from a release tag: `pnpm run deploy:production v1.2.3` (runs `gh workflow run deploy.yml --field environment=production --ref v1.2.3`; the workflow refuses non-tag refs).
- The one-shot `migrate` service must exit successfully before `api` starts, so a failed migration fails the deploy and leaves the API unstarted.
- Caddy serves `SITE_ADDRESS` over HTTPS with automatic certificates, routes `/api/*` to the API (prefix stripped) and everything else to the web app.
- `.github/workflows/backup.yml` runs nightly: it streams `pg_dump` from the production server to the runner, restores it into a scratch PostgreSQL 19 container to prove it is usable, encrypts it and keeps it as a 30-day workflow artifact.
- `pnpm test:deploy` (also the `compose-prod` CI job) builds the images and checks the production stack locally: HTTPS through Caddy, routing, the migrate gate and backup restore.

## Setting up an environment

Server: Docker with Compose v2.24 or later, ports 80 and 443 open, DNS for `SITE_ADDRESS` pointing at it, and a deploy user in the `docker` group.

GitHub Environments `staging` and `production` (restrict `production` to tags matching `v*`):

| Kind | Name |
|---|---|
| Secret | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan <host>`), `POSTGRES_PASSWORD`, `DATABASE_URL`, `BACKUP_PASSPHRASE` |
| Variable | `DEPLOY_PATH`, `SITE_ADDRESS`, `POSTGRES_USER`, `POSTGRES_DB` |

## Restoring a backup

Download the artifact from the Backup run, then:

```sh
gpg --decrypt production-<run id>.dump.gpg > backup.dump
docker compose -f compose.yml -f compose.prod.yml exec -T postgres sh -c 'pg_restore --clean --if-exists --no-owner --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"' < backup.dump
```

## Consequences

- Backups live as encrypted GitHub artifacts for 30 days; moving them to object storage is a later change if retention needs grow.
- Deploys have a short restart window per service; zero-downtime rollout is not attempted.
- Rolling back means re-running the Deploy workflow on an earlier tag; migrations are forward-only, so a rollback must stay compatible with the newer schema.
