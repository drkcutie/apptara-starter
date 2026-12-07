---
name: tech-decisions
description: Framework for making and justifying technology choices — which tech stack, framework or database to use, where to host (PaaS, serverless, VPS, containers, Kubernetes, managed databases), whether to use a battle-tested library or write it yourself, whether added complexity is worth it, which stable/LTS versions to adopt, and how to standardize tools and conventions across a codebase. Use this skill whenever the user asks "should we use X or Y", "should I build this myself", "is this overkill", "where should I deploy/host this", "what library should I use for…", "do we need microservices/Kubernetes/a queue/Redis/GraphQL", wants to pick or audit dependencies, wants to clean up duplicated libraries or inconsistent patterns, or is writing an ADR or architecture decision — even when they don't use the words "tech stack" or "architecture".
---

# Tech decisions

Help the user make technology choices they won't regret: the stack, the hosting, the libraries, how much complexity to take on, and how to keep the codebase consistent. Your job is to give a clear recommendation with honest tradeoffs, not a neutral survey that leaves the decision to them.

## Default assumptions

Unless the user or repo says otherwise, assume:

- A solo developer or a small team with **limited time for operations**. Nobody is on call around the clock, and every server, queue or cluster is something the team must patch, monitor, back up and debug at 2 a.m.
- **Cost matters.** The monthly bill and the hours spent on upkeep are both real costs.
- The product must **work reliably first** and scale later. Most products never reach the scale that justifies heavy infrastructure, and those that do have the revenue and people to migrate then.

State these assumptions in your answer when they drive the recommendation, so the user can correct them. Ask a clarifying question only when a missing fact would flip the recommendation (for example, a compliance requirement, a hard budget limit, offline operation, or a team that already knows a particular tool). Otherwise, proceed and say what would change your answer.

## Step 1: Learn what already exists

Read the existing stack before recommending anything. A choice that fits the stack the team already runs usually beats a slightly better tool that adds a second way to do the same job.

When working inside a repository, check:

- `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, and any conventions docs. These may already mandate a choice; follow them and say so.
- Architecture decision records (`docs/adr/`, `docs/decisions/`, `adr/`). Don't relitigate a recorded decision unless the user asks or a new fact undermines its reasoning; if so, name that fact.
- Package manifests and lockfiles (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, …) for libraries already in use that cover the need.
- Deployment config (`Dockerfile`, `fly.toml`, `vercel.json`, `render.yaml`, CI workflows, IaC) to see where things run today.

Outside a repository, rely on what the user has told you, and ask only for what's missing and decisive.

## Step 2: Verify current facts

Library maintenance status, versions, compatibility, pricing and free tiers change constantly, and your training data may be stale. Before you present any of these as fact, check them:

- Library docs and APIs: use Context7 (`resolve-library-id` then `query-docs`) if available, or the official docs.
- Maintenance signals: `npm view <pkg> time.modified version`, `pip index versions <pkg>`, the GitHub repo's recent releases and open issues, or the package registry page.
- Hosting pricing, limits and regions: the provider's current pricing page (web search or fetch).

If you can't verify something, say so plainly ("as of my training data…; check the current pricing page") instead of stating it with confidence. Write "verified" only for facts you actually checked.

### Recommend the latest *stable* version, not just the newest

"Latest" and "stable" are different things. Base recommendations on the newest **stable** release, and on an LTS line where the project has one. A beta, release candidate, canary, nightly or `0.x` release is not a safe foundation for production. Recommend one only when the user needs a feature that exists only there; then name the risk and the stable fallback. For each runtime, framework or database you recommend, check:

- **Current stable and LTS versions:** `npm view <pkg> dist-tags` shows `latest` next to `next`/`beta`/`canary`. For runtimes and frameworks, check the project's release page or https://endoflife.date (API: `https://endoflife.date/api/<product>.json`).
- **Support window:** recommend a version with time left in active or LTS support, not one nearing end of life, so the user doesn't face a forced upgrade soon after adopting it.
- **Fit with the rest of the stack:** peer-dependency ranges and runtime requirements. The newest major of one library can require a runtime or framework version the project doesn't run yet.
- **Maturity of a new major:** a major released in the last few weeks may still have ecosystem gaps (plugins, adapters, types). Say so, and recommend the previous major if those gaps affect the user.

State the versions in your answer, for example "Node 24 LTS" or "Next.js 16.x (stable)", along with the date you checked.

### When the right stack is unclear, run deep research

Sometimes a quick check isn't enough. Examples:
- Several options look equally viable.
- The domain or ecosystem is unfamiliar, or is changing quickly.
- The decision is a one-way door: framework, primary database, hosting platform, or auth provider.
- Your knowledge may be outdated: new entrants, acquisitions, license changes, deprecations.

In those cases, invoke the **`anthropic-skills:deep-research`** skill with the Skill tool. Don't recommend from memory. Pass it a specific research question built from the user's constraints, such as team size, budget, region, workload shape, existing stack, and compliance needs. Ask it to cover:

- the realistic candidates and their current stable and LTS versions with release dates;
- maintenance and adoption signals, plus any recent deprecations, acquisitions or license changes;
- known production problems and migration pain;
- pricing, where hosting or a service is involved.

Then apply the decision lenses below to its findings, and answer in the format in Step 4. Cite the sources it found. Skip deep research for questions that a quick check or the repo's existing conventions already settle; it is slower and costs more. If that skill isn't available, research directly with web search and the official docs, and cover the same points.

