package com.scheduler.appointment;

import com.scheduler.client.Client;
import com.scheduler.doctor.Doctor;
import com.scheduler.doctor.StaffRole;
import com.scheduler.trainingtype.TrainingType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public final class AppointmentDtos {

    private AppointmentDtos() {}

    public record AppointmentRequest(
            @NotNull AppointmentKind kind,
            /* Can be empty when unnamedPeople is set. */
            @NotNull List<@NotNull Long> clientIds,
            /* People who attend but aren't in the client list. */
            @Min(0) @Max(500) int unnamedPeople,
            /* Doctor or trainer. Required for DOCTOR_VISIT (a doctor) and when there are no clients. */
            Long doctorId,
            /* Both required for TRAINING, ignored otherwise. */
            TrainingFormat trainingFormat,
            Long trainingTypeId,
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

    public record DoctorSummary(Long id, String fullName, StaffRole role, String color, boolean external) {
        static DoctorSummary from(Doctor d) {
            return d == null ? null : new DoctorSummary(
                    d.getId(), d.getFullName(), d.getRole(), d.getColor(), d.isExternal());
        }
    }

    public record TrainingTypeSummary(Long id, String name) {
        static TrainingTypeSummary from(TrainingType t) {
            return t == null ? null : new TrainingTypeSummary(t.getId(), t.getName());
        }
    }

    public record AppointmentResponse(
            Long id,
            AppointmentKind kind,
            List<ClientSummary> clients,
            int unnamedPeople,
            DoctorSummary doctor,
            TrainingFormat trainingFormat,
            TrainingTypeSummary trainingType,
            String title,
            OffsetDateTime start,
            OffsetDateTime end,
            String location,
            String notes,
            AppointmentStatus status) {

        public static AppointmentResponse from(Appointment a) {
            return new AppointmentResponse(a.getId(), a.getKind(),
                    a.getClients().stream().map(ClientSummary::from).toList(), a.getUnnamedPeople(),
                    DoctorSummary.from(a.getDoctor()), a.getTrainingFormat(),
                    TrainingTypeSummary.from(a.getTrainingType()),
                    a.getTitle(), a.getStartTime(), a.getEndTime(),
                    a.getLocation(), a.getNotes(), a.getCurrentStatus());
        }
    }
}
