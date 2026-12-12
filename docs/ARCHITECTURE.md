# EventHub architecture

## 1. Full stack and service boundaries

```mermaid
flowchart LR
  People["Customer, organiser, admin"] --> UI["React 19 / Vite, served by Nginx in Compose"]
  UI -->|"JSON over HTTP, Bearer JWT for private routes"| API["Express API"]
  UI <-->|"Native WebSocket /ws"| WS["ws subscriptions"]
  API -->|"Publish on completed write"| WS
  API --> Service["Reservation service + validation"]
  Service --> Models["Mongoose models"]
  Models --> DB[("MongoDB replica set, private network")]
  UI -.->|"Browser demo mode"| LS[("Browser localStorage")]
  Init["One-shot mongo-init"] --> DB
```

## 2. React components

```mermaid
flowchart TB
  Main["main.jsx"] --> App["App — hash routing and session"]
  App --> Browse["Home / Discover / Profile"]
  App --> Auth["AccountAccess"]
  App --> Detail["EventDetail"]
  App --> Checkout["Checkout / seat picker"]
  App --> Tickets["MyTickets / TicketPage"]
  App --> Staff["OrganizerDashboard"]
  Staff --> Editor["EventEditor"]
  Staff --> Check["Check-in and admin activation"]
  App --> Api["api.js — REST or local demo"]
  App --> Live["realtime.js — subscriptions"]
  Checkout --> Inv["ticketing.js — inventory / seat map"]
  Detail --> Inv
  Staff --> Inv
```

## 3. MongoDB entity relationships

```mermaid
erDiagram
  USER ||--o{ EVENT : organises
  USER ||--o{ BOOKING : reserves
  EVENT ||--o{ BOOKING : has
  EVENT ||--|{ TIER : embeds
  USER }o--o{ EVENT : favourites
  USER {
    ObjectId _id PK
    string email UK
    string passwordHash
    string role
  }
  EVENT {
    ObjectId _id PK
    ObjectId organizer FK
    string status
    string seatingMode
    int capacity
    array bookedSeats
  }
  TIER {
    string id
    number price
    int quantityTotal
    int quantityAvailable
    boolean salesOpen
  }
  BOOKING {
    ObjectId _id PK
    ObjectId user FK
    ObjectId event FK
    string code UK
    string tierId
    string status
    array seatIds
    number total
  }
```

## 4. Backend responsibilities

```mermaid
classDiagram
  class ExpressHandlers {
    authenticate()
    resolveUser()
    eventCrud()
  }
  class Validation {
    parseEvent()
    parseBooking()
    seatsForTier()
    ticketTotal()
  }
  class Reservations {
    reserve()
    cancel()
    checkIn()
    migrateInventory()
  }
  class Models {
    User
    Event
    Booking
  }
  class Realtime {
    attachRealtime()
    publish()
  }
  ExpressHandlers --> Validation
  ExpressHandlers --> Reservations
  ExpressHandlers --> Realtime
  Reservations --> Validation
  Reservations --> Models
  Realtime --> Models
```

The backend is MVC-style. Express handlers serve as HTTP controllers, Mongoose models manage persistence, and React renders the views. Booking invariants belong to the reservation service. The same validation and total calculation run for every connected booking. The demo adapter has separate local rules because its storage and concurrency guarantees differ. Role checks are centralised in HTTP middleware and applied separately to private WebSocket subscriptions.

## 5. Booking and cancellation sequence

```mermaid
sequenceDiagram
  participant C as Customer browser
  participant A as Express
  participant R as Reservation service
  participant M as MongoDB
  participant W as WebSocket
  C->>A: POST bookings with JWT, seats and request ID
  A->>R: Validated request and user
  R->>M: Transaction reads event, capacity and seat claims
  alt Seats available
    R->>M: Save event inventory and booking in one transaction
    M-->>R: Majority commit
    A->>W: Notify matching event and staff subscribers
    A-->>C: Booking and QR reference
  else Conflict or invalid allocation
    R-->>A: Reject and preserve inventory
    A-->>C: 400 or 409
  end
  C->>A: POST cancellation
  A->>M: Transaction cancels owned booking and restores seats
  A->>W: Notify subscribers after commit
```

Two transactions competing for an event update the same document. A write conflict causes a retry against fresh stock, where the loser sees the occupied seats or insufficient quantity. The booking write and inventory mutation commit together. A partial unique index scopes the idempotency key to the customer. Check-in uses an atomic update restricted to the confirmed status.

## 6. CI flow

```mermaid
flowchart LR
  PR["Push to main / PR targeting main"] --> Install["Checkout, Node 22, cache and npm ci"]
  Install --> Front["Frontend lint, unit tests and Vite build"]
  Front --> Back["Backend source and seed validation"]
  Back --> DB["Disposable MongoDB replica set"]
  DB --> Test["Backend tests, including live WebSocket clients"]
  Test --> Audit["npm audits"]
  Audit --> Result["GitHub Actions status"]
```

## 7. WebSocket flow

```mermaid
sequenceDiagram
  participant B as Event browser
  participant S as Organiser dashboard
  participant W as WebSocket server
  participant A as Express API
  B->>W: Subscribe to published event
  S->>W: Subscribe with signed session
  W-->>B: Subscription accepted
  W-->>S: Subscription accepted
  A->>W: Committed inventory invalidation
  W-->>B: Event ID and action
  W-->>S: Staff-scoped event ID and action
  B->>A: Refetch event
  S->>A: Refetch authorised inventory and bookings
  Note over B,W: Bounded reconnection delay and refetch after rejoin
```

Clients can only subscribe on the WebSocket. The API remains the sole writer. Payloads exclude attendee data, and reconnecting browsers fetch authoritative state to cover missed messages. Scaling beyond one API process requires shared event delivery.
