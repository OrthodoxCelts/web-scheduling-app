package com.scheduler.user;

import com.scheduler.user.UserDtos.UserLinkResponse;
import com.scheduler.user.UserDtos.UserRequest;
import com.scheduler.user.UserDtos.UserResponse;
import com.scheduler.user.UserService.UserLink;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Only for administrators, see SecurityConfig. */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserResponse> list() {
        return service.list().stream().map(UserResponse::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserLinkResponse create(@Valid @RequestBody UserRequest req) {
        return response(service.create(req));
    }

    @PutMapping("/{id}")
    public UserResponse update(@PathVariable Long id, @Valid @RequestBody UserRequest req, Authentication auth) {
        return UserResponse.from(service.update(id, req, currentUserId(auth)));
    }

    /** A new one-time link, for an invitation that expired or a forgotten password. */
    @PostMapping("/{id}/link")
    public UserLinkResponse createLink(@PathVariable Long id) {
        return response(service.createLink(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication auth) {
        service.delete(id, currentUserId(auth));
    }

    private static UserLinkResponse response(UserLink link) {
        return new UserLinkResponse(UserResponse.from(link.user()), link.token());
    }

    private static Long currentUserId(Authentication auth) {
        return Long.valueOf(auth.getName());
    }
}
