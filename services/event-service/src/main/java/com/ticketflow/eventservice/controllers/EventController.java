package com.ticketflow.eventservice.controllers;

import com.ticketflow.eventservice.dto.EventRequest;
import com.ticketflow.eventservice.dto.EventResponse;
import com.ticketflow.eventservice.entities.Event;
import com.ticketflow.eventservice.service.EventService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private static final SimpleGrantedAuthority ADMIN = new SimpleGrantedAuthority("ROLE_ADMIN");

    private final EventService service;

    public EventController(EventService service) {
        this.service = service;
    }

    /** Public catalog: PUBLISHED events only. */
    @GetMapping
    List<EventResponse> list(@RequestParam(required = false) String venue) {
        return service.listPublished(venue).stream().map(EventResponse::from).toList();
    }

    /** The events of the connected organizer, whatever their status. */
    @GetMapping("/mine")
    List<EventResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return service.listMine(jwt.getSubject()).stream().map(EventResponse::from).toList();
    }

    /** Every event, for administrators only (enforced in SecurityConfig). */
    @GetMapping("/all")
    List<EventResponse> all() {
        return service.listAll().stream().map(EventResponse::from).toList();
    }

    @GetMapping("/{id}")
    EventResponse get(@PathVariable Long id) {
        return EventResponse.from(service.get(id));
    }

    @PostMapping
    ResponseEntity<EventResponse> create(@AuthenticationPrincipal Jwt jwt,
                                         @Valid @RequestBody EventRequest request) {
        Event created = service.create(request, jwt.getSubject(), jwt.getClaimAsString("preferred_username"));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(EventResponse.from(created));
    }

    @PutMapping("/{id}")
    EventResponse update(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                         Authentication authentication, @Valid @RequestBody EventRequest request) {
        return EventResponse.from(service.update(id, request, jwt.getSubject(), isAdmin(authentication)));
    }

    @PostMapping("/{id}/publish")
    EventResponse publish(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                          Authentication authentication) {
        return EventResponse.from(service.publish(id, jwt.getSubject(), isAdmin(authentication)));
    }

    @PostMapping("/{id}/close")
    EventResponse close(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                        Authentication authentication) {
        return EventResponse.from(service.close(id, jwt.getSubject(), isAdmin(authentication)));
    }

    private static boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().contains(ADMIN);
    }
}
