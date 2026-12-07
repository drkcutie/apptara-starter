# Premature complexity catalog

Each entry gives the simpler default, the problem the heavier option actually solves, and the signal that justifies adopting it. A "trigger" is something you can measure or observe today, not a forecast. When the user proposes one of these, check whether the trigger is present. If it isn't, recommend the simpler default and name the trigger so they know when to revisit.

## Contents

- Architecture: microservices, event-driven architecture, event sourcing/CQRS, multi-tenancy isolation
- Infrastructure: Kubernetes, multi-region, infrastructure as code
- Data: caches, message queues, search engines, NoSQL, read replicas, sharding
- API and frontend: GraphQL, microfrontends, SSR/edge rendering, separate BFFs
- Process: monorepo tooling, custom internal frameworks

---

## Architecture

**Microservices**
- Simpler default: a modular monolith with clear internal module boundaries and one deployable.
- What they solve: independent deployment and scaling for teams that block each other, plus fault isolation.
- Cost: network calls replace function calls, distributed transactions, versioned inter-service contracts, tracing, per-service CI/CD, and local development that needs the whole fleet.
- Trigger: multiple teams frequently blocked on each other's deploys, or one component with very different scaling or runtime needs (GPU work, a hot path at 100× the traffic of the rest).

**Event-driven architecture between components**
- Simpler default: direct function calls inside one process; a database outbox table if work must happen after commit.
- Trigger: genuinely asynchronous workflows across independently deployed systems, or consumers that must not slow down the producer.

**Event sourcing / CQRS**
- Simpler default: ordinary tables plus an append-only history or audit table for the entities that need history.
- Cost: rebuilding projections, versioning event schemas forever, harder ad-hoc queries, steep onboarding.
- Trigger: the business genuinely needs to reconstruct past states or replay decisions (finance ledgers, regulated audit), and an audit table isn't enough.

**Database-per-tenant or schema-per-tenant**
- Simpler default: a shared schema with a `tenant_id` column, enforced in queries or with row-level security.
- Trigger: contractual or regulatory isolation requirements, or a few huge tenants whose load hurts everyone else.

## Infrastructure

**Kubernetes**
- Simpler default: a PaaS or managed container service (see `hosting.md`), or a single VPS with Docker plus a deploy tool.
- What it solves: scheduling many services across many machines with self-healing, plus a standard platform for large organizations.
- Cost: cluster upgrades, networking, ingress, certificates, secrets, RBAC, and observability. A managed control plane (EKS, GKE, AKS) still leaves most of this to you, and the cluster has a baseline cost before any workload runs.
- Trigger: many services (roughly 10 or more) with a platform team or dedicated ops person, or a hard requirement for portability across clouds that a simpler container platform can't meet.
- "We'll have to migrate later anyway" is not a trigger. Containerized apps on a PaaS move to Kubernetes later with modest effort, while running Kubernetes early costs time every week from day one.

**Multi-region deployment**
- Simpler default: one region close to most users, plus tested backups (and optionally a cross-region backup copy).
- Trigger: measured latency complaints from a distant user base, or an availability target (contractual SLA) that one region can't meet.

**Infrastructure as code (Terraform, Pulumi, CDK)**
- This one is often worth it early when the infrastructure spans more than a few manually configured resources, because it makes environments reproducible. For a single PaaS app, the platform's config file (`fly.toml`, `render.yaml`) already serves this purpose.

## Data

**A cache (Redis, Memcached, a CDN for APIs)**
- Simpler default: database indexes, query tuning, and HTTP caching headers.
- Cost: invalidation bugs, stale data, another service to run.
- Trigger: a profiled hot read path that is still too slow after query tuning, or an expensive computation with a tolerable staleness window.

**A message queue (RabbitMQ, Kafka, SQS)**
- Simpler default: a database-backed job queue (pg-boss, Graphile Worker, Solid Queue, Oban, Celery with a database broker) or the platform's built-in cron and workers.
- Trigger: throughput that the database queue measurably can't sustain, fan-out to many independent consumers, or streaming and replay requirements (Kafka).

**A search engine (Elasticsearch, OpenSearch, Meilisearch, Typesense)**
- Simpler default: PostgreSQL full-text search, trigram indexes (`pg_trgm`), or `ILIKE` on small tables.
- Trigger: relevance tuning, typo tolerance, faceting or search volume that the database handles poorly in measurements.

**NoSQL as the primary store**
- Simpler default: PostgreSQL (with `jsonb` for flexible fields) or SQLite for single-node or embedded apps.
- Trigger: an access pattern that relational databases handle badly at your actual scale (massive write throughput on simple keys, global low-latency key-value access).

**Read replicas or sharding**
- Simpler default: a bigger database instance, indexes, and connection pooling. Vertical scaling goes very far.
- Trigger: the largest reasonable instance is saturated after tuning.

## API and frontend

**GraphQL**
- Simpler default: REST or RPC-style JSON endpoints with shared schemas (for example, Zod or OpenAPI contracts), or tRPC when both ends are TypeScript.
- What it solves: many different clients needing different shapes of the same graph of data, especially third-party clients.
- Cost: resolver N+1 queries, caching difficulty, query cost limits, and authorization at the field level.
- Trigger: multiple independent clients with divergent data needs, or a public API where consumers choose their fields.

**Microfrontends**
- Simpler default: one frontend app with feature folders and shared components.
- Trigger: several independent teams shipping parts of the same UI on separate release schedules.

**SSR, edge rendering, streaming**
- Simpler default: a static site or a client-rendered SPA for internal and admin tools; SSR for public pages that need SEO or fast first paint.
- Trigger: SEO requirements, measured first-load performance problems, or personalization at the edge.

**A separate backend-for-frontend layer**
- Trigger: clients with materially different needs that a single API serves poorly.

## Process

**Monorepo build orchestration (Nx, Turborepo, Bazel)**
- Simpler default: package-manager workspaces (npm, pnpm, yarn) with plain scripts.
- Trigger: CI or local builds slow enough that caching and task graphs pay for the added configuration.

**Custom internal frameworks or abstraction layers**
- Simpler default: use the chosen framework directly, and extract a shared helper after the third real duplication.
- Trigger: proven, repeated variation that the underlying framework can't express cleanly.
