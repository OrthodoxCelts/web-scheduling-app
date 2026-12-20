package com.scheduler.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class UserDtos {

    private UserDtos() {}

    public record UserRequest(
            @NotBlank @Size(max = 200) String name,
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull UserRole role,
            Boolean active) {}

    /** pending: the person hasn't chosen a password yet. */
    public record UserResponse(Long id, String name, String email, UserRole role, boolean active, boolean pending) {

        public static UserResponse from(User u) {
            return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive(),
                    u.getPasswordHash() == null);
        }
    }

    /** token: goes into the link for choosing a password. It can't be read again later. */
    public record UserLinkResponse(UserResponse user, String token) {}

    public record LoginRequest(
            @NotBlank @Size(max = 254) String email,
            @NotBlank @Size(max = 200) String password) {}

    public record LinkRequest(@NotBlank @Size(max = 100) String token) {}

    public record LinkOwnerResponse(String name, String email) {}

    public record SetPasswordRequest(
            @NotBlank @Size(max = 100) String token,
            @NotBlank @Size(max = 200) String password) {}
}
