# Content Broadcasting System

A backend API for distributing subject-based content from teachers to students, with principal-controlled approval workflow and time-based scheduling.

## Tech Stack

| Concern | Choice |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js |
| ORM | Drizzle ORM |
| Database | PostgreSQL 15 (Docker) |
| Auth | JWT (access + refresh tokens) + bcryptjs |
| Validation | Zod (DTO-style) |
| File Upload | Multer (local disk) |
| Docs | Swagger UI (`/api-docs`) |
| Logging | Winston + custom request interceptor |
| Container | Docker + docker-compose |

---

## What Was Implemented

### Required Features
- **JWT Authentication** — register, login, logout
- **RBAC** — strict `principal` / `teacher` role separation via middleware
- **Content Upload** — multipart/form-data, jpg/png/gif only, 10MB max
- **Content Lifecycle** — `uploaded → pending → approved / rejected`
- **Approval Workflow** — principal approves or rejects (rejection requires a reason)
- **Public Broadcasting API** — `GET /api/content/live/:teacherId`
- **Subject-based Scheduling** — time-based rotation per subject, loops continuously
- **Edge case handling** — no content, approved but outside window, invalid teacher, no schedule entry
- **Swagger UI** — all routes documented at `/api-docs`
- **Architecture Notes** — `architecture-notes.txt` explaining all design decisions

### Extra (Beyond Requirements)
- **Refresh Token with Rotation** — access token (15m) + refresh token (7d). Refresh tokens are stored in the DB and rotated on every use, preventing replay attacks. Logout invalidates the token server-side.
- **NestJS-style Architecture** — controller / service / routes / dto separation inside Express (the spec only said "Express preferred")
- **Zod DTOs** — request bodies validated via Zod schemas before reaching controllers
- **`api-response.ts` + `api-error.ts`** — unified response/error shape across all endpoints
- **Request Interceptor** — logs method, URL, status code, and response time for every request
- **Winston Logger** — structured logging with console + file transports (`logs/combined.log`, `logs/error.log`)
- **Pagination** — `GET /api/content/all`, `/pending`, `/my` support `?page=1&limit=10`
- **Global error middleware** — distinguishes operational errors (ApiError) from unexpected crashes
- **Seed script** — `npm run db:seed` creates 1 principal + 3 teachers with known credentials

---

## Setup

### Prerequisites
- Node.js 20+
- Docker + docker-compose

### 1. Start PostgreSQL

```bash
docker-compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Set strong values for ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET
```

### 4. Run migrations and seed

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 5. Start dev server

```bash
npm run dev
```

- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api-docs`

---

## Seeded Accounts

| Role | Email | Password |
|---|---|---|
| Principal | principal@school.com | Principal@123 |
| Teacher 1 | alice@school.com | Teacher@123 |
| Teacher 2 | bob@school.com | Teacher@123 |
| Teacher 3 | carol@school.com | Teacher@123 |

---

## API Reference

### Auth
| Method | Route | Auth | Role |
|---|---|---|---|
| POST | `/api/auth/register` | No | — |
| POST | `/api/auth/login` | No | — |
| POST | `/api/auth/refresh` | No | — |
| POST | `/api/auth/logout` | Yes | any |

### Content
| Method | Route | Auth | Role |
|---|---|---|---|
| POST | `/api/content/upload` | Yes | teacher |
| GET | `/api/content/my?page=1&limit=10` | Yes | teacher |
| GET | `/api/content/all?page=1&limit=10` | Yes | principal |
| GET | `/api/content/pending?page=1&limit=10` | Yes | principal |
| PUT | `/api/content/:id/approve` | Yes | principal |
| PUT | `/api/content/:id/reject` | Yes | principal |

### Public Broadcasting (no auth)
| Method | Route |
|---|---|
| GET | `/api/content/live/:teacherId` |
| GET | `/api/content/live/:teacherId?subject=maths` |

---

## Auth Flow

1. `POST /api/auth/login` → returns `accessToken` (15m) + `refreshToken` (7d)
2. Use `Authorization: Bearer <accessToken>` on protected routes
3. When expired: `POST /api/auth/refresh` with `{ refreshToken }` → new rotated token pair
4. `POST /api/auth/logout` → refresh token deleted from DB (session fully invalidated)

## Scheduling Logic

The `/api/content/live/:teacherId` endpoint uses a stateless time-based rotation:

1. Fetch all **approved** content for the teacher within `start_time` ≤ now ≤ `end_time`
2. Group by subject; sort each group by `rotation_order`
3. `totalCycle` = sum of all slot durations (in seconds)
4. `position = floor(Date.now() / 1000) % totalCycle`
5. Walk the list to find the active slot

No cron jobs or timers — the algorithm is purely deterministic and loops continuously.

## Edge Cases

| Scenario | Response |
|---|---|
| No approved content | `{ message: "No content available", data: null }` |
| Approved but outside time window | Same as above |
| Content without start/end time | Excluded (NULL comparison in PostgreSQL) |
| Invalid teacherId | Same as above |
| Invalid subject query | Same as above |

## Scripts

| Command | Purpose |
|---|---|
| `docker-compose up -d` | Start Postgres |
| `npm run dev` | Start dev server |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled build |
| `npm run db:generate` | Generate migrations from schema |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed accounts |

## Assumptions

- No email verification on registration
- Refresh token stored as plaintext in DB (for production: hash it)
- File storage is local disk (`/uploads`); S3 is a listed bonus, not implemented
- Content without `start_time`/`end_time` is never shown in the live feed
