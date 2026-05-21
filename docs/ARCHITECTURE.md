# HackJam Architecture

## Core

The app is split into a UI layer, route handlers, server actions, domain rules and provider adapters.

- UI lives under `src/app` and reusable components under `src/components`.
- Domain rules live in `src/lib`: uploads, RBAC, repository parsing, payments, runtime contract and reputation.
- Prisma owns the production data model in `prisma/schema.prisma`.
- Route handlers expose stable integration points for uploads, callbacks, payments, runtime deploys and jury jobs.

## Data Model

The Prisma schema includes users/profiles, events, registrations, teams, projects, submissions, assets, repo links, game runtimes, votes, jury reviews, comments, forum threads, notifications, company cases, payments, reputation ledger entries, integration accounts and outbox events.

## Integrations

Provider work is routed through interfaces in `src/lib/adapters.ts`.

- Git: GitHub, GitLab, GitVerse verification
- Messenger: Telegram, Max, email-ready outbox
- Calendar: Google, Yandex/CalDAV and ICS
- Payment: YooKassa
- Runtime: Yandex Kubernetes / Container Registry
- Idea generation: deterministic stub now, LLM adapter later

## Security Defaults

- Route handlers and server actions perform RBAC checks close to the mutation.
- Uploads validate extension, MIME and 500 MiB project quota before issuing URLs.
- Payment webhooks map external provider states into internal states.
- Runtime deploy requests validate port and resource limits before queueing deploy work.
