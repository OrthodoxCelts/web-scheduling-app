package com.scheduler.trainingtype;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class TrainingTypeDtos {

    private TrainingTypeDtos() {}

    public record TrainingTypeRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 2000) String description,
            Boolean active) {}

    public record TrainingTypeResponse(Long id, String name, String description, boolean active) {

        public static TrainingTypeResponse from(TrainingType t) {
            return new TrainingTypeResponse(t.getId(), t.getName(), t.getDescription(), t.isActive());
        }
    }
}
