# Web scheduling app

Schedule physical therapy, trainings and doctor's appointments for your clients on a calendar.

- **Frontend:** Next.js (App Router, TypeScript), MUI, MUI X Date Pickers, FullCalendar
- **Backend:** Java 21, Spring Boot 3.5 (Web, Data JPA, Validation), Flyway
- **Database:** PostgreSQL

## Features

- **Serbian and English:** switch with the flags in the top bar. Serbian is the default, and the choice is
  remembered in the browser. Names, notes and training types are shown as they were entered.
- **Clients:** add, edit, search, deactivate and delete clients (name, email, phone, notes, calendar color).
- **Doctors & trainers:** add, edit, deactivate and delete the people who lead appointments, each with a
  role, a calendar color, and marked as in-house or external.
- **Training types:** add, edit, deactivate and delete the types offered for trainings. Types in use can only
  be deactivated. Renaming a type also updates the generated titles of its trainings.
- **Three kinds of appointment:**

  | Kind                 | People                                                  | Led by   |
  |----------------------|---------------------------------------------------------|----------|
  | Physical therapy     | 1–4 at the same time, across all overlapping sessions (the form points out more than the usual 2) | optional |
  | Training, individual | 1–2                                                     | optional |
  | Training, group      | 1 or more                                               | optional |
  | Doctor's appointment | 1                                                       | required, a doctor (in-house or external) |

  A doctor or a trainer can lead therapy and trainings.
- **Parallel appointments:** several doctors and trainers can each have their own appointment at the same
  time, for example four individual trainings with up to 2 people each. *Save and add another at this time*
  keeps the form open for the next one.
- **People without names:** enter how many people are coming instead of (or on top of) picking clients.
  They count towards the limits. An appointment without any named client needs a doctor or trainer.
- **Calendar:** month, week and day views. Appointments take the color of their doctor or trainer, or of their
  (first) client; switch with *Color by*. Dots show each client's color. An icon on each
  appointment shows its kind. Use *Show appointments* above the calendar to hide or show a kind.
- **Three ways to schedule:**
  1. **Drag a client** from the left sidebar and drop them on a day and time. The appointment
     is saved right away with the duration and kind set in the sidebar. Turn off *Save instantly on drop*
     to review it in a pre-filled form first. Doctor's appointments always open the form.
  2. **Click or drag over empty time** on the calendar to open the form. A click starts with 60 minutes;
     dragging over more than 30 minutes uses the range you dragged.
  3. **The orange + button** opens the full form: kind, clients, doctor, title, day, start time,
     duration, location and notes.
- **On a phone:** the calendar opens on one day, with 3-day and month views. Tap a time to schedule, tap an
  appointment to edit it, and hold an appointment to drag it. The client sidebar is hidden on small screens.
- **Rescheduling:** drag an appointment to move it, or drag its bottom edge to change its length.
  Click an appointment to edit it, change its status (scheduled, done, cancelled, no-show) or delete it.
- **Done by itself:** a scheduled appointment becomes *Done* (`COMPLETED` in the API) when its end time passes.
  Moving it to a future time makes it scheduled again. Cancelled and no-show appointments keep their status.
- **Double-booking protection:** when a client, doctor or trainer is already booked at that time, the app asks
  whether you want to schedule anyway. Therapy sessions can share a leader.
  Appointments without a leader are treated as led by the same person.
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

To try it on a phone in the same Wi-Fi network, open `http://<your computer's IP address>:3000`.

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
| GET    | `/api/doctors?activeOnly=` | List doctors and trainers                           |
| POST   | `/api/doctors`             | Create a doctor or trainer (`role`: `DOCTOR` or `TRAINER`) |
| PUT    | `/api/doctors/{id}`        | Update a doctor or trainer                          |
| DELETE | `/api/doctors/{id}`        | Delete a doctor or trainer without appointments     |
| GET    | `/api/training-types`      | List training types                                 |
| POST   | `/api/training-types`      | Create a training type                              |
| PUT    | `/api/training-types/{id}` | Update a training type                              |
| DELETE | `/api/training-types/{id}` | Delete a training type that no appointment uses     |
| GET    | `/api/appointments?from=&to=&clientId=` | Appointments in a time range (ISO-8601) |
| POST   | `/api/appointments`        | Create an appointment (`allowOverlap: true` to double-book) |
| PUT    | `/api/appointments/{id}`   | Update an appointment                               |
| PATCH  | `/api/appointments/{id}/time` | Move or resize an appointment (`start`, `end`)   |
| DELETE | `/api/appointments/{id}`   | Delete an appointment                               |

`kind` is `THERAPY`, `TRAINING` or `DOCTOR_VISIT`. Trainings also need `trainingFormat`
(`INDIVIDUAL` or `GROUP`) and `trainingTypeId`; doctor visits need `doctorId`.
`doctorId` is the leader, a doctor or a trainer. Send `clientIds: []` with `unnamedPeople` and `doctorId` to book
without named clients.

Error messages are in Serbian when `Accept-Language` is `sr`, otherwise in English. Generated titles are stored
in English and translated by the app.

Errors use RFC 7807 problem details: `400` validation (with per-field `errors`) and headcount limits,
`404` not found, `409` double booking, duplicate email or training type name, or deleting a doctor or training type that has appointments.

Example:

```bash
curl -X POST localhost:8080/api/appointments -H 'Content-Type: application/json' -d '{
  "kind": "TRAINING", "trainingFormat": "INDIVIDUAL", "trainingTypeId": 1, "clientIds": [1, 2],
  "start": "2026-12-14T09:00:00+01:00", "end": "2026-12-14T10:00:00+01:00",
  "location": "Gym"
}'
```

## Project layout

```
backend/   Spring Boot service
  src/main/java/com/scheduler/client    Client entity, repository, service, controller
  src/main/java/com/scheduler/doctor    Doctor entity (doctors and trainers), repository, service, controller
  src/main/java/com/scheduler/trainingtype  Training type entity, repository, service, controller
  src/main/java/com/scheduler/appointment  Appointment entity, repository, service (scheduling rules), controller
  src/main/resources/db/migration       Flyway SQL migrations
frontend/  Next.js app
  src/app/page.tsx                      Calendar page
  src/app/clients/page.tsx              Client management
  src/app/doctors/page.tsx              Doctor and trainer management
  src/app/training-types/page.tsx       Training type management
  src/components/                       Calendar, sidebar, dialogs
  src/lib/api.ts                        Typed API client
  src/lib/i18n.ts                       All texts, in Serbian and English
```

## Tests

```bash
cd backend && mvn test
```
