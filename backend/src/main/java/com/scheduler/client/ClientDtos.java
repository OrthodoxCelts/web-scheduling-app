package com.scheduler.client;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public final class ClientDtos {

    private ClientDtos() {}

    public record ClientRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @Email @Size(max = 255) String email,
            @Size(max = 50) String phone,
            String notes,
            @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex color like #1976d2") String color,
            Boolean active) {}

    public record ClientResponse(
            Long id,
            String firstName,
            String lastName,
            String fullName,
            String email,
            String phone,
            String notes,
            String color,
            boolean active,
            OffsetDateTime createdAt) {

        public static ClientResponse from(Client c) {
            return new ClientResponse(c.getId(), c.getFirstName(), c.getLastName(), c.getFullName(),
                    c.getEmail(), c.getPhone(), c.getNotes(), c.getColor(), c.isActive(), c.getCreatedAt());
        }
    }
}