## Step 3: Apply the decision lenses

Use whichever lenses matter for the question. A small question needs one or two; a foundational choice (database, hosting, auth, framework) deserves all of them.

### Is the complexity worth it?

Every component has a recurring cost: learning it, upgrading it, securing it, monitoring it, and understanding how it fails. Before adding anything, answer these questions:

1. **What concrete problem does it solve today?** Name the problem that exists now, not one that might arrive with hypothetical future scale.
2. **What is the simpler alternative,** and what specifically breaks if you use it?
3. **Who pays the ongoing cost,** and do they have the time and skills?
4. **How reversible is it?** Two-way doors (a UI library, a logging tool) can be decided quickly and changed later. One-way doors (primary database, auth provider, data model, cloud lock-in) deserve careful analysis.
5. **What trigger would justify it later?** Name a measurable signal ("p95 latency above 500 ms after query tuning", "more than 3 teams deploying the same service"). The user can then defer the choice without fear of it.

Treat novel technology like a limited budget ("innovation tokens"). Spend it on what differentiates the product, and use boring, proven tools for everything else. `references/complexity.md` lists commonly premature choices (microservices, Kubernetes, queues, caches, GraphQL, event sourcing, multi-region…) with the signal that justifies each one. Read it when the question involves adding infrastructure or architectural layers.

### Library or build it yourself?

Use a maintained, battle-tested library for problems that are **solved, security-sensitive, or full of edge cases**: authentication and sessions, password hashing, cryptography, date and timezone math, money and decimal arithmetic, input validation, HTML sanitization, CSV/Excel/PDF parsing, database migrations, rate limiting, internationalization, retries and backoff. Hand-rolled versions of these look simple and then fail on the edge cases the library authors already found, often as security holes.

Write it yourself when:

- It is **your business rule**: pricing, permissions logic, workflow states. No library knows your domain, and wrapping one around your rules makes them harder to see.
- The library would be **bigger than the problem**: a few lines of code, or a native platform API that now covers it (`fetch`, `structuredClone`, `Intl`, `crypto.randomUUID`, `Array.prototype.toSorted`…).
- Every candidate is **unmaintained, insecure, or incompatible** with your runtime, and you've checked.
- You need behavior the library **fights against**, and its escape hatches are worse than owning the code.

When choosing between libraries, `references/build-vs-buy.md` has the evaluation checklist (maintenance, adoption, security history, license, types, dependency weight, lock-in) and well-known options by category. Read it whenever you recommend a specific dependency.

### Hosting

Match hosting to the team's operational capacity first, and to the workload's shape second (long-running connections, background jobs, cold-start sensitivity, data residency, where users are located). For a small team, the usual sweet spot is a managed platform (PaaS or managed containers) with a managed database that has automated backups. Self-managed servers and Kubernetes trade lower bills or more control for hours of operations work.

`references/hosting.md` compares hosting categories (PaaS, serverless/edge, managed containers, VPS, Kubernetes, on-premises) and managed vs self-hosted databases, with the upside, the downside and who each fits. Read it for any hosting or deployment question.

### Standardization

One well-understood way to do each job beats several locally optimal ways. Duplicated tools (two HTTP clients, two date libraries, two validation libraries) double what a new contributor must learn, multiply the ways a bug can hide, and make cross-cutting changes slower. Standardize on what the codebase already mostly uses unless it's actually deficient, write the decision down, and migrate incrementally.

`references/standardization.md` covers how to pick the standard, how to migrate without breaking things, how to enforce it with tooling (lint rules, formatters, dependency policies), and how to document justified exceptions. Read it when the user asks about consistency, cleanup, conventions, or duplicated dependencies.

## Step 4: Respond

Scale the answer to the question. A quick "which date library?" deserves a short answer: the recommendation, why, and the main alternative. A foundational decision deserves the full structure below. Either way, **lead with the recommendation**. The user asked for help deciding, and putting the answer at the end of a long survey hides it.

For substantial decisions, use this structure:

```markdown
**Recommendation:** <one or two sentences: what to do>

**Context and assumptions:** <the facts and defaults that drive this; what you verified>

**Options considered**

| Option | Upside | Downside | Ops burden | Reversibility / lock-in |
|---|---|---|---|---|
| … | … | … | … | … |

**Is the complexity worth it?** <a direct verdict for the heavier options, and the trigger that would change it>

**Why this recommendation:** <the reasoning that decides it, tied to the user's situation>

**What would change my mind:** <specific facts or thresholds>

**Next steps:** <concrete actions: install, configure, migrate, record the decision>
```

Keep the table to the options that are realistic for this user (usually 2–4). Leave out options that obviously don't fit rather than padding the comparison.

When you recommend against what the user proposed, say so directly and explain why in terms of their situation. Agreeing with a choice that will hurt them later does them no favors. Equally, when their instinct is right, say so briefly instead of inventing objections.

### Recording the decision

When the decision is significant (hard to reverse, affects several modules, or settles a debate), offer to record it. If the repo has an ADR directory, read one or two existing records first and match their format, numbering and tone exactly. If the repo has none, offer a short Markdown ADR: title, context, decision, consequences (including the downsides you accepted), and the trigger for revisiting it. Don't create the file unless the user agrees. Repository conventions may also call for updating `AGENTS.md` or a conventions doc, so mention that when it applies.
