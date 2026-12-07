# Libraries: evaluating, choosing, or building

## Contents

- When a library is the right call, and when it isn't
- Evaluation checklist
- How to check quickly
- Well-known options by category
- Red flags

---

## When a library is the right call, and when it isn't

A library is borrowed expertise: its maintainers have already hit the edge cases, received the security reports, and handled the platform quirks. Using one costs a dependency to keep updated, an API to learn, and some loss of control.

**Strongly prefer a library** when the problem is:
- **Security-sensitive.** Auth, sessions, password hashing, crypto, JWT handling, CSRF protection, HTML sanitization, file upload validation. Mistakes here are silent until exploited.
- **Full of edge cases.** Dates and timezones (DST, leap seconds, locale formatting), money (floating point, rounding, allocation), Unicode, CSV and spreadsheet parsing (quoting, encodings, BOMs), email address validation, URL parsing, PDF generation.
- **Standardized protocol work.** OAuth/OIDC, SAML, WebAuthn, payments, email delivery (DKIM/SPF via a provider), push notifications.
- **Infrastructure plumbing.** Database migrations, connection pooling, rate limiting, retries with backoff and jitter, job queues, structured logging, request validation.

**Prefer writing it yourself** when:
- It is **domain logic**: your pricing, discount, permission, inventory or workflow rules. Keep these in plain, well-tested code that you own. A rules engine or generic workflow library usually obscures them.
- It is **small and stable**: under about 50 lines, with no hidden edge cases, and unlikely to change. A dependency for `isEven`, `leftPad`, or a two-line debounce costs more than it saves.
- **The platform now does it**: `fetch`, `AbortController`, `structuredClone`, `Intl.DateTimeFormat`/`Intl.NumberFormat`, `crypto.randomUUID`, `URL`/`URLSearchParams`, `Array.prototype.toSorted`/`groupBy`, `node:test`, and native `--env-file` support. Check whether the runtime version in use supports the feature.
- **Every candidate fails the checklist** below, and the problem is bounded enough to own.

**Middle ground:** use the library behind a thin module you own, but only when you expect to replace it or need to adapt its API to your domain. Don't wrap every dependency by reflex; pass-through wrappers add indirection without benefit.

**Buying a service** (Auth0/Clerk for auth, Stripe for payments, Resend/Postmark for email, Sentry for errors) is the same decision one level up. You trade a monthly bill and vendor lock-in for zero maintenance. For a small team, paying for a non-differentiating capability is often the cheapest option. Check the price at the user's projected scale, the data residency, and how hard it is to export data and leave.

## Evaluation checklist

Score each candidate on these points, and verify them instead of recalling:

1. **Maintenance**: a release or meaningful commit in the last ~6–12 months, issues and security reports getting responses, and more than one active maintainer (low "bus factor" risk). A finished, tiny library can be stable without recent commits, so judge by the size of the problem.
2. **Adoption**: weekly downloads, dependents, and use by projects you'd trust. Popularity isn't quality, but it means bugs get found and answers exist.
3. **Compatibility**: works with the project's runtime and framework versions (ESM/CJS, Node/Bun/Deno/edge runtimes, React server components, Python version), and has first-class TypeScript types where relevant.
4. **Security history**: past CVEs and how quickly they were fixed. Run `npm audit` or check GitHub security advisories / OSV.
5. **Dependency weight**: transitive dependency count and install size; bundle size for frontend code (bundlephobia, pkg-size). Every transitive dependency is supply-chain exposure.
6. **License**: MIT/Apache-2.0/BSD are safe defaults. Flag GPL/AGPL for proprietary distribution, and source-available or "fair code" licenses for commercial use.
7. **Documentation and API quality**: current docs that match the latest version, migration guides between major versions, and an API that fits how the project already works.
8. **Lock-in and exit cost**: how much of the codebase would change to replace it? Standards-based libraries (OpenTelemetry, OIDC, SQL) are easier to leave than proprietary ones.
9. **Fit with the existing stack**: does a library already in the project cover this? Does the framework have an official or blessed plugin? An ecosystem-standard choice integrates better than a marginally better outsider.

