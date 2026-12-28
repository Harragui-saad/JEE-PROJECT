package com.ticketflow.eventservice.controllers;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@SpringBootTest(properties = "eureka.client.enabled=false")
@AutoConfigureMockMvc
class EventControllerTest {

    /** An organizer ('karim') and their token; the roles become ROLE_ authorities as in production. */
    private static RequestPostProcessor as(String username, String... roles) {
        List<GrantedAuthority> authorities = Arrays.stream(roles)
                .<GrantedAuthority>map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList();
        return jwt().jwt(j -> j.subject(username).claim("preferred_username", username))
                .authorities(authorities);
    }

    private static final RequestPostProcessor ORGANIZER = as("karim", "ORGANIZER");
    private static final RequestPostProcessor OTHER_ORGANIZER = as("youssef", "ORGANIZER");
    private static final RequestPostProcessor CUSTOMER = as("salma", "CUSTOMER");
    private static final RequestPostProcessor ADMIN = as("amina", "ADMIN");

    @Autowired
    MockMvc mockMvc;

    private static String body(String title, Instant startsAt, int capacity) {
        return """
                {"title":"%s","description":"Live","venue":"Casablanca","startsAt":"%s","price":150.00,"capacity":%d}
                """.formatted(title, startsAt, capacity);
    }

    private static String body(String title, int capacity) {
        return body(title, Instant.now().plus(30, ChronoUnit.DAYS), capacity);
    }

    private static String uniqueTitle(String prefix) {
        return prefix + "-" + UUID.randomUUID();
    }

    /** Creates a DRAFT event owned by 'karim' and returns its id, read from the Location header. */
    private String createEvent(String title, int capacity) throws Exception {
        String location = mockMvc.perform(post("/api/events").with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(title, capacity)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getHeader("Location");
        return location.substring(location.lastIndexOf('/') + 1);
    }

    @Test
    void createReturns201WithLocationAndADraft() throws Exception {
        mockMvc.perform(post("/api/events").with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(uniqueTitle("concert"), 100)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.organizerName").value("karim"))
                .andExpect(jsonPath("$.capacity").value(100));
    }

    @Test
    void anonymousUsersCannotCreate() throws Exception {
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(uniqueTitle("anon"), 100)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customersCannotCreate() throws Exception {
        mockMvc.perform(post("/api/events").with(CUSTOMER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(uniqueTitle("customer"), 100)))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejectsABlankTitleAndAZeroCapacity() throws Exception {
        mockMvc.perform(post("/api/events").with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("", 0)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsAStartDateInThePast() throws Exception {
        mockMvc.perform(post("/api/events").with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(uniqueTitle("old"), Instant.now().minus(1, ChronoUnit.DAYS), 100)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void theCatalogListsOnlyPublishedEvents() throws Exception {
        String draftTitle = uniqueTitle("draft");
        String publishedTitle = uniqueTitle("published");
        createEvent(draftTitle, 100);
        String publishedId = createEvent(publishedTitle, 100);
        mockMvc.perform(post("/api/events/{id}/publish", publishedId).with(ORGANIZER)).andExpect(status().isOk());

        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title=='" + publishedTitle + "')]").isNotEmpty())
                .andExpect(jsonPath("$[?(@.title=='" + draftTitle + "')]").isEmpty());
    }

    @Test
    void mineListsOnlyTheOrganizersOwnEvents() throws Exception {
        String mineTitle = uniqueTitle("mine");
        createEvent(mineTitle, 100);

        mockMvc.perform(get("/api/events/mine").with(ORGANIZER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title=='" + mineTitle + "')]").isNotEmpty());

        mockMvc.perform(get("/api/events/mine").with(OTHER_ORGANIZER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title=='" + mineTitle + "')]").isEmpty());
    }

    @Test
    void allIsReservedToAdministrators() throws Exception {
        mockMvc.perform(get("/api/events/all").with(ORGANIZER)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/events/all").with(ADMIN)).andExpect(status().isOk());
    }

    @Test
    void publishThenClose() throws Exception {
        String id = createEvent(uniqueTitle("flow"), 100);

        mockMvc.perform(post("/api/events/{id}/publish", id).with(ORGANIZER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mockMvc.perform(post("/api/events/{id}/close", id).with(ORGANIZER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }

    @Test
    void anotherOrganizerCannotPublishTheEvent() throws Exception {
        String id = createEvent(uniqueTitle("owned"), 100);

        mockMvc.perform(post("/api/events/{id}/publish", id).with(OTHER_ORGANIZER))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidTransitionsReturn409() throws Exception {
        String id = createEvent(uniqueTitle("transition"), 100);

        // a DRAFT cannot be closed
        mockMvc.perform(post("/api/events/{id}/close", id).with(ORGANIZER)).andExpect(status().isConflict());

        mockMvc.perform(post("/api/events/{id}/publish", id).with(ORGANIZER)).andExpect(status().isOk());
        // already published
        mockMvc.perform(post("/api/events/{id}/publish", id).with(ORGANIZER)).andExpect(status().isConflict());
    }

    @Test
    void theCapacityOfAPublishedEventCanGrowButNotShrink() throws Exception {
        String title = uniqueTitle("capacity");
        String id = createEvent(title, 100);
        mockMvc.perform(post("/api/events/{id}/publish", id).with(ORGANIZER)).andExpect(status().isOk());

        mockMvc.perform(put("/api/events/{id}", id).with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(title, 50)))
                .andExpect(status().isConflict());

        mockMvc.perform(put("/api/events/{id}", id).with(ORGANIZER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(title, 150)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capacity").value(150));
    }

    @Test
    void unknownEventReturns404() throws Exception {
        mockMvc.perform(get("/api/events/{id}", 999999)).andExpect(status().isNotFound());
    }
}
