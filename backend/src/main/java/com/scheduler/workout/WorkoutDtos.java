package com.scheduler.workout;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public final class WorkoutDtos {

    private WorkoutDtos() {}

    public record WorkoutRequest(
            @NotNull Long clientId,
            @Size(max = 150) String title,
            @NotNull WorkoutType type,
            @NotNull OffsetDateTime start,
            @NotNull OffsetDateTime end,
            @Size(max = 200) String location,
            String notes,
            WorkoutStatus status,
            /* When true, the service skips the double-booking check. */
            boolean allowOverlap) {}

    /** Partial update used by calendar drag/resize: only times change. */
    public record RescheduleRequest(
            @NotNull OffsetDateTime start,
            @NotNull OffsetDateTime end,
            boolean allowOverlap) {}

    public record WorkoutResponse(
            Long id,
            Long clientId,
            String clientName,
            String clientColor,
            String title,
            WorkoutType type,
            OffsetDateTime start,
            OffsetDateTime end,
            String location,
            String notes,
            WorkoutStatus status) {

        public static WorkoutResponse from(Workout w) {
            var c = w.getClient();
            return new WorkoutResponse(w.getId(), c.getId(), c.getFullName(), c.getColor(),
                    w.getTitle(), w.getType(), w.getStartTime(), w.getEndTime(),
                    w.getLocation(), w.getNotes(), w.getStatus());
        }
    }
}
