-- Training types move from a fixed list in the code to a table that users can edit.
CREATE TABLE training_type (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_training_type_name ON training_type (lower(name));

INSERT INTO training_type (name)
VALUES ('Strength'), ('Cardio'), ('HIIT'), ('Mobility'), ('Yoga'), ('Pilates'), ('CrossFit'), ('Assessment'), ('Other');

ALTER TABLE appointment ADD COLUMN training_type_id BIGINT REFERENCES training_type (id);

UPDATE appointment a
SET training_type_id = t.id
FROM training_type t
WHERE upper(t.name) = a.training_type;

-- Generated titles use the type's name, and two names are now spelled differently.
UPDATE appointment SET title = replace(title, 'Hiit', 'HIIT')
WHERE title IN ('Hiit session', 'Hiit group session');
UPDATE appointment SET title = replace(title, 'Crossfit', 'CrossFit')
WHERE title IN ('Crossfit session', 'Crossfit group session');

ALTER TABLE appointment
    DROP CONSTRAINT ck_appointment_training,
    DROP COLUMN training_type,
    ADD CONSTRAINT ck_appointment_training CHECK (
        (kind = 'TRAINING') = (training_format IS NOT NULL)
        AND (kind = 'TRAINING') = (training_type_id IS NOT NULL));

CREATE INDEX ix_appointment_training_type ON appointment (training_type_id);
