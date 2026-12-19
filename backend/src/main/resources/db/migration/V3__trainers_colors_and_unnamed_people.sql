-- The doctor table now holds everyone who leads appointments: doctors and trainers.
ALTER TABLE doctor
    ADD COLUMN role  VARCHAR(20) NOT NULL DEFAULT 'DOCTOR',
    ADD COLUMN color VARCHAR(7)  NOT NULL DEFAULT '#1976d2',
    ADD CONSTRAINT ck_doctor_role CHECK (role IN ('DOCTOR', 'TRAINER'));

-- Give existing doctors different calendar colors.
UPDATE doctor d
SET color = (ARRAY['#1976d2', '#e91e63', '#4caf50', '#ff9800', '#9c27b0',
                   '#00acc1', '#f44336', '#795548', '#3f51b5', '#607d8b'])[1 + (n.rn - 1) % 10]
FROM (SELECT id, row_number() OVER (ORDER BY id) AS rn FROM doctor) n
WHERE n.id = d.id;

-- People who attend but aren't (yet) in the client table.
ALTER TABLE appointment
    ADD COLUMN unnamed_people INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_appointment_unnamed_people CHECK (unnamed_people >= 0);
