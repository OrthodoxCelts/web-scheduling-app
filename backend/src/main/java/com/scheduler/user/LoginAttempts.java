package com.scheduler.user;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Limits password guessing per email. Emails without an account are counted too, so that the limit doesn't
 * reveal which ones exist. Kept in memory: a restart clears it.
 */
@Component
public class LoginAttempts {

    static final int MAX_FAILURES = 10;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int MAX_EMAILS = 10_000;

    private record Attempts(int count, Instant since) {}

    private final Clock clock;
    private final Map<String, Attempts> byEmail = new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Attempts> eldest) {
            return size() > MAX_EMAILS;
        }
    };

    public LoginAttempts() {
        this(Clock.systemUTC());
    }

    LoginAttempts(Clock clock) {
        this.clock = clock;
    }

    /** Counts an attempt before its password is checked, so parallel requests can't exceed the limit. */
    public synchronized boolean tryAcquire(String email) {
        Instant now = clock.instant();
        Attempts a = byEmail.get(email);
        if (a == null || !now.isBefore(a.since().plus(WINDOW))) {
            byEmail.remove(email); // so that it becomes the newest entry
            a = new Attempts(0, now);
        }
        if (a.count() >= MAX_FAILURES) return false;
        byEmail.put(email, new Attempts(a.count() + 1, a.since()));
        return true;
    }

    public synchronized void reset(String email) {
        byEmail.remove(email);
    }
}
