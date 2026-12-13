# EventHub API

HTTP routes are under `/api`. JSON errors return an `error` string. Use `Authorization: Bearer <token>` for private routes. The API assigns the customer role at signup, normalises email, hashes passwords with bcrypt and validates JWT signatures before looking up the current database role.

| Method and path | Access | Behaviour |
| --- | --- | --- |
| GET `/health` | Public | Returns 200 for a writable replica-set primary or a MongoDB router, otherwise 503 when the topology responds but is unavailable for writes. |
| POST `/contact` | Public | Validates and saves a message in MongoDB. Returns a reference after storage succeeds. |
| POST `/auth/register` | Public | Creates a customer with name, email and password. With `accountType: "organizer"`, it also requires `confirmPassword`, `organizationName`, `phone` and `city`. It persists a pending application on the user and returns 201 without a session. A duplicate email returns 409. |
| POST `/auth/login` | Public | Returns a session for valid credentials. With `accountType: "organizer"`, only organisers and administrators receive a session. Valid credentials for a pending, rejected or ordinary customer account return 403. |
| GET, PATCH `/me` | Signed in | Reads profile or updates name, phone and city. |
| GET `/events`, GET `/events/:id` | Public | Returns published events. List accepts `q`, `city`, `category`, `sort`, `minPrice` and `maxPrice`. |
| GET `/me/favorites`, POST `/me/favorites/:id` | Signed in | Lists favourites or toggles a published event. |
| POST `/bookings` | Signed in | Creates a simulated booking or replays an identical request with the same request ID. |
| GET `/me/bookings` | Signed in | Lists only the signed-in user’s records. |
| POST `/bookings/:id/cancel` | Booking owner | Cancels a confirmed booking and restores inventory atomically. |
| GET, POST `/organizer/events` | Staff | Organisers list/create their own events. Administrators can list the full inventory. |
| PUT, DELETE `/organizer/events/:id` | Owning organiser or admin | Edits or archives an event. Active reservations lock layout, prices, publication and archiving. |
| POST `/organizer/media` | Staff | Uploads one JPEG, PNG or WebP as raw image bytes and returns a relative media URL. |
| GET `/media/:file` | Public URL | Serves the optimised WebP for a known media URL. |
| DELETE `/organizer/media/:file` | Upload owner or admin | Archives unused media. References on events or ticket snapshots prevent archiving. |
| GET `/organizer/bookings`, `/organizer/stats` | Staff | Returns event-scoped booking history and summary or an admin overview. |
| POST `/organizer/checkin` | Owning organiser or admin | Checks in a confirmed booking using its QR reference. Reuse or cancellation returns 409. |
| GET `/admin/users` | Admin | Lists account summaries and organiser application details for review. |
| PATCH `/admin/users/:id/organizer-application` | Admin | Accepts `{"status":"approved"}` or `{"status":"rejected"}`. Records the reviewer and time and grants the organiser role only on approval. Returns 409 if there is no pending application. |
| POST `/admin/users/:id/activate-organizer` | Admin | Legacy alias for approving a pending application. |
| GET `/admin/contact`, PATCH `/admin/contact/:id` | Admin | Lists private messages in pages of 25 and updates status to received, reviewed or resolved. |
| POST `/admin/bookings/:id/cancel` | Admin | Cancels a confirmed reservation with the same transactional restore rules used for customer cancellation. |

### Requests and persistent fields

- **Organiser applications** are stored on the account in `users`. Approval and the role change use one atomic update. Rejection preserves the customer account and any customer bookings. Existing pending requests recorded with `organizerRequestedAt` remain reviewable. Applications are limited to ten attempts per client address per API process in a ten-minute window.
- **Contact writes** accept `name` (2–100 characters), `email` (valid address up to 160 characters), `subject` (3–120 characters) and `message` (10–2,000 characters). MongoDB stores the message in `contactmessages` with its `reference`, `status` and `createdAt`. The API returns `201` with the stored reference after a majority-acknowledged write. The application has no public read route or email integration. Each API process allows up to five valid attempts per client address in a ten-minute window and returns `429` with `Retry-After` when limited. Browser-demo mode previews validation only.

- **Event writes** accept title, description, category, city, venue, address, location URL, date, start/end times, image and gallery URLs, organiser display name, featured flag, publication status, seating mode, capacity and ticket tiers. Each tier has a stable ID, name, price, capacity and sales flag. Up to 240 numbered seats are allowed.
- **Booking writes** accept `eventId`, `tierId`, integer `quantity` from 1–10, and optional `attendee` and `requestId`. Connected reservations default to `paymentMethod: "Reservation"` and `paymentStatus: "unpaid"`. The earlier simulation method values remain accepted for compatible clients and are recorded as simulated. A numbered reservation requires exactly that number of distinct valid `seatIds` in the selected tier. Send a stable request ID for retries. A completed replay returns 200, a newly created booking returns 201, and changed input under an existing key returns 409. Ticket prices and the total are calculated from stored data.
- **Media writes** accept up to 5 MB and 20 megapixels per image. The server decodes the claimed format, rejects invalid or animated input and encodes WebP up to 1,600 pixels per edge. Bytes and upload ownership are stored in `eventmedia`. Events keep relative `/api/media/<id>.webp` references, and ticket snapshots preserve the cover reference. Viewing an optimised image requires its URL. The organiser may replace or unlink media in the wizard. Unlinked files remain in the database unless archived through the authorised endpoint, and archival preserves the underlying record.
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

Public listing views can subscribe with `{"type":"subscribe","catalog":true}` to receive `catalog-changed` for updates affecting published events. Draft changes stay in the staff workspace.

### Security and boundaries

API security relies on server-side role and owner checks, scoped queries, bounded JSON, validated IDs and inputs, bcrypt and signed JWTs. The educational deployment uses a single API instance and an internal MongoDB network. Use TLS and secrets management for any approved public full-stack deployment. Login throttling, password recovery, shared real-time fan-out and an independent penetration test remain outside the current implementation.
