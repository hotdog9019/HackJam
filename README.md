# HackJam

Production-oriented MVP для хакатонов и геймджемов: события, участники, команды, проекты, загрузка артефактов, container demo, жюри, репутация, компании, платные кейсы и форум-стена события.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS
- Prisma + PostgreSQL
- Auth.js/NextAuth credentials, регистрация и dev magic-link
- GitHub/GitLab/GitVerse OAuth adapters
- Yandex Object Storage compatible pre-signed uploads
- Stub adapters for Telegram/Max, Google/Yandex Calendar, YooKassa and Yandex Kubernetes runtime
- Vitest + Playwright

## Quick Start

```bash
npm install
cp .env.example .env
docker compose up -d postgres redis
npm run prisma:generate
npm run prisma:seed
npm run dev
```

App: http://127.0.0.1:3000

Dev accounts after seed:

- `participant@hackjam.dev` / `HackJam123!`
- `jury@hackjam.dev` / `HackJam123!`
- `admin@hackjam.dev` / `HackJam123!`

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run test
npm run e2e
npm run prisma:validate
npm run prisma:seed
```

## Implemented Surface

- UI routes: `/`, `/events/[slug]`, `/events/[slug]/wall`, `/teams`, `/projects/[slug]`, `/profile/[handle]`, `/jury`, `/admin`, `/company`, `/auth`
- Auth: email/password registration, login, dev magic-link, header profile/sign out
- Git OAuth routes:
  - `GET /api/integrations/git/:provider/start`
  - `GET /api/integrations/git/:provider/callback`
- API routes:
  - `POST /api/uploads/presign`
  - `POST /api/uploads/complete`
  - `POST /api/integrations/:provider/callback`
  - `POST /api/payments/webhook/yookassa`
  - `POST /api/games/:projectId/deploy`
  - `POST /api/judge/jobs`
  - `POST /api/ideas`
  - `GET /api/events/:slug/calendar`

## Production Notes

External integrations are adapter-backed. Without provider secrets Git buttons show `needs env`; with OAuth env configured they store encrypted tokens in `IntegrationAccount`.

Container game contract:

- Project includes `hackjam.yml` or `Dockerfile`
- Runtime exposes one HTTP port through `PORT`
- Worker builds an image and pushes it to Yandex Container Registry
- Runtime deploys into one Kubernetes namespace per project with CPU/RAM/TTL quotas
- Pods run non-root, without host mounts, with limited egress
