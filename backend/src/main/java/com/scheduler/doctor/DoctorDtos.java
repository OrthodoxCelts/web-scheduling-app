package com.scheduler.doctor;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class DoctorDtos {

    private DoctorDtos() {}

    public record DoctorRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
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
            String specialty,
            String email,
            String phone,
            boolean external,
            boolean active) {

        public static DoctorResponse from(Doctor d) {
            return new DoctorResponse(d.getId(), d.getFirstName(), d.getLastName(), d.getFullName(),
                    d.getSpecialty(), d.getEmail(), d.getPhone(), d.isExternal(), d.isActive());
        }
    }
}
