package com.scheduler.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Only administrators can add users, so the first one comes from the configuration. */
@Component
public class FirstAdmin implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(FirstAdmin.class);

    private final UserService users;
    private final String email;
    private final String password;

    public FirstAdmin(UserService users, @Value("${app.admin.email}") String email,
                      @Value("${app.admin.password}") String password) {
        this.users = users;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (StringUtils.hasText(email) && StringUtils.hasText(password)) {
            if (users.createFirstAdmin(email, password)) log.info("Created the administrator from ADMIN_EMAIL");
        } else if (!users.hasAdmin()) {
            log.warn("Nobody can log in yet: set ADMIN_EMAIL and ADMIN_PASSWORD and restart to create an administrator");
        }
    }
}
