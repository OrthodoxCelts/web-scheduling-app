# Web scheduling app

Schedule workouts for your clients on a calendar.

- **Frontend:** Next.js (App Router, TypeScript), MUI, MUI X Date Pickers, FullCalendar
- **Backend:** Java 21, Spring Boot 3.5 (Web, Data JPA, Validation), Flyway
- **Database:** PostgreSQL

## Features

- **Clients:** add, edit, search, deactivate and delete clients (name, email, phone, notes, calendar color).
- **Calendar:** month, week and day views. Workouts are colored by client.
- **Three ways to schedule:**
  1. **Drag a client** from the left sidebar and drop them on a day and time. A pre-filled form opens
     so you can review it. Turn on *Save instantly on drop* to skip the form and use the default
     duration and type set in the sidebar.
  2. **Click or drag over empty time** on the calendar to open the form with that time range.
  3. **The orange + button** opens the full form: client, workout type, title, day, start time,
     duration, location and notes.
- **Rescheduling:** drag a workout to move it, or drag its bottom edge to change its length.
  Click a workout to edit it, change its status (scheduled, completed, cancelled, no-show) or delete it.
- **Double-booking protection:** overlapping workouts are rejected, and the app asks
  whether you want to schedule anyway. Cancelled workouts don't count.

## Run with Docker

```bash
docker compose up --build
```

Then open http://localhost:3000. The API is at http://localhost:8080/api.

## Run locally (development)

Requirements: Java 21, Maven 3.9+, Node.js 20+, PostgreSQL 14+.

```bash
# 1. Database (or: docker compose up db)
createuser -P scheduler          # password: scheduler
createdb -O scheduler scheduler

# 2. Backend: http://localhost:8080 (Flyway creates the tables on startup)
cd backend
mvn spring-boot:run

# 3. Frontend: http://localhost:3000
cd frontend
npm install
npm run dev
```

The frontend proxies `/api/*` to the backend, so the browser never calls the backend directly.
Set `BACKEND_URL` to change the target (default `http://localhost:8080`).

### Backend configuration (environment variables)

| Variable       | Default                                       |
|----------------|-----------------------------------------------|
| `DB_URL`       | `jdbc:postgresql://localhost:5432/scheduler`  |
| `DB_USER`      | `scheduler`                                   |
| `DB_PASSWORD`  | `scheduler`                                   |
| `SERVER_PORT`  | `8080`                                        |
| `CORS_ORIGINS` | `http://localhost:3000`                       |

## REST API

| Method | Path                       | Description                                         |
|--------|----------------------------|-----------------------------------------------------|
| GET    | `/api/clients?q=&activeOnly=` | List and search clients                          |
| POST   | `/api/clients`             | Create a client                                     |
| PUT    | `/api/clients/{id}`        | Update a client                                     |
| DELETE | `/api/clients/{id}`        | Delete a client and their workouts                  |
| GET    | `/api/workouts?from=&to=&clientId=` | Workouts in a time range (ISO-8601)        |
| POST   | `/api/workouts`            | Create a workout (`allowOverlap: true` to double-book) |
| PUT    | `/api/workouts/{id}`       | Update a workout                                    |
| PATCH  | `/api/workouts/{id}/time`  | Move or resize a workout (`start`, `end`)           |
| DELETE | `/api/workouts/{id}`       | Delete a workout                                    |

Errors use RFC 7807 problem details: `400` validation (with per-field `errors`),
`404` not found, `409` double booking or duplicate email.

Example:

```bash
curl -X POST localhost:8080/api/workouts -H 'Content-Type: application/json' -d '{
  "clientId": 1, "type": "STRENGTH",
  "start": "2026-12-14T09:00:00+01:00", "end": "2026-12-14T10:00:00+01:00",
  "location": "Gym"
}'
```

## Project layout

```
backend/   Spring Boot service
  src/main/java/com/scheduler/client    Client entity, repository, service, controller
  src/main/java/com/scheduler/workout   Workout entity, repository, service, controller
  src/main/resources/db/migration       Flyway SQL migrations
frontend/  Next.js app
  src/app/page.tsx                      Calendar page
  src/app/clients/page.tsx              Client management
  src/components/                       Calendar, sidebar, dialogs
  src/lib/api.ts                        Typed API client
```

## Tests

```bash
cd backend && mvn test
```
