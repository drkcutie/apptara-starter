---
name: add-feature-map
description: Write the Feature map and typed driver for a web Feature that has none, then run them once against the app. Use when creating a new Feature under apps/web/src/features/, or when pnpm check reports feature-map-presence or a missing verify.ts.
argument-hint: "<feature>"
---

# Add a Feature map

The Feature map (`.claude/skills/verify/features/<feature>.md`) tells the next agent what the Feature does for a user and which commands prove it. The driver (`apps/web/src/features/<feature>/verify.ts`) makes those commands runnable. Read `.claude/skills/verify/SKILL.md` first: it covers launching the stack and running commands.

Done means: every user-visible sub-feature has a driver command, the map names every command, each command printed `ok` once against the running stack, and `pnpm check` passes.

## 1. Learn the Feature as a user

Read the Feature's `components/`, its `api/` calls and the route files under `apps/web/src/app/` that render it. Write down:

- the route a user opens, and the role that sees it (`admin`, `member`, or `visitor` for signed-out);
- each thing a user can do there (the sub-features), and what they see when it worked;
- the API path that reads back what each action changed.

## 2. Write the starter files

```bash
pnpm verify add-feature-map <feature> <route> <role>
```

This writes `verify.ts` with one Invariant, `page-opens`, and a map with the four sections and a `sync:` line set to the current commit. It never overwrites existing files.

## 3. Grow the driver

In `verify.ts`, add one action per sub-feature and an Invariant for each fact that must always hold for a user (it survives a reload, it stays gone, it is refused to the wrong role). Copy the patterns in `apps/web/src/features/notes/verify.ts`:

- Find elements by role and accessible name, the way a user perceives them.
- Make data unique per run with `context.uniqueText(prefix)`.
- End each step by proving the outcome twice: wait for what the user sees, then `context.expectApiToContain` or `expectApiNotToContain` against the API path.
- Keep helpers as plain functions in `verify.ts`.

Keep the `page-opens` Invariant only while it says something the other commands do not.

## 4. Write the map

Replace the starter prose. Each section speaks from the user's point of view:

- `## Sub-features`: one bullet per thing a user can do, with what they see when it worked.
- `## How to get to it (user POV)`: how a user reaches the route, and who is sent elsewhere.
- `## Driving it`: the role the driver acts as and where it starts, then one bullet per command, `` `pnpm verify <feature> <command>` `` and what it proves, with Invariants listed after `Invariants:`. Only `pnpm verify` commands appear here.
- `## Gotchas`: what surprised you while driving: shared data, hidden disclosures, required seed data, slow steps.

## 5. Run every command once

With the stack up and seeded (see the verify skill's Launch and Doctor), run each command:

```bash
pnpm verify <feature> <command>
```

Every one must print `ok`. A failure is either a driver bug (fix the step) or a product bug (report it to the user with the evidence folder; keep the command's check as strict as the map says). Open one screenshot to confirm the driver drove what you meant.

## 6. Check

Run `pnpm check`. `feature-map-presence`, `feature-map-sections`, `feature-map-commands` and `feature-map-sync` name any gap between the map and the driver. Commit the map and driver together with the Feature.
