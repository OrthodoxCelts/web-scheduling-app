package com.scheduler.user;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    List<User> findAllByOrderByName();

    Optional<User> findByEmail(String email);

    /** Locked, so that a link can't be used twice at the same time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findByLinkHash(String linkHash);

    boolean existsByRoleAndActiveTrueAndPasswordHashNotNull(UserRole role);
}
