package com.ticketflow.bookingservice.service;

import com.ticketflow.bookingservice.clients.EventClient;
import com.ticketflow.bookingservice.clients.EventView;
import com.ticketflow.bookingservice.entities.Booking;
import com.ticketflow.bookingservice.exceptions.BookingRuleException;
import com.ticketflow.bookingservice.exceptions.ResourceNotFoundException;
import com.ticketflow.bookingservice.exceptions.UpstreamUnavailableException;
import com.ticketflow.bookingservice.repos.BookingRepo;
import com.ticketflow.bookingservice.repos.SeatInventoryRepo;
import feign.FeignException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The remote call (event-service) happens BEFORE the database transaction: a slow service must not
 * keep a database connection busy. The transaction only does the local work.
 */
@Service
public class BookingService {

    private final EventClient events;
    private final BookingRepo bookings;
    private final SeatInventoryRepo inventory;
    private final SeatInventoryInitializer initializer;
    private final TransactionTemplate tx;
    private final Clock clock;

    public BookingService(EventClient events, BookingRepo bookings, SeatInventoryRepo inventory,
                          SeatInventoryInitializer initializer, TransactionTemplate tx, Clock clock) {
        this.events = events;
        this.bookings = bookings;
        this.inventory = inventory;
        this.initializer = initializer;
        this.tx = tx;
        this.clock = clock;
    }

    /** Books {@code quantity} seats of an event. The owner is the token's subject, given by the controller. */
    public Booking book(Long eventId, Long customerId, String ownerSub, int quantity) {
        EventView event = fetchEvent(eventId);
        if (!"PUBLISHED".equals(event.status())) {
            throw new BookingRuleException("The event is not open for booking");
        }
        if (!event.startsAt().isAfter(Instant.now(clock))) {
            throw new BookingRuleException("The event has already started");
        }

        try {
            initializer.ensureExists(eventId, event.capacity());
        } catch (DataAccessException concurrentCreation) {
            // another request created the counter first: that is fine, it exists now
        }
        return tx.execute(status -> {
            if (inventory.reserve(eventId, quantity, event.capacity()) == 0) {
                throw new BookingRuleException("Not enough seats left for this event");
            }
            return bookings.save(new Booking(eventId, event.title(), customerId, ownerSub,
                    quantity, event.price(), Instant.now(clock)));
        });
    }

    /** Cancels a booking and gives its seats back. */
    public Booking cancel(Long id) {
        return tx.execute(status -> {
            Booking booking = get(id);
            booking.cancel();
            inventory.release(booking.getEventId(), booking.getQuantity());
            return bookings.save(booking);
        });
    }

    public Booking get(Long id) {
        return bookings.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking " + id + " not found"));
    }

    /** The bookings owned by this subject, newest first. */
    public List<Booking> listOwnedBy(String ownerSub) {
        return bookings.findByOwnerSubOrderByCreatedAtDescIdDesc(ownerSub);
    }

    private EventView fetchEvent(Long eventId) {
        try {
            return events.get(eventId);
        } catch (RuntimeException e) {
            // The circuit breaker can wrap the Feign error (NoFallbackAvailableException):
            // look for the FeignException in the causes to keep the 404 / 503 mapping.
            FeignException feign = feignCause(e);
            if (feign != null && feign.status() == 404) {
                throw new ResourceNotFoundException("Event " + eventId + " not found");
            }
            throw new UpstreamUnavailableException("event service", e);
        }
    }

    private static FeignException feignCause(Throwable t) {
        for (Throwable cur = t; cur != null; cur = cur.getCause()) {
            if (cur instanceof FeignException feign) {
                return feign;
            }
        }
        return null;
    }
}
