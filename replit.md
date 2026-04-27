# Workspace

## Overview

MORIZO — Russian-language full-stack web app for urban quests aimed at teens 14–17. Single artifact monorepo: an embedded Express API served through Vite middleware.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **Frontend**: React 19 + Vite 7 + Tailwind v4 + wouter + TanStack Query + Leaflet
- **API**: Express 5 + Drizzle ORM + PostgreSQL + Zod + pino, embedded into Vite via `vite.api-plugin.ts`
- **API codegen**: Orval (from OpenAPI spec) → `@workspace/api-client-react` hooks
- **Auth**: cookie sessions + bcrypt

## Artifacts

- `morizo` — single web artifact at `artifacts/morizo`. The API is hosted in-process by Vite using `server.ssrLoadModule` + sync middleware on `/api`.

## Key Commands

- `pnpm --filter @workspace/morizo run dev` — start the dev server (workflow `artifacts/morizo: web`)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm run typecheck` — full typecheck

## v3 features (April 2026)

- **3D scenes via three.js** — `Hero3D` (city + orb on home page), `Avatar3DEditor`/`Avatar3DView` (profile). Wrapped with `ThreeErrorBoundary` and `isWebGLSupported` so headless/sandboxed envs gracefully fall back to a CSS-only animated scene.
- **Mistral AI** — `artifacts/api-server/src/routes/ai.ts` calls `https://api.mistral.ai/v1/chat/completions` (model env `MISTRAL_MODEL`, default `mistral-small-latest`) when `MISTRAL_API_KEY` is set, else heuristic. New endpoints: `POST /api/ai/quest-assist` (idea generator), `GET /api/ai/status`. AI extras (assist + status) are not in OpenAPI; client uses `fetch` directly.
- **Animated layout** — `AnimatedBackground` (3 drifting blobs + grid + noise), `SplashScreen` (1.1s session-gated splash with concentric pulse rings), `InlineLoader`, page-transition motion in `Layout`.
- **Mobile bottom nav** — `BottomNav` (md:hidden, safe-area aware) with floating "Создать" CTA in the middle slot.
- **Improved admin** — `pages/admin/index.tsx` now has user search (server-side via `useAdminListUsers({ search })`), difficulty pie chart, top-cities horizontal bars, AI status check button, and quick-link cards.
- **3D avatar storage** — saved client-side via `lib/avatar-3d-store.ts` (`localStorage` per user), no DB migration needed. 2D avatars (DiceBear slots) remain the canonical avatar shown in lists/leaderboards.
- **README.md** — full Windows-localhost setup (PostgreSQL via pgAdmin, .env, pnpm install, db push, dev).

## Demo accounts

- Moderator: `moderator@morizo.app` / `demo123`
- Players (e.g. `alex@morizo.app`, `kira@morizo.app`, `max@morizo.app`, …) / `demo123`
- Teams seeded with codes `MORIZO1`, `MORIZO2`, `MORIZO3`

## Implemented features

- Email/password auth, profile (nickname, ageGroup, bio, bannerUrl, city), session cookies
- 3 selectable avatars per account (DiceBear v9 SVGs across 6 styles) with picker + slot switching
- 3 themes / skins (`neon`, `sunset`, `mono`) persisted to user.theme + localStorage
- Quest catalog with map (Leaflet + OSM tiles), checkpoints, difficulty/duration/rating
- Quest CRUD with statuses: `draft → moderation → published → archived/rejected`
- User-created quests with built-in heuristic AI verifier (`/ai/validate-quest` returns score, status, structured issues with severity, suggestions). Submission gated on a non-rejected verdict.
- Checkpoint editor with `code_word` / `choice` task types, hints, safety rules, lat/lng
- Play sessions: solo or team, progress tracking, scoring (100 + orderIndex*10 per CP, +200 finish bonus)
- Team CRUD, join codes (3–6 members), team detail with captain
- Leaderboards (players + teams) with avatars + city, period filter (all/month/week)
- Achievements (auto-awarded on first quest, 5/10 quests, team play)
- Moderator role + queue, approve/reject with reason
- Admin panel (`/admin`): overview stats (users/quests/sessions/moderation), 7-day signup chart, top authors, full users table with role toggle and avatars
- Profile page: banner, 3-avatar carousel/picker, level bar, recharts activity timeline (`/profile/me/timeline`), achievements, sessions, public profile at `/u/:userId`
- Mobile-first responsive neon/urban theme (font-black uppercase, font-mono, border-2, rounded-none) with framer-motion route transitions and Windows scrollbar/font polish

## Important implementation notes

- The Vite api-plugin loads the Express app via `ssrLoadModule` and caches it in module scope. **Workflow restart is required after any change to `artifacts/api-server/src/**`** — HMR does not apply to the API.
- Routes are registered in order in `app.ts`; **the first matching route wins**. Don't define the same path in two routers (e.g., the old `/admin/users` stub in `moderation.ts` was shadowing the new admin route — it has been removed).
- DB pushes: `pnpm --filter @workspace/db run push-force` after schema changes in `lib/db/src/schema/index.ts`.
- API codegen: re-run `pnpm --filter @workspace/api-spec run codegen` after editing `lib/api-spec/openapi.yaml`.

See the `pnpm-workspace` skill for workspace structure conventions.
