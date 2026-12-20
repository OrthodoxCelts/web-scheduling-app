package com.scheduler.user;

import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.common.TooManyAttemptsException;
import com.scheduler.user.UserDtos.UserRequest;
import com.scheduler.user.UserService.UserLink;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.MapSession;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserServiceTest {

    private static final String PASSWORD = "correct horse";

    private final UserRepository repo = mock(UserRepository.class);
    @SuppressWarnings("unchecked")
    private final FindByIndexNameSessionRepository<MapSession> sessions = mock(FindByIndexNameSessionRepository.class);
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final UserService service = new UserService(repo, encoder, sessions, new LoginAttempts());

    private final User ana = new User();

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(ana, "id", 7L);
        ana.setName("Ana");
        ana.setEmail("ana@example.com");
        ana.setRole(UserRole.STAFF);
        ana.setPasswordHash(encoder.encode(PASSWORD));
        when(repo.findById(7L)).thenReturn(Optional.of(ana));
        when(repo.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(sessions.findByPrincipalName("7")).thenReturn(Map.of("s1", new MapSession("s1")));
    }

    private static UserRequest request(UserRole role, Boolean active) {
        return new UserRequest("Ana", "ana@example.com", role, active);
    }

    private String linkForAna() {
        String token = service.createLink(7L).token();
        when(repo.findByLinkHash(ana.getLinkHash())).thenReturn(Optional.of(ana));
        return token;
    }

    @Test
    void logsInIgnoringCaseOfEmail() {
        assertThat(service.login(" Ana@Example.com ", PASSWORD)).isSameAs(ana);
    }

    @Test
    void refusesWrongPasswordUnknownInactiveAndPendingUsersAlike() {
        assertThatThrownBy(() -> service.login("ana@example.com", "wrong")).isInstanceOf(BadCredentialsException.class);
        assertThatThrownBy(() -> service.login("no@example.com", PASSWORD)).isInstanceOf(BadCredentialsException.class);
        ana.setActive(false);
        assertThatThrownBy(() -> service.login("ana@example.com", PASSWORD)).isInstanceOf(BadCredentialsException.class);
        ana.setActive(true);
        ana.setPasswordHash(null);
        assertThatThrownBy(() -> service.login("ana@example.com", PASSWORD)).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void blocksGuessingEvenWithTheRightPassword() {
        for (int i = 0; i < LoginAttempts.MAX_FAILURES; i++) {
            assertThatThrownBy(() -> service.login("ana@example.com", "wrong"))
                    .isInstanceOf(BadCredentialsException.class);
        }
        assertThatThrownBy(() -> service.login("ANA@example.com", PASSWORD))
                .isInstanceOf(TooManyAttemptsException.class);
        // A new password lifts the block.
        service.setPassword(linkForAna(), "another password");
        assertThat(service.login("ana@example.com", "another password")).isSameAs(ana);
    }

    @Test
    void attemptsAreForgottenAfterTheWindow() {
        Instant start = Instant.parse("2026-01-01T10:00:00Z");
        Clock clock = mock(Clock.class);
        when(clock.instant()).thenReturn(start);
        LoginAttempts attempts = new LoginAttempts(clock);
        for (int i = 0; i < LoginAttempts.MAX_FAILURES; i++) assertThat(attempts.tryAcquire("a")).isTrue();
        assertThat(attempts.tryAcquire("a")).isFalse();
        assertThat(attempts.tryAcquire("b")).isTrue();
        when(clock.instant()).thenReturn(start.plus(LoginAttempts.WINDOW));
        assertThat(attempts.tryAcquire("a")).isTrue();
    }

    @Test
    void newUserGetsALinkAndNoPassword() {
        UserLink link = service.create(new UserRequest(" Ivan ", "Ivan@Example.com", UserRole.STAFF, null));
        assertThat(link.user().getName()).isEqualTo("Ivan");
        assertThat(link.user().getEmail()).isEqualTo("ivan@example.com");
        assertThat(link.user().getPasswordHash()).isNull();
        assertThat(link.user().getLinkHash()).isEqualTo(UserService.sha256(link.token())).isNotEqualTo(link.token());
    }

    @Test
    void emailsAreUnique() {
        assertThatThrownBy(() -> service.create(new UserRequest("X", "ANA@example.com", UserRole.STAFF, null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void linkSetsThePasswordOnceAndEndsSessions() {
        String token = linkForAna();
        service.setPassword(token, "another password");
        assertThat(encoder.matches("another password", ana.getPasswordHash())).isTrue();
        assertThat(ana.getLinkHash()).isNull();
        verify(sessions).deleteById("s1");
    }

    @Test
    void refusesExpiredLinksAndWeakPasswords() {
        String token = linkForAna();
        assertThatThrownBy(() -> service.setPassword(token, "short")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.setPassword(token, "š".repeat(37))).isInstanceOf(IllegalArgumentException.class);
        ana.setLink(ana.getLinkHash(), OffsetDateTime.now(ZoneOffset.UTC).minusSeconds(1));
        assertThatThrownBy(() -> service.setPassword(token, "another password")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.linkOwner("made up")).isInstanceOf(NotFoundException.class);
    }

    @Test
    void deactivatingOrChangingRoleEndsSessions() {
        service.update(7L, request(UserRole.STAFF, true), 1L);
        verify(sessions, never()).deleteById(any());
        service.update(7L, request(UserRole.ADMIN, true), 1L);
        verify(sessions, times(1)).deleteById("s1");
        linkForAna();
        service.update(7L, request(UserRole.ADMIN, false), 1L);
        verify(sessions, times(2)).deleteById("s1");
        assertThat(ana.getLinkHash()).isNull();
    }

    @Test
    void nobodyCanRemoveTheirOwnAccess() {
        assertThatThrownBy(() -> service.update(7L, request(UserRole.STAFF, false), 7L)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.update(7L, request(UserRole.ADMIN, true), 7L)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.delete(7L, 7L)).isInstanceOf(ConflictException.class);
        verify(repo, never()).delete(any());
    }

    @Test
    void firstAdminIsOnlyCreatedWithoutAnActiveOne() {
        assertThat(service.createFirstAdmin("Boss@example.com", PASSWORD)).isTrue();
        verify(repo).save(argThat(u -> u.getEmail().equals("boss@example.com") && u.getRole() == UserRole.ADMIN));
        when(repo.existsByRoleAndActiveTrueAndPasswordHashNotNull(UserRole.ADMIN)).thenReturn(true);
        assertThat(service.createFirstAdmin("other@example.com", PASSWORD)).isFalse();
    }
}
