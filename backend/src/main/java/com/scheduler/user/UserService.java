package com.scheduler.user;

import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.common.TooManyAttemptsException;
import com.scheduler.user.UserDtos.UserRequest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

import static com.scheduler.common.Texts.text;

@Service
public class UserService {

    static final int MIN_PASSWORD_LENGTH = 10;
    /** bcrypt ignores everything after this. */
    static final int MAX_PASSWORD_BYTES = 72;
    static final Duration LINK_VALIDITY = Duration.ofDays(3);

    /** token: the only time the link's secret is available. */
    public record UserLink(User user, String token) {}

    private final UserRepository repository;
    private final PasswordEncoder encoder;
    private final FindByIndexNameSessionRepository<?> sessions;
    private final LoginAttempts attempts;
    private final SecureRandom random = new SecureRandom();
    private final String unknownUserHash;

    public UserService(UserRepository repository, PasswordEncoder encoder,
                       FindByIndexNameSessionRepository<?> sessions, LoginAttempts attempts) {
        this.repository = repository;
        this.encoder = encoder;
        this.sessions = sessions;
        this.attempts = attempts;
        this.unknownUserHash = encoder.encode("unknown user");
    }

    /** Not transactional: checking a password is slow on purpose and shouldn't hold a database connection. */
    public User login(String email, String password) {
        String normalized = normalize(email);
        if (!attempts.tryAcquire(normalized)) {
            throw new TooManyAttemptsException(text("Too many attempts. Try again in 15 minutes.",
                    "Previše pokušaja. Pokušajte ponovo za 15 minuta."));
        }
        User user = repository.findByEmail(normalized).orElse(null);
        boolean canLogIn = user != null && user.isActive() && user.getPasswordHash() != null;
        // Always checks some password, so the response time doesn't reveal which emails exist.
        boolean matches = encoder.matches(password, canLogIn ? user.getPasswordHash() : unknownUserHash);
        if (!canLogIn || !matches) throw new BadCredentialsException("Wrong email or password");
        attempts.reset(normalized);
        return user;
    }

    @Transactional(readOnly = true)
    public List<User> list() {
        return repository.findAllByOrderByName();
    }

    @Transactional(readOnly = true)
    public User get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(
                        text("User " + id + " not found", "Korisnik " + id + " nije pronađen")));
    }

    @Transactional
    public UserLink create(UserRequest req) {
        User u = new User();
        apply(u, req);
        String token = newLink(u);
        return new UserLink(repository.save(u), token);
    }

    @Transactional
    public User update(Long id, UserRequest req, Long currentUserId) {
        User u = get(id);
        UserRole oldRole = u.getRole();
        boolean active = req.active() == null ? u.isActive() : req.active();
        // Nobody can do this to themselves, so there is always an administrator left.
        if (id.equals(currentUserId) && (req.role() != oldRole || !active)) {
            throw new ConflictException(text("You can't change your own role or deactivate yourself",
                    "Ne možete promeniti svoju ulogu niti deaktivirati svoj nalog"));
        }
        apply(u, req);
        u.setActive(active);
        if (!active) u.clearLink();
        if (!active || u.getRole() != oldRole) endSessions(u);
        return u;
    }

    @Transactional
    public void delete(Long id, Long currentUserId) {
        if (id.equals(currentUserId)) {
            throw new ConflictException(text("You can't delete yourself", "Ne možete obrisati svoj nalog"));
        }
        User u = get(id);
        repository.delete(u);
        endSessions(u);
    }

    /** A new link replaces the previous one. The current password works until the link is used. */
    @Transactional
    public UserLink createLink(Long id) {
        User u = get(id);
        if (!u.isActive()) {
            throw new ConflictException(text("Activate the user first", "Prvo aktivirajte korisnika"));
        }
        return new UserLink(u, newLink(u));
    }

    @Transactional
    public User linkOwner(String token) {
        return repository.findByLinkHash(sha256(token))
                .filter(u -> u.isActive() && u.getLinkExpiresAt().isAfter(OffsetDateTime.now()))
                .orElseThrow(() -> new NotFoundException(text(
                        "This link has expired or was already used. Ask an administrator for a new one.",
                        "Link je istekao ili je već iskorišćen. Zatražite novi od administratora.")));
    }

    @Transactional
    public void setPassword(String token, String password) {
        User u = linkOwner(token);
        requireStrong(password);
        u.setPasswordHash(encoder.encode(password));
        u.clearLink();
        endSessions(u);
        attempts.reset(u.getEmail());
    }

    /** Creates the first administrator. Does nothing while an active one exists. Returns whether it did. */
    @Transactional
    public boolean createFirstAdmin(String email, String password) {
        if (hasAdmin()) return false;
        requireStrong(password);
        User u = repository.findByEmail(normalize(email)).orElseGet(User::new);
        u.setEmail(normalize(email));
        if (u.getName() == null) u.setName("Administrator");
        u.setRole(UserRole.ADMIN);
        u.setActive(true);
        u.setPasswordHash(encoder.encode(password));
        u.clearLink();
        repository.save(u);
        return true;
    }

    @Transactional(readOnly = true)
    public boolean hasAdmin() {
        return repository.existsByRoleAndActiveTrueAndPasswordHashNotNull(UserRole.ADMIN);
    }

    private void apply(User u, UserRequest req) {
        String email = normalize(req.email());
        repository.findByEmail(email).filter(other -> !other.getId().equals(u.getId())).ifPresent(other -> {
            throw new ConflictException(text("There is already a user with the email ",
                    "Već postoji korisnik sa emailom ") + email);
        });
        u.setName(req.name().trim());
        u.setEmail(email);
        u.setRole(req.role());
    }

    private String newLink(User u) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        u.setLink(sha256(token), OffsetDateTime.now().plus(LINK_VALIDITY));
        return token;
    }

    /** Sessions are stored under the user's id, see AuthController. */
    private void endSessions(User u) {
        sessions.findByPrincipalName(u.getId().toString()).keySet().forEach(sessions::deleteById);
    }

    private static void requireStrong(String password) {
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(text(
                    "The password needs at least " + MIN_PASSWORD_LENGTH + " characters",
                    "Lozinka mora imati najmanje " + MIN_PASSWORD_LENGTH + " znakova"));
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new IllegalArgumentException(text("The password is too long", "Lozinka je predugačka"));
        }
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    static String sha256(String token) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
