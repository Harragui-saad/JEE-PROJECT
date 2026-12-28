package com.ticketflow.eventservice.service;

import com.ticketflow.eventservice.dto.EventRequest;
import com.ticketflow.eventservice.entities.Event;
import com.ticketflow.eventservice.entities.EventStatus;
import com.ticketflow.eventservice.exceptions.EventNotFoundException;
import com.ticketflow.eventservice.exceptions.NotEventOwnerException;
import com.ticketflow.eventservice.repos.EventRepo;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EventService {

    private final EventRepo repo;

    public EventService(EventRepo repo) {
        this.repo = repo;
    }

    /** The organizer is taken from the token, never from the request body. */
    public Event create(EventRequest request, String ownerSub, String organizerName) {
        return repo.save(new Event(request.title(), request.description(), request.venue(),
                request.startsAt(), request.price(), request.capacity(), ownerSub, organizerName));
    }

    @Transactional(readOnly = true)
    public Event get(Long id) {
        return repo.findById(id).orElseThrow(() -> new EventNotFoundException(id));
    }

    /** The public catalog: only PUBLISHED events, optionally filtered by venue. */
    @Transactional(readOnly = true)
    public List<Event> listPublished(String venue) {
        if (venue == null || venue.isBlank()) {
            return repo.findByStatusOrderByStartsAtAsc(EventStatus.PUBLISHED);
        }
        return repo.findByStatusAndVenueIgnoreCaseOrderByStartsAtAsc(EventStatus.PUBLISHED, venue.trim());
    }

    /** The events of one organizer, whatever their status. */
    @Transactional(readOnly = true)
    public List<Event> listMine(String ownerSub) {
        return repo.findByOwnerSubOrderByStartsAtAsc(ownerSub);
    }

    /** Every event, for administrators. */
    @Transactional(readOnly = true)
    public List<Event> listAll() {
        return repo.findAllByOrderByStartsAtAsc();
    }

    public Event update(Long id, EventRequest request, String sub, boolean admin) {
        Event event = get(id);
        ensureCanManage(event, sub, admin);
        event.update(request.title(), request.description(), request.venue(),
                request.startsAt(), request.price(), request.capacity());
        return event;
    }

    public Event publish(Long id, String sub, boolean admin) {
        Event event = get(id);
        ensureCanManage(event, sub, admin);
        event.publish();
        return event;
    }

    public Event close(Long id, String sub, boolean admin) {
        Event event = get(id);
        ensureCanManage(event, sub, admin);
        event.close();
        return event;
    }

    /** An organizer manages only their own events; an administrator manages all of them. */
    private static void ensureCanManage(Event event, String sub, boolean admin) {
        if (!admin && !Objects.equals(event.getOwnerSub(), sub)) {
            throw new NotEventOwnerException(event.getId());
        }
    }
}
