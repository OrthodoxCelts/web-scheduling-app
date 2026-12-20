package com.scheduler.user;

import com.scheduler.trainingtype.TrainingTypeController;
import com.scheduler.trainingtype.TrainingTypeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Who can reach what. */
@WebMvcTest({AuthController.class, UserController.class, TrainingTypeController.class})
@Import(SecurityConfig.class)
class SecurityTest {

    private static final String LOGIN = "{\"email\": \"ana@example.com\", \"password\": \"secret\"}";

    @Autowired private MockMvc mvc;
    @MockitoBean private UserService users;
    @MockitoBean private TrainingTypeService trainingTypes;

    @Test
    void everythingNeedsALogin() throws Exception {
        for (String path : new String[] {"/api/training-types", "/api/users", "/api/auth/me", "/api/anything"}) {
            mvc.perform(get(path).header("Accept-Language", "sr"))
                    .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.detail").value("Prijavite se"));
        }
    }

    @Test
    void onlyAdministratorsManageUsers() throws Exception {
        mvc.perform(get("/api/training-types").with(user("7").roles("STAFF"))).andExpect(status().isOk());
        mvc.perform(get("/api/users").with(user("7").roles("STAFF"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/users/7/link").with(user("7").roles("STAFF")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(get("/api/users").with(user("1").roles("ADMIN"))).andExpect(status().isOk());
    }

    @Test
    void changesNeedACsrfToken() throws Exception {
        mvc.perform(delete("/api/training-types/1").with(user("7").roles("STAFF"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/training-types/1").with(user("7").roles("STAFF")).with(csrf())).andExpect(status().isNoContent());
    }

    @Test
    void loginStartsASessionAndLogoutEndsIt() throws Exception {
        User ana = new User();
        ReflectionTestUtils.setField(ana, "id", 7L);
        ana.setRole(UserRole.STAFF);
        when(users.login("ana@example.com", "secret")).thenReturn(ana);

        MockHttpSession session = new MockHttpSession();
        String plantedId = session.getId();
        mvc.perform(post("/api/auth/login").session(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(LOGIN)).andExpect(status().isOk());
        assertThat(session.getId()).isNotEqualTo(plantedId);
        mvc.perform(get("/api/training-types").session(session)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void wrongPasswordIsUnauthorized() throws Exception {
        when(users.login(any(), any())).thenThrow(new BadCredentialsException("x"));
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(LOGIN))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.detail").value("Wrong email or password"));
    }
}
