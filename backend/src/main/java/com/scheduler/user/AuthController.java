package com.scheduler.user;

import com.scheduler.user.UserDtos.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

/** Logging out is handled by Spring Security, see SecurityConfig. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService service;
    private final SecurityContextRepository contexts;

    public AuthController(UserService service, SecurityContextRepository contexts) {
        this.service = service;
        this.contexts = contexts;
    }

    /** Gives the browser a CSRF cookie, which every response does when it's missing. */
    @GetMapping("/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void csrf() {}

    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest req,
                              HttpServletRequest request, HttpServletResponse response) {
        User user = service.login(req.email(), req.password());
        // A new id, so that a session id planted in the browser before the login is useless.
        if (request.getSession(false) != null) request.changeSessionId();
        // The user's id is the session's principal name. UserService uses it to end a user's sessions.
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user.getId().toString(), null,
                AuthorityUtils.createAuthorityList("ROLE_" + user.getRole())));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        return UserResponse.from(user);
    }

    @GetMapping("/me")
    public UserResponse me(Authentication auth) {
        return UserResponse.from(service.get(Long.valueOf(auth.getName())));
    }

    /** Whose link it is. POST keeps the token out of URLs, which end up in logs. */
    @PostMapping("/link")
    public LinkOwnerResponse link(@Valid @RequestBody LinkRequest req) {
        User user = service.linkOwner(req.token());
        return new LinkOwnerResponse(user.getName(), user.getEmail());
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setPassword(@Valid @RequestBody SetPasswordRequest req) {
        service.setPassword(req.token(), req.password());
    }
}
