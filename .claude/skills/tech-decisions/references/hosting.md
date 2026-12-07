# Hosting options

Pricing, free tiers, regions and limits change often. Verify them on the provider's current pricing page before quoting numbers, and date any figures you give.

## Contents

- Questions that decide hosting
- Categories compared
- Databases: managed vs self-hosted
- Small-team defaults
- Cost traps

---

## Questions that decide hosting

1. **Who will operate it?** Count hours per month the team can spend on servers, upgrades, backups and incidents. This usually settles the question.
2. **Where are the users?** Pick the closest region the provider offers. For Southeast Asia, that's usually Singapore. Check data-residency or privacy-law requirements (for example, the Philippines Data Privacy Act, GDPR, HIPAA).
3. **What shape is the workload?**
   - A request/response API or website fits almost anywhere.
   - Long-running connections (WebSockets, SSE), background workers, cron jobs or long tasks fit poorly on pure serverless.
   - Spiky or very low traffic fits serverless or scale-to-zero platforms.
   - Steady high traffic is often cheapest on reserved instances or a VPS.
   - Offline-first clients that sync later need a stable, always-on sync endpoint, idempotent APIs, and a durable database. Choose boring, reliable hosting over clever hosting.
4. **What's the budget**, both now and at 10× the current usage?
5. **What's the exit cost?** Standard containers and PostgreSQL move easily between providers. Proprietary runtimes, databases and queues don't.

## Categories compared

**PaaS** (Render, Railway, Fly.io, Heroku, DigitalOcean App Platform, Google App Engine)
- Upside: deploy from git or a Dockerfile; TLS, logs, rollbacks and scaling are handled; managed Postgres and Redis add-ons; minimal ops.
- Downside: more expensive per unit of compute than raw servers; limits on custom networking; platform quirks (sleeping free tiers, region availability).
- Fits: most small teams and most web apps and APIs. The default recommendation.

**Serverless and edge functions** (Vercel, Netlify, Cloudflare Workers, AWS Lambda, Google Cloud Functions)
- Upside: scale to zero; no servers to manage; excellent for frontends, static sites and spiky APIs; generous free tiers.
- Downside: cold starts; execution time limits; database connection exhaustion without a pooler or HTTP driver; poor fit for WebSockets and long jobs; costs can jump sharply with traffic or bandwidth; vendor-specific runtimes (edge APIs) limit library choice.
- Fits: Next.js and other frontends, marketing sites, lightweight APIs, and webhooks. Pair with a managed database that supports serverless connections.

**Managed containers** (Google Cloud Run, AWS App Runner / ECS Fargate, Azure Container Apps)
- Upside: run any container; autoscaling, optionally to zero; the cloud's IAM, networking and compliance come built in.
- Downside: more cloud configuration (IAM, VPC, secrets) than a PaaS; billing is harder to predict; a learning curve for the cloud console.
- Fits: teams already on a major cloud, or apps that need that cloud's managed services or compliance posture.

**VPS / bare metal** (Hetzner, DigitalOcean Droplets, Linode/Akamai, Vultr, OVH), optionally with a deploy tool such as Kamal, Coolify, Dokku, or Docker Compose
- Upside: the cheapest compute by far; full control; predictable flat pricing; no cold starts.
- Downside: you own OS patching, firewalls, TLS renewal, backups, monitoring, disk space and failover. The server is a single point of failure unless you build redundancy.
- Fits: cost-sensitive teams with someone comfortable in Linux; steady workloads; side projects. Always pair with off-server backups that have been restored at least once in a test.

**Kubernetes** (EKS, GKE, AKS, DigitalOcean Kubernetes, self-managed)
- Upside: a standard platform for many services; self-healing; a rich ecosystem; portable across clouds.
- Downside: high baseline cost and operational load (upgrades, ingress, certificates, RBAC, observability); slow onboarding; easy to misconfigure. See `complexity.md` for the adoption trigger.
- Fits: organizations with many services and a dedicated platform or ops capacity.

**On-premises / customer-site servers**
- Upside: works without internet; satisfies strict data-locality requirements; no recurring cloud bill.
- Downside: hardware failures, physical security, remote updates and backups are all yours; support visits cost money.
- Fits: deliberate offline-first or regulated deployments. Keep the on-site footprint minimal (for example, a local client with an embedded database that syncs to a cloud backend) rather than running full servers at each site.

## Databases: managed vs self-hosted

**Managed PostgreSQL / MySQL** (AWS RDS/Aurora, Google Cloud SQL, Azure Database, Neon, Supabase, Crunchy Bridge, PlanetScale, DigitalOcean, Render/Railway/Fly add-ons)
- Upside: automated backups and point-in-time recovery, minor-version patching, failover options, monitoring.
- Downside: costs more than the same resources on a VPS; extension and configuration limits; some serverless offerings have cold starts or connection limits.
- Recommendation: use a managed database by default. Losing data is the one failure a small team can't recover from, and managed backups are the cheapest insurance available.

**Self-hosted database on a VPS**
- Acceptable only when someone owns backups (automated, off-site, encrypted, and **restore-tested on a schedule**), upgrades and monitoring. Tools such as pgBackRest or WAL-G help.

**Embedded databases** (SQLite, with Litestream or LiteFS for replication; PGlite; DuckDB for analytics)
- Upside: zero network latency, zero ops, excellent for single-node apps, desktop or offline clients, and read-heavy sites.
- Downside: one writer at a time; scaling past one node needs replication tooling or a different design.

Prefer PostgreSQL unless there's a concrete reason not to. It covers relational data, JSON, full-text search, job queues and geospatial data well enough for most products, and every host supports it.

## Small-team defaults

These are starting points; adjust them to the facts from the questions above.

- **Web app + API + Postgres, small team:** a PaaS or managed container service in the region closest to users, a managed Postgres from the same provider or region with point-in-time recovery, an error tracker, and uptime checks.
- **Frontend-heavy (Next.js etc.):** a frontend platform (Vercel/Netlify/Cloudflare) for the UI, and the API wherever it best fits its workload. Watch bandwidth and function-invocation pricing.
- **Very tight budget, ops-comfortable developer:** one VPS with Docker plus Kamal/Coolify, a managed database (or self-hosted Postgres with tested off-site backups), and Cloudflare in front for DNS and TLS.
- **Already on AWS/GCP/Azure for other reasons:** use that cloud's managed containers and managed database rather than adding a second provider.

## Cost traps

- **Egress and bandwidth** charges, especially on hyperscalers and serverless frontends.
- **NAT gateways, load balancers and idle IP addresses** on AWS and GCP. These charge even when no workload runs.
- **Per-seat or per-active-user pricing** in managed services (auth, monitoring) that grows faster than revenue.
- **Free tiers that sleep or expire**, which cause cold-start latency or a surprise migration.
- **Log and metrics ingestion** costs in observability tools.
- **Function invocation, compute time and image optimization** charges on serverless platforms under bot traffic. Set spending limits or alerts on day one.
