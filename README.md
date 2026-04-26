# Content Broadcasting System

A backend API for distributing subject-based content from teachers to students, with principal-controlled approval workflow and time-based scheduling.

## Tech Stack

| Concern | Choice |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js (NestJS-style structure) |
| ORM | Drizzle ORM |
| Database | PostgreSQL 15 |
| Auth | JWT (access + refresh tokens) + bcryptjs |
| Validation | Zod |
| File Upload | Multer (local disk) |
| Docs | Swagger UI (`/api-docs`) |
| Logging | Winston + custom request interceptor |
| Container | Docker + docker-compose |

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
# Edit .env and set strong secrets for ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET
```

### 4. Generate and run DB migrations

```bash
npm run db:generate
npm run db:migrate
```

### 5. Seed the database

```bash
npm run db:seed
```

Seeded accounts:

| Role | Email | Password |
|---|---|---|
| Principal | principal@school.com | Principal@123 |docker-compose down -v
| Teacher | alice@school.com | Teacher@123 |
| Teacher | bob@school.com | Teacher@123 |
| Teacher | carol@school.com | Teacher@123 |

### 6. Start the server

```bash
npm run dev
```

API runs at `http://localhost:3000`  
Swagger docs at `http://localhost:3000/api-docs`

## API Overview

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
| GET | `/api/content/my` | Yes | teacher |
| GET | `/api/content/all` | Yes | principal |
| GET | `/api/content/pending` | Yes | principal |
| PUT | `/api/content/:id/approve` | Yes | principal |
| PUT | `/api/content/:id/reject` | Yes | principal |

### Public Broadcasting
| Method | Route | Auth |
|---|---|---|
| GET | `/api/content/live/:teacherId` | No |
| GET | `/api/content/live/:teacherId?subject=maths` | No |

## Auth Flow

1. `POST /api/auth/login` → returns `accessToken` (15m) and `refreshToken` (7d)
2. Pass `Authorization: Bearer <accessToken>` on protected routes
3. When access token expires: `POST /api/auth/refresh` with `{ refreshToken }` → new token pair
4. Refresh tokens are rotated on every use and invalidated on logout

## Content Lifecycle

```
uploaded → pending → approved / rejected
```

- Teacher uploads content with optional `startTime`, `endTime`, `rotationDuration`
- Principal approves or rejects (rejection requires a reason)
- Approved content is only broadcast within the `startTime`–`endTime` window

## Scheduling Logic

The `/api/content/live/:teacherId` endpoint uses a stateless time-based rotation:

1. Fetch all approved content for the teacher within the active time window
2. Group by subject; sort each group by `rotation_order`
3. Total cycle = sum of all slot durations (in seconds)
4. `position = floor(now / 1000) % totalCycle`
5. Walk the rotation list to find the current slot

No cron jobs or timers — the algorithm is purely deterministic.

## Edge Cases

| Scenario | Response |
|---|---|
| No approved content | `{ message: "No content available", data: null }` |
| Approved but outside time window | Same as above |
| Invalid / non-existent teacherId | Same as above |
| Invalid subject query | Same as above |

## Folder Structure

```
src/
  config/         DB connection
  common/         ApiResponse, ApiError, interceptors, middlewares
  db/             Schema, migrations, seed
  modules/
    auth/         Register, login, refresh, logout
    content/      Upload, list, approve, reject
    upload/       Multer config
    scheduling/   Live content rotation
  utils/          Logger, JWT, hash
  types/          Express type augmentation
  main.ts         Bootstrap
  app.ts          Express app factory
```

## Assumptions

- No email verification on registration (out of scope)
- Refresh token stored as plaintext in DB (for production: hash it with bcrypt)
- File storage is local disk (`/uploads`); S3 is a bonus not implemented
- A content item without `start_time`/`end_time` will never appear in the live feed
