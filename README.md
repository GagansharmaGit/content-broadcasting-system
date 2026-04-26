# Content Broadcasting System

A production-ready backend API for distributing subject-based content from teachers to students, with principal-controlled approval and stateless time-based scheduling.

## Tech Stack

| Concern | Choice |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js |
| ORM | Drizzle ORM |
| Database | PostgreSQL 15 (Docker) |
| Auth | JWT (access + refresh tokens) + bcryptjs |
| Validation | Zod |
| File Upload | Multer (local disk) |
| API Docs | Swagger UI |
| Logging | Winston |
| Container | Docker + docker-compose |

---

## What Was Built

### Core Requirements (All Implemented)
| Feature | Details |
|---|---|
| JWT Authentication | Register, login, logout |
| RBAC | Strict `principal` / `teacher` separation at middleware level |
| Content Upload | multipart/form-data — jpg, png, gif — 10MB max |
| Content Lifecycle | `uploaded → pending → approved / rejected` |
| Approval Workflow | Principal approves or rejects; rejection requires a reason |
| Public Broadcasting | `GET /api/content/live/:teacherId` |
| Subject Scheduling | Stateless time-based rotation per subject, loops continuously |
| Edge Case Handling | No content, outside time window, no schedule, invalid teacher |
| Swagger Docs | All routes documented at `/api-docs` |
| Architecture Notes | `architecture-notes.txt` |

---

### Extra — Beyond Spec

#### 1. Refresh Token with Rotation
The spec mentions JWT. We went further with a dual-token strategy:
- **Access token** — short-lived (15 min), used on every request
- **Refresh token** — long-lived (7 days), stored in DB, rotated on every use
- **Logout** — deletes the refresh token from DB, fully invalidating the session server-side
- **Replay attack prevention** — if a used refresh token is presented again, it is rejected

#### 2. Module Architecture (Controller / Service / Routes / DTO)
Each feature is a self-contained module:
```
modules/auth/
  auth.controller.ts   → handles HTTP, delegates to service
  auth.service.ts      → business logic only
  auth.routes.ts       → route definitions + Swagger JSDoc
  dto/auth.dto.ts      → Zod schemas for request validation
```

#### 3. Zod DTO Validation
Every request body is validated by a Zod schema before reaching the controller. Invalid inputs return a descriptive `400` with field-level error messages — no crashes, no silent bad data.

#### 4. Standardised API Response & Error Classes
- `ApiResponse` — every success response has `{ success, message, data }`
- `ApiError` — operational errors (400/401/403/404/409) vs unexpected crashes are handled differently; unexpected errors are logged and return a generic `500` without leaking internals

#### 5. Request Interceptor + Winston Logger
- Custom Express interceptor logs every request: method, URL, status code, and response time
- Winston writes to console in dev and to `logs/combined.log` + `logs/error.log` in all environments

#### 6. Pagination on All List Endpoints
List endpoints support `?page=1&limit=10` with a full pagination envelope:
```json
{
  "items": [...],
  "total": 42,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```

#### 7. Auto Slot + Schedule on Upload
When a teacher uploads content, the system automatically:
- Creates a `ContentSlot` for the subject if one doesn't exist
- Creates a `ContentSchedule` entry with the next available `rotation_order`

No manual slot management needed.

#### 8. Seed Script
`npm run db:seed` creates 1 principal and 3 teachers with known credentials — ready to test immediately.

---

## Setup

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

### 4. Migrate and seed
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

### Public Broadcasting (no auth required)
| Method | Route |
|---|---|
| GET | `/api/content/live/:teacherId` |
| GET | `/api/content/live/:teacherId?subject=maths` |

---

## Auth Flow

```
POST /api/auth/login
→ { accessToken (15m), refreshToken (7d) }

# Use on protected routes:
Authorization: Bearer <accessToken>

# When access token expires:
POST /api/auth/refresh  { refreshToken }
→ { new accessToken, new refreshToken }  ← old token is invalidated

# Logout:
POST /api/auth/logout
→ refresh token deleted from DB
```

## Scheduling Logic

The `/api/content/live/:teacherId` endpoint uses **stateless, deterministic rotation**:

1. Fetch all `approved` content for the teacher where `start_time ≤ now ≤ end_time`
2. Group by subject; sort each group by `rotation_order`
3. `totalCycle` = sum of all slot durations (seconds)
4. `position = floor(Date.now() / 1000) % totalCycle`
5. Walk the list to find the currently active slot

No cron jobs. No shared state. Every server instance computes the same answer.

## Edge Cases Handled

| Scenario | Response |
|---|---|
| No approved content | `{ message: "No content available", data: null }` |
| Approved but outside time window | Same |
| Content with no `start_time`/`end_time` | Excluded (NULL comparison in PostgreSQL) |
| Content with no schedule entry | Skipped in rotation |
| Invalid or non-teacher `teacherId` | Same |
| Invalid subject query | Same |

## Scripts

| Command | Purpose |
|---|---|
| `docker-compose up -d` | Start Postgres |
| `npm run dev` | Start dev server (tsx + nodemon) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled build |
| `npm run db:generate` | Generate migration from schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed accounts |

## Assumptions

- No email verification on registration
- Refresh token stored as-is in DB (feach feature is a self-contained module:
```or production: hash with bcrypt)
- File storage is local disk (`/uploads`); S3 upgrade would require only changing `upload.service.ts`
- Content without `start_time`/`end_time` is intentionally excluded from the live feed
