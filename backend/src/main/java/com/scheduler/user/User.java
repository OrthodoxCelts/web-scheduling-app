package com.scheduler.user;

import jakarta.persistence.*;

import java.time.OffsetDateTime;

/** Someone from the staff who can log in. */
@Entity
@Table(name = "app_user")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Always lowercase. */
    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    @Column(nullable = false)
    private boolean active = true;

    /** Null until the person chooses a password. */
    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "link_hash")
    private String linkHash;

    @Column(name = "link_expires_at")
    private OffsetDateTime linkExpiresAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = updatedAt = OffsetDateTime.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public UserRole getRole() { return role; }
    public void setRole(UserRole role) { this.role = role; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getLinkHash() { return linkHash; }
    public OffsetDateTime getLinkExpiresAt() { return linkExpiresAt; }

    public void setLink(String hash, OffsetDateTime expiresAt) {
        linkHash = hash;
        linkExpiresAt = expiresAt;
    }

    public void clearLink() {
        setLink(null, null);
    }
}
