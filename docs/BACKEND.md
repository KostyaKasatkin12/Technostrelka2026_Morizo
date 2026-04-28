# MORIZO — Backend Architecture Reference

> **Stack:** Node.js 22 · Express 5 · Drizzle ORM · PostgreSQL · TypeScript  
> **Monorepo path:** `artifacts/api-server/`  
> All routes are mounted under the `/api` prefix by the Vite dev-proxy and the production Express server.

---

## Table of Contents

1. [Project layout](#project-layout)
2. [Authentication & session model](#authentication--session-model)
3. [Role system](#role-system)
4. [REST API — endpoint reference](#rest-api--endpoint-reference)
5. [Geodata handling](#geodata-handling)
6. [File upload flow](#file-upload-flow)
7. [Validation & error conventions](#validation--error-conventions)

---

## Project layout

```
artifacts/api-server/
├── src/
│   ├── index.ts          – Express app bootstrap, middleware, route mounting
│   ├── seed.ts           – Demo data (users, quests, checkpoints, sessions, chats)
│   ├── lib/
│   │   ├── auth.ts       – Session cookie helpers, requireAuth middleware
│   │   └── ...
│   └── routes/
│       ├── auth.ts
│       ├── quests.ts
│       ├── checkpoints.ts
│       ├── sessions.ts
│       ├── teams.ts
│       ├── chat.ts
│       ├── moderation.ts
│       ├── leaderboard.ts
│       ├── achievements.ts
│       ├── admin.ts
│       ├── profile.ts
│       ├── stats.ts
│       ├── reports.ts
│       ├── notifications.ts
│       ├── uploads.ts
│       ├── shop.ts
│       ├── wall.ts
│       ├── minigames.ts
│       └── ai.ts
lib/db/
├── src/
│   └── schema/           – Drizzle table definitions (shared package)
```

---

## Authentication & session model

Authentication uses **HTTP-only signed cookies** (`connect.sid`) managed by `express-session` with a PostgreSQL session store.

| Action | Mechanism |
|--------|-----------|
| Register | `POST /api/auth/register` — bcrypt password hash, inserts user row, sets session |
| Login | `POST /api/auth/login` — bcrypt compare, sets session |
| Logout | `POST /api/auth/logout` — destroys session |
| Session check | `GET /api/auth/me` — returns `{ user }` or `{ user: null }` |
| Google OAuth | `GET /api/auth/google` → redirect → `GET /api/auth/google/callback` |

The `requireAuth` middleware (used on protected routes) reads `req.user` populated by the session. It returns `401 { error: "Не авторизован" }` if no session is present.

---

## Role system

Two roles exist for regular users; there is no separate superadmin entity.

| Role | Value | Permissions |
|------|-------|-------------|
| Player | `"player"` | Create/edit own quests, play sessions, join teams, chat |
| Moderator | `"moderator"` | All player permissions + approve/reject quests, view admin panel, manage users |

Role is stored in the `users.role` column (enum: `"player" | "moderator"`). Moderator-only routes call `requireMod` middleware which checks `req.user.role === "moderator"` and returns `403` otherwise.

---

## REST API — endpoint reference

All paths below are relative to the `/api` prefix.

### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | — | Register a new account |
| POST | `/auth/login` | — | Login with email + password |
| POST | `/auth/logout` | Session | Destroy session |
| GET | `/auth/me` | — | Return current user or `{ user: null }` |
| GET | `/auth/google/status` | — | Whether Google OAuth is configured |
| GET | `/auth/google` | — | Initiate Google OAuth flow |
| GET | `/auth/google/callback` | — | OAuth callback (sets session) |

### Quests

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/quests/featured` | — | Up to 6 featured published quests |
| GET | `/quests/mine` | Required | Quests authored by the current user |
| GET | `/quests` | — | Paginated catalogue (10 per page); query params: `page`, `district`, `difficulty`, `search` |
| POST | `/quests` | Required | Create a new quest (status: draft) |
| GET | `/quests/:id` | — | Quest detail + checkpoints array |
| PATCH | `/quests/:id` | Required (author/mod) | Update quest metadata |
| POST | `/quests/:id/submit` | Required (author) | Submit draft/rejected quest for moderation; requires ≥ 3 checkpoints |
| POST | `/quests/:id/archive` | Required (author/mod) | Archive a published quest |

### Checkpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/quests/:id/checkpoints` | — | List checkpoints for a quest |
| POST | `/quests/:id/checkpoints` | Required (author) | Add a checkpoint |
| PATCH | `/checkpoints/:checkpointId` | Required (author) | Update a checkpoint |
| DELETE | `/checkpoints/:checkpointId` | Required (author) | Delete a checkpoint |

### Play Sessions

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/quests/:id/sessions` | — | Completed sessions for a quest (leaderboard/history) |
| POST | `/sessions/start` | Required | Start a solo or team session |
| GET | `/sessions/mine` | Required | Current user's sessions |
| GET | `/sessions/:id` | Required | Session detail with checkpoint state |
| POST | `/sessions/:id/answer` | Required | Submit an answer for the current checkpoint |
| POST | `/sessions/:id/abandon` | Required | Abandon an in-progress session |
| DELETE | `/sessions/:id` | Required | Delete a session record |
| POST | `/sessions/lobby` | Required | Create a multiplayer lobby |
| POST | `/sessions/lobby/:code/join` | Required | Join lobby by invite code |
| GET | `/sessions/lobby/:code` | Required | Poll lobby state |

### Teams

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/teams/mine` | Required | Teams the current user belongs to |
| GET | `/teams` | — | All teams |
| POST | `/teams` | Required | Create a team |
| POST | `/teams/join` | Required | Join a team by join code |
| GET | `/teams/:id` | — | Team detail with members |

### Chat

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/chat/channels` | Required | Channels the user is a member of |
| GET | `/chat/channels/:id` | Required | Channel detail + recent messages |
| POST | `/chat/channels` | Required | Create a channel (direct / quest / team) |
| POST | `/chat/channels/:id/messages` | Required | Send a message |
| POST | `/chat/channels/:id/read` | Required | Mark messages as read |
| GET | `/chat/channels/:id/messages` | Required | Paginated message history |
| POST | `/chat/channels/:id/invite` | Required | Invite a user to a channel |
| POST | `/chat/channels/:id/leave` | Required | Leave a channel |
| GET | `/chat/channels/:id/members` | Required | List channel members |
| GET | `/chat/users/search` | Required | Search users to invite |

### Moderation

| Method | Path | Auth (mod) | Description |
|--------|------|------------|-------------|
| GET | `/moderation/queue` | Required | Quests awaiting moderation |
| POST | `/moderation/quests/:id/approve` | Required | Approve a quest |
| POST | `/moderation/quests/:id/reject` | Required | Reject with a reason (body: `{ reason: string }`) |
| GET | `/admin/stats` | Required | Basic platform stats |

### Admin

| Method | Path | Auth (mod) | Description |
|--------|------|------------|-------------|
| GET | `/admin/overview` | Required | Dashboard stats (users, quests, sessions, top authors, sign-up trend) |
| GET | `/admin/users` | Required | User list with optional `search` query |
| POST | `/admin/users/:id/role` | Required | Change a user's role |

### Leaderboard

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/leaderboard/users` | — | Top 20 users by XP points |
| GET | `/leaderboard/teams` | — | Top 20 teams by total member XP |

### Achievements

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/achievements/mine` | Required | Achievements earned by current user |

### Profile

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| PATCH | `/profile` | Required | Update nickname, bio, city, avatar, theme, etc. |
| GET | `/profile/me/timeline` | Required | Activity timeline for current user |
| GET | `/profile/:userId` | — | Public profile of any user |

### Stats & Activity

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/stats/overview` | — | Platform overview numbers (quests, users, sessions) |
| GET | `/activity/recent` | — | Recent public activity feed |

### File Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/uploads/image` | Required | Upload cover image (see [File upload flow](#file-upload-flow)) |
| GET | `/uploads/files/:name` | — | Serve an uploaded file by filename |

---

## Geodata handling

### Coordinate storage

Checkpoint locations are stored as two `numeric` columns in the `checkpoints` table:

```
lat  numeric(9,6)   – latitude  (e.g. 56.328700)
lng  numeric(9,6)   – longitude (e.g. 44.002800)
```

Values are entered by the quest author via the Yandex Maps picker in the editor (click-on-map or address geocode). They are never server-computed.

### Near-me distance filter

The "near me" catalogue filter calculates distance entirely in JavaScript using the **Haversine formula** after fetching candidate quests from the database. The first checkpoint of each quest is used as the quest's representative location. No PostGIS extension is required.

Formula used (TypeScript):

```ts
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180)
    * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
```

The default city centre (used as fallback when no browser location is available) is **56.3269° N, 44.0059° E** (Nizhny Novgorod).

---

## File upload flow

Quest cover photos are uploaded to the server's local filesystem via [multer](https://github.com/expressjs/multer).

### Request

```
POST /api/uploads/image
Content-Type: multipart/form-data
Cookie: <session>

file=<binary>
```

Field name **must** be `file`. Requires an active session cookie.

### Constraints enforced by the server

| Constraint | Value |
|------------|-------|
| Max file size | 5 MB (`LIMIT_FILE_SIZE`) |
| Allowed MIME types | `image/jpeg`, `image/png`, `image/webp` |
| Storage | Local disk — `artifacts/api-server/uploads/` |
| Filename | `{timestamp}-{8 random chars}.{ext}` |

### Success response (200)

```json
{
  "url": "/api/uploads/files/1714300000000-abc12345.jpg",
  "filename": "1714300000000-abc12345.jpg",
  "size": 204800,
  "mimetype": "image/jpeg"
}
```

The returned `url` is a relative path that works in any environment because the dev proxy and production server both forward `/api/uploads/files/…` to the Express handler.

### Error responses

| HTTP | `error` key | Cause |
|------|-------------|-------|
| 400 | `upload_failed` | File too large or wrong MIME type |
| 400 | `no_file` | `file` field missing from request |
| 401 | — | No session cookie |

---

## Validation & error conventions

### Request validation

Route handlers use [Zod](https://zod.dev/) schemas to validate bodies and URL params. Invalid input returns **400** immediately.

### Standard error shape

All error responses use a JSON body:

```json
{ "error": "Human-readable message in Russian" }
```

Some upload errors include an additional `message` field for client display.

### HTTP status codes

| Code | Meaning | Common causes |
|------|---------|---------------|
| 200 | OK | Successful read or mutation |
| 201 | Created | New resource (some POST routes return 200 instead) |
| 400 | Bad Request | Zod validation failure, business rule violation (e.g. < 3 checkpoints on submit) |
| 401 | Unauthorized | Missing or expired session (`requireAuth` middleware) |
| 403 | Forbidden | Insufficient role (`requireMod`) or ownership mismatch |
| 404 | Not Found | Resource does not exist |
| 500 | Internal Server Error | Unhandled database or runtime error |

### Example 400 — checkpoint minimum not met

```http
POST /api/quests/7/submit
→ 400
{ "error": "Добавьте минимум 3 точки маршрута перед отправкой" }
```

### Example 401 — no session

```http
GET /api/quests/mine
→ 401
{ "error": "Не авторизован" }
```

### Example 403 — wrong role

```http
GET /api/admin/overview
→ 403
{ "error": "Доступ запрещён" }
```

### Example 404 — quest not found

```http
GET /api/quests/9999
→ 404
{ "error": "Квест не найден" }
```
