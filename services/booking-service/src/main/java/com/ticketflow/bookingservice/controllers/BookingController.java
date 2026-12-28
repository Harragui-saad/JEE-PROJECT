package com.ticketflow.bookingservice.controllers;

import com.ticketflow.bookingservice.dto.BookingRequest;
import com.ticketflow.bookingservice.dto.BookingResponse;
import com.ticketflow.bookingservice.entities.Booking;
import com.ticketflow.bookingservice.service.BookingService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService service;

    public BookingController(BookingService service) {
        this.service = service;
    }

    /** The owner is the token's subject: the client cannot choose it. */
    @PostMapping
    ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request,
                                           @AuthenticationPrincipal Jwt jwt) {
        BookingResponse created = BookingResponse.from(
                service.book(request.eventId(), request.customerId(), jwt.getSubject(), request.quantity()));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    /** Only the bookings of the caller. */
    @GetMapping
    List<BookingResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.listOwnedBy(jwt.getSubject()).stream().map(BookingResponse::from).toList();
    }

    @GetMapping("/{id}")
    BookingResponse get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return BookingResponse.from(ownedBy(id, jwt));
    }

    @PostMapping("/{id}/cancel")
    BookingResponse cancel(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        ownedBy(id, jwt);
        return BookingResponse.from(service.cancel(id));
    }

    /** Returns the booking if the caller owns it, otherwise 403 (404 if it does not exist). */
    private Booking ownedBy(Long id, Jwt jwt) {
        Booking booking = service.get(id);
        if (!booking.getOwnerSub().equals(jwt.getSubject())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This booking belongs to another customer");
        }
        return booking;
    }
}