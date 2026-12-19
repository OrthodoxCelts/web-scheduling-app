# Web scheduling app

Schedule physical therapy, trainings and doctor's appointments for your clients on a calendar.

- **Frontend:** Next.js (App Router, TypeScript), MUI, MUI X Date Pickers, FullCalendar
- **Backend:** Java 21, Spring Boot 3.5 (Web, Data JPA, Validation), Flyway
- **Database:** PostgreSQL

## Features

- **Clients:** add, edit, search, deactivate and delete clients (name, email, phone, notes, calendar color).
- **Doctors:** add, edit, deactivate and delete doctors, marked as in-house or external.
- **Three kinds of appointment:**

  | Kind                 | People                                                  | Doctor   |
  |----------------------|---------------------------------------------------------|----------|
  | Physical therapy     | 1–4 at the same time, across all overlapping sessions (the form points out more than the usual 2) | optional |
  | Training, individual | 1–4                                                     | optional |
  | Training, group      | 3 or more                                               | optional |
  | Doctor's appointment | 1                                                       | required, in-house or external |

- **Calendar:** month, week and day views. Appointments are colored by kind, with a dot in each client's color.
  Click a kind above the calendar to hide or show it.
- **Three ways to schedule:**
  1. **Drag a client** from the left sidebar and drop them on a day and time. A pre-filled form opens
     so you can review it. Turn on *Save instantly on drop* to skip the form and use the default
     duration and kind set in the sidebar. Group trainings and doctor's appointments always open the form.
  2. **Click or drag over empty time** on the calendar to open the form with that time range.
  3. **The orange + button** opens the full form: kind, clients, doctor, title, day, start time,
     duration, location and notes.
- **Rescheduling:** drag an appointment to move it, or drag its bottom edge to change its length.
  Click an appointment to edit it, change its status (scheduled, completed, cancelled, no-show) or delete it.
- **Double-booking protection:** when a client or doctor is already booked at that time, the app asks
  whether you want to schedule anyway. Different doctors can work in parallel, and therapy sessions
  can share a doctor. Appointments without a doctor are treated as led by the same person.
  Cancelled appointments don't count. The limit of 4 people in therapy can't be overridden.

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
| DELETE | `/api/clients/{id}`        | Delete a client and the appointments only they attend |
| GET    | `/api/doctors?activeOnly=` | List doctors                                        |
| POST   | `/api/doctors`             | Create a doctor (`external: true` if not in-house)  |
| PUT    | `/api/doctors/{id}`        | Update a doctor                                     |
| DELETE | `/api/doctors/{id}`        | Delete a doctor without appointments                |
| GET    | `/api/appointments?from=&to=&clientId=` | Appointments in a time range (ISO-8601) |
| POST   | `/api/appointments`        | Create an appointment (`allowOverlap: true` to double-book) |
| PUT    | `/api/appointments/{id}`   | Update an appointment                               |
| PATCH  | `/api/appointments/{id}/time` | Move or resize an appointment (`start`, `end`)   |
| DELETE | `/api/appointments/{id}`   | Delete an appointment                               |

`kind` is `THERAPY`, `TRAINING` or `DOCTOR_VISIT`. Trainings also need `trainingFormat`
(`INDIVIDUAL` or `GROUP`) and `trainingType`; doctor visits need `doctorId`.

Errors use RFC 7807 problem details: `400` validation (with per-field `errors`) and headcount limits,
`404` not found, `409` double booking, duplicate email or deleting a doctor who has appointments.

Example:

```bash
curl -X POST localhost:8080/api/appointments -H 'Content-Type: application/json' -d '{
  "kind": "TRAINING", "trainingFormat": "INDIVIDUAL", "trainingType": "STRENGTH", "clientIds": [1, 2],
  "start": "2026-12-14T09:00:00+01:00", "end": "2026-12-14T10:00:00+01:00",
  "location": "Gym"
}'
```

## Project layout

```
backend/   Spring Boot service
  src/main/java/com/scheduler/client    Client entity, repository, service, controller
  src/main/java/com/scheduler/doctor    Doctor entity, repository, service, controller
  src/main/java/com/scheduler/appointment  Appointment entity, repository, service (scheduling rules), controller
  src/main/resources/db/migration       Flyway SQL migrations
frontend/  Next.js app
  src/app/page.tsx                      Calendar page
  src/app/clients/page.tsx              Client management
  src/app/doctors/page.tsx              Doctor management
  src/components/                       Calendar, sidebar, dialogs
  src/lib/api.ts                        Typed API client
```

## Tests

```bash
cd backend && mvn test
```
