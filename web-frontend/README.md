# TicketFlow Web Frontend (`web-frontend`)

Angular SPA for the TicketFlow microservices platform. Every API call routes exclusively through the Spring Cloud **API Gateway** (`:8080`).

## Features Covered
- **Public Events Catalog (`event-service`)**: Browse `PUBLISHED` events, filter by `?venue=` or search text, and inspect live remaining seat availability.
- **Event Details & Seat Reservation (`booking-service`)**: View event details and atomically book `1–10` seats (`POST /booking-service/api/bookings`), handling `409 Conflict` (sold out / not published / already started) and `503 Service Unavailable`.
- **Customer Authentication & Profile (`customer-service`)**: Register a new customer (`POST /customer-service/api/customers`), sign in with an existing customer profile, update profile details (`PUT`), or delete account (`DELETE`).
- **My Bookings (`booking-service`)**: View customer bookings (`?customerId=`), inspect booking by ID, and cancel reservations (`POST /booking-service/api/bookings/{id}/cancel`) to release held seats.
- **Organizer / Admin Console** (`ADMIN` role):
  - **Events Management**: Create `DRAFT` events, edit events (respecting `PUBLISHED` capacity-growth-only and `CLOSED` immutability rules), publish (`DRAFT -> PUBLISHED`), close (`PUBLISHED -> CLOSED`), and load draft/closed events by ID (`GET /event-service/api/events/{id}`).
  - **Customers Directory**: Full CRUD over `customer-service`.
  - **All Bookings**: Cross-customer booking list, filter, and cancellation.
  - **Gateway & Diagnostics**: Live health checks via gateway, gateway routes (`/actuator/gateway/routes`), `whoami` load-balancing probe, `config-demo`, and live `X-Correlation-Id` / `X-Served-By` HTTP trace log.

## Local Development

Start the backend microservices (`discovery-server`, `config-server`, `customer-service`, `event-service`, `booking-service`, `api-gateway`), then run:

```bash
cd web-frontend
npm install
npm start
```

Open `http://localhost:4200`. `proxy.conf.json` forwards `/customer-service`, `/event-service`, `/booking-service`, and `/actuator` directly to `http://localhost:8080`.
