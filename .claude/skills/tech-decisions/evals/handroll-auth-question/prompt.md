---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, WebSearch, WebFetch]
---

I'm building a small invoicing app for my freelance clients, Next.js 15 + Postgres (Drizzle). I need login with email/password and also Google sign in. Honestly I'm thinking of just writing the auth myself with bcrypt and JWTs in localStorage — it doesn't seem that hard and I hate adding dependencies. Is that fine or am I being dumb?
