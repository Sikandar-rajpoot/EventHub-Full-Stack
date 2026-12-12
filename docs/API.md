# EventHub API

HTTP routes are under `/api`. JSON errors return an `error` string. Use `Authorization: Bearer <token>` for private routes. The API assigns the customer role at signup, normalises email, hashes passwords with bcrypt and validates JWT signatures before looking up the current database role.

| Method and path | Access | Behaviour |
| --- | --- | --- |
| GET `/health` | Public | Returns 200 for a writable replica-set primary or a MongoDB router, otherwise 503 when the topology responds but is unavailable for writes. |
| POST `/auth/register` | Public | Creates a customer using name, email and password. Returns a session. |
| POST `/auth/login` | Public | Returns a session for valid credentials. |
| GET, PATCH `/me` | Signed in | Reads profile or updates name, phone and city. |
| GET `/events`, GET `/events/:id` | Public | Returns published events. List accepts `q`, `city`, `category`, `sort`, `minPrice` and `maxPrice`. |
| GET `/me/favorites`, POST `/me/favorites/:id` | Signed in | Lists favourites or toggles a published event. |
| POST `/bookings` | Signed in | Creates a simulated booking or replays an identical request with the same request ID. |
| GET `/me/bookings` | Signed in | Lists only the signed-in user’s records. |
| POST `/bookings/:id/cancel` | Booking owner | Cancels a confirmed booking and restores inventory atomically. |
| GET, POST `/organizer/events` | Staff | Organisers list/create their own events. Administrators can list the full inventory. |
| PUT, DELETE `/organizer/events/:id` | Owning organiser or admin | Edits or deletes an event. Active reservations lock layout, prices, publication and deletion. |
| GET `/organizer/bookings`, `/organizer/stats` | Staff | Returns event-scoped booking history and summary or an admin overview. |
| POST `/organizer/checkin` | Owning organiser or admin | Checks in a confirmed booking using its QR reference. Reuse or cancellation returns 409. |
| GET `/admin/users` | Admin | Lists account summaries. |
| POST `/admin/users/:id/activate-organizer` | Admin | Promotes an existing customer to organiser. |

### Requests and persistent fields

- **Event writes** accept title, description, category, city, venue, address, location URL, date, start/end times, image and gallery URLs, organiser display name, featured flag, publication status, seating mode, capacity and ticket tiers. Each tier has a stable ID, name, price, capacity and sales flag. Up to 240 numbered seats are allowed.
- **Booking writes** accept `eventId`, `tierId`, integer `quantity` from 1–10, one of the listed simulated `paymentMethod` values, and optional `attendee` and `requestId`. A numbered reservation requires exactly that number of distinct valid `seatIds` in the selected tier. Send a stable request ID for retries. A completed replay returns 200, a newly created booking returns 201, and changed input under an existing key returns 409. Ticket prices and the total are calculated from stored data.
- **Persistence** uses Mongoose models `User`, `Event` and `Booking`. Events own tier stock and occupied seat IDs. Bookings retain customer and event references, event snapshot, quantity, seats, attendee details, authoritative price and status. Legacy inventory is migrated by adding active bookings to the existing remaining quantity. Existing reservations are retained.

### Live protocol

Open `/ws` on the configured API origin using WebSocket. The browser origin must match `CLIENT_ORIGIN`. Send one subscription message per connection.

```json
{"type":"subscribe","eventId":"<published MongoDB event ID>"}
```

```json
{"type":"subscribe","staff":true,"token":"<JWT>"}
```

A successful join receives `{"type":"subscribed"}`. After the database write commits, the server sends `event-changed` or `staff-changed` with an event ID and action. Browsers refetch REST data. Staff invalidations go to the owner and administrators. Guests can subscribe to published event changes. Invalid subscriptions close with code 1008. The socket accepts subscription messages only. Booking, cancellation and check-in use the authenticated HTTP routes.

### Security and boundaries

API security relies on server-side role and owner checks, scoped queries, bounded JSON, validated IDs and inputs, bcrypt and signed JWTs. The educational deployment uses a single API instance and an internal MongoDB network. Use TLS and secrets management for any approved public full-stack deployment. Login throttling, password recovery, shared real-time fan-out and an independent penetration test remain outside the current implementation.