## How to check quickly

```bash
# npm: latest version, last publish, maintainers, license, dependencies
npm view <pkg> version time.modified maintainers license dependencies
npm view <pkg> dist-tags     # stable `latest` vs `next`/`beta`/`canary` pre-releases
npm view <pkg> peerDependencies engines   # does it fit our runtime/framework versions?

# Runtime/framework support windows (LTS, end-of-life dates)
curl -s https://endoflife.date/api/nodejs.json | head -c 600
npm ls <pkg>            # is it already installed (perhaps transitively)?
npm audit               # known vulnerabilities in the current tree

# Python
pip index versions <pkg>
pip show <pkg>
```

Also check the GitHub repo (recent releases, open/closed issue ratio, archived status, deprecation notices in the README) and the official docs (with Context7 if available). Deprecation notices matter: some well-known libraries have been deprecated or merged into successors (for example, Moment.js is in maintenance mode; Lucia auth became a learning resource rather than a library; `request` is deprecated).

## Well-known options by category

Treat these as **starting points to verify, not a fixed list**. Check the current maintenance status and compatibility before recommending any of them. TypeScript/Node examples come first; most ecosystems have direct equivalents.

| Need | Common battle-tested choices (verify) | Notes |
|---|---|---|
| Auth (self-hosted) | Better Auth, Auth.js; Passport (older apps); Django auth, Devise | Prefer a framework's established auth system when one exists |
| Auth (managed) | Clerk, Auth0, Supabase Auth, Firebase Auth, WorkOS (SSO) | Check per-user pricing at the projected user count |
| Password hashing | argon2, bcrypt (via maintained bindings) | Never use plain SHA/MD5 or a home-made salt scheme |
| Validation / schemas | Zod, Valibot, ArkType; Pydantic | Share schemas between client and server where possible |
| ORM / query builder | Drizzle, Prisma, Kysely; SQLAlchemy, Django ORM | Migrations come with most of these, so use them |
| Dates and timezones | date-fns (+ @date-fns/tz), Luxon, Day.js; Temporal where supported | Avoid new uses of Moment.js |
| Money / decimals | integer minor units (cents) plus dinero.js or big.js/decimal.js; Python `decimal` | Never use floats for currency |
| HTTP client | native `fetch`; ky or ofetch for ergonomics; axios if already standard | Don't run two HTTP clients side by side |
| Job queue | pg-boss, Graphile Worker (Postgres); BullMQ (Redis); Celery, RQ | Use a database-backed queue until it's proven too slow |
| Logging | pino; structlog | Prefer structured JSON logs |
| Errors / monitoring | Sentry, OpenTelemetry-based tools | |
| Sanitizing HTML | DOMPurify, sanitize-html; bleach/nh3 | |
| CSV / Excel | Papa Parse, csv-parse; SheetJS, ExcelJS; pandas/openpyxl | |
| PDF generation | Playwright/Puppeteer HTML-to-PDF, pdf-lib, React-PDF | |
| Rate limiting | framework plugin (e.g., @fastify/rate-limit, express-rate-limit), or the edge/CDN | |
| UI components | the framework's established kit (e.g., shadcn/ui + Radix, MUI, Mantine) | Pick one kit and stick with it |
| Testing | Vitest, Jest, `node:test`; Playwright for E2E; pytest | Use the runner the project already has |

## Red flags

- An archived repository, or a README that announces deprecation.
- The last release predates a major runtime or framework version the project uses, and open issues report it as broken.
- A single maintainer, no releases for years, and a security-sensitive scope.
- A huge transitive dependency tree for a small feature.
- Install scripts (`postinstall`) that download binaries, in a package with little adoption.
- A typosquat-looking name, or a very new package with suspiciously high download claims.
- A license that changed recently or restricts commercial use.
