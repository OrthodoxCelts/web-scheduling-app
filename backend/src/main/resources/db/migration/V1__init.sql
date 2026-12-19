CREATE TABLE client (
    id          BIGSERIAL PRIMARY KEY,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(255),
    phone       VARCHAR(50),
    notes       TEXT,
    color       VARCHAR(7)   NOT NULL DEFAULT '#1976d2',
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_client_email ON client (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE workout (
    id          BIGSERIAL PRIMARY KEY,
    client_id   BIGINT       NOT NULL REFERENCES client (id) ON DELETE CASCADE,
    title       VARCHAR(150) NOT NULL,
    workout_type VARCHAR(30) NOT NULL,
    start_time  TIMESTAMPTZ  NOT NULL,
    end_time    TIMESTAMPTZ  NOT NULL,
    location    VARCHAR(200),
    notes       TEXT,
    status      VARCHAR(20)  NOT NULL DEFAULT 'SCHEDULED',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_workout_time CHECK (end_time > start_time)
);

CREATE INDEX ix_workout_start ON workout (start_time);
CREATE INDEX ix_workout_client ON workout (client_id);
