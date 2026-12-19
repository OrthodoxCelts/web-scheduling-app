package com.scheduler.appointment;

import com.scheduler.client.Client;
import com.scheduler.doctor.Doctor;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public final class AppointmentDtos {

    private AppointmentDtos() {}

    public record AppointmentRequest(
            @NotNull AppointmentKind kind,
            @NotEmpty List<@NotNull Long> clientIds,
            /* Required for DOCTOR_VISIT. */
            Long doctorId,
            /* Both required for TRAINING, ignored otherwise. */
            TrainingFormat trainingFormat,
            TrainingType trainingType,
            @Size(max = 150) String title,
            @NotNull OffsetDateTime start,
            @NotNull OffsetDateTime end,
            @Size(max = 200) String location,
            String notes,
            AppointmentStatus status,
            /* When true, the service skips the double-booking check (but not the headcount limits). */
            boolean allowOverlap) {}

    /** Partial update used by calendar drag/resize: only times change. */
    public record RescheduleRequest(
            @NotNull OffsetDateTime start,
            @NotNull OffsetDateTime end,
            boolean allowOverlap) {}

    public record ClientSummary(Long id, String fullName, String color) {
        static ClientSummary from(Client c) {
            return new ClientSummary(c.getId(), c.getFullName(), c.getColor());
        }
    }

    public record DoctorSummary(Long id, String fullName, boolean external) {
        static DoctorSummary from(Doctor d) {
            return d == null ? null : new DoctorSummary(d.getId(), d.getFullName(), d.isExternal());
        }
    }

    public record AppointmentResponse(
            Long id,
            AppointmentKind kind,
            List<ClientSummary> clients,
            DoctorSummary doctor,
            TrainingFormat trainingFormat,
            TrainingType trainingType,
            String title,
            OffsetDateTime start,
            OffsetDateTime end,
            String location,
            String notes,
            AppointmentStatus status) {

        public static AppointmentResponse from(Appointment a) {
            return new AppointmentResponse(a.getId(), a.getKind(),
                    a.getClients().stream().map(ClientSummary::from).toList(),
                    DoctorSummary.from(a.getDoctor()), a.getTrainingFormat(), a.getTrainingType(),
                    a.getTitle(), a.getStartTime(), a.getEndTime(),
                    a.getLocation(), a.getNotes(), a.getStatus());
        }
    }
}
