-- Doctors who perform appointments: in-house staff or external.
CREATE TABLE doctor (
    id          BIGSERIAL PRIMARY KEY,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    specialty   VARCHAR(150),
    email       VARCHAR(255),
    phone       VARCHAR(50),
    external    BOOLEAN      NOT NULL DEFAULT FALSE,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Workouts become one of three kinds of appointment. Existing rows are individual trainings.
ALTER TABLE workout RENAME TO appointment;
ALTER TABLE appointment RENAME COLUMN workout_type TO training_type;
ALTER TABLE appointment RENAME CONSTRAINT ck_workout_time TO ck_appointment_time;
ALTER INDEX ix_workout_start RENAME TO ix_appointment_start;

ALTER TABLE appointment
    ALTER COLUMN training_type DROP NOT NULL,
    ADD COLUMN kind            VARCHAR(20) NOT NULL DEFAULT 'TRAINING',
    ADD COLUMN training_format VARCHAR(20),
    ADD COLUMN doctor_id       BIGINT REFERENCES doctor (id);

UPDATE appointment SET training_format = 'INDIVIDUAL';
ALTER TABLE appointment ALTER COLUMN kind DROP DEFAULT;

ALTER TABLE appointment
    ADD CONSTRAINT ck_appointment_kind CHECK (kind IN ('THERAPY', 'TRAINING', 'DOCTOR_VISIT')),
    ADD CONSTRAINT ck_appointment_training CHECK (
        (kind = 'TRAINING') = (training_format IS NOT NULL)
        AND (kind = 'TRAINING') = (training_type IS NOT NULL)),
    ADD CONSTRAINT ck_appointment_visit_doctor CHECK (kind <> 'DOCTOR_VISIT' OR doctor_id IS NOT NULL);

CREATE INDEX ix_appointment_doctor ON appointment (doctor_id);

-- An appointment can now have several clients.
CREATE TABLE appointment_client (
    appointment_id BIGINT NOT NULL REFERENCES appointment (id) ON DELETE CASCADE,
    client_id      BIGINT NOT NULL REFERENCES client (id) ON DELETE CASCADE,
    PRIMARY KEY (appointment_id, client_id)
);
CREATE INDEX ix_appointment_client_client ON appointment_client (client_id);

INSERT INTO appointment_client (appointment_id, client_id)
SELECT id, client_id FROM appointment;

ALTER TABLE appointment DROP COLUMN client_id; -- also drops ix_workout_client
