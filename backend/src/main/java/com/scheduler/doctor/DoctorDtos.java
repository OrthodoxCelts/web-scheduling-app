package com.scheduler.doctor;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class DoctorDtos {

    private DoctorDtos() {}

    public record DoctorRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            /* Defaults to DOCTOR. */
            StaffRole role,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex color like #1976d2") String color,
            @Size(max = 150) String specialty,
            @Email @Size(max = 255) String email,
            @Size(max = 50) String phone,
            boolean external,
            Boolean active) {}

    public record DoctorResponse(
            Long id,
            String firstName,
            String lastName,
            String fullName,
            StaffRole role,
            String color,
            String specialty,
            String email,
            String phone,
            boolean external,
            boolean active) {

        public static DoctorResponse from(Doctor d) {
            return new DoctorResponse(d.getId(), d.getFirstName(), d.getLastName(), d.getFullName(),
                    d.getRole(), d.getColor(),
                    d.getSpecialty(), d.getEmail(), d.getPhone(), d.isExternal(), d.isActive());
        }
    }
}
