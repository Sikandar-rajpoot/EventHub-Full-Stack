# EventHub – Event Management System

**Semester Project – Part 2**

| Submission detail | Value |
| --- | --- |
| Student name | Sikandar Javed |
| Student ID | **[Enter student ID]** |
| Module | LHPK6019 – Full-Stack Development |
| GitHub source | [Sikandar-rajpoot/EventHub-Full-Stack](https://github.com/Sikandar-rajpoot/EventHub-Full-Stack) · Confirm the assigned repository with the lecturer |
| Unlisted demonstration | **[Insert verified Unlisted YouTube URL]** |
| Live frontend | [Supplied Vercel URL](https://eventhub-semester-project.vercel.app) · HTTP 200 verified, deployed revision and connected features unverified |
| Submission date | 14 December 2026 |

---

## 1. Requirements Analysis

EventHub addresses the coordination problem that arises when an event listing, its stock and its attendance record are maintained separately. Customers need to discover an event, understand the ticket options and trust that an available seat can be reserved. Organisers need to turn an event proposal into a published listing, see the reservations for their own events and validate an attendee's ticket at the entrance. Administrators need oversight of accounts and event operations, including control of organiser activation.

The critical customer requirements were registration and sign-in, discovery, ticket selection, confirmation and cancellation. Discovery supports filters for categories, cities, dates and prices. Favourites and booking history help customers return to a listing after discovery. A numbered event exposes individual seats, while general admission uses a quantity. Both flows display a simulated order total and create a QR reference. Cancelling a confirmed order makes its inventory available again. Checked-in and cancelled tickets cannot be checked in again.

An organiser can enter through the public Add Event action, sign in, create a draft, preview an event and publish it. The wizard captures location, schedule, seating mode, media links and tier allocation. The dashboard lists events, available stock, bookings, simulated revenue and check-in results. Administrators can view accounts and grant organiser permissions. Connected signup creates customers by default, so organiser access depends on an administrative decision.

Persistence, confidentiality, transaction integrity and reproducibility were the primary non-functional requirements. Inventory must agree across connected clients after a successful transaction. Private booking and attendee details must be confined to authorised views. Input errors should explain the issue with the reservation instead of leaving a partial booking. Responsive layouts, keyboard-operable controls, familiar visual states and explicit checkout labels support usability. Readability and accurate stock take precedence over secondary presentation changes.

The release prioritised database-backed correct behaviour, followed by live propagation and reproducible test evidence. Payments, refunds and real venue admission are outside the educational scope. A browser-only demo provides a low-friction way to explore the interface, while the connected mode is the evidence for server-backed roles and cross-client stock updates.

## 2. Software Design

React and Vite provide the web interface. The root application uses hash routing, session state and page-level data loading. Event detail, the organiser editor, checkout, customer tickets and the dashboard have separate components. The API adapter selects connected HTTP operations or the local demo based on configuration. The connected client uses the native browser WebSocket API, and the Node server uses the `ws` library. Keeping state invalidations distinct from mutation endpoints makes each route responsible for authenticating and validating writes (websockets, n.d.).

**Figure 1. Connected deployment and data flow**

```text
React browser, served by Nginx
  ├── HTTP /api ──▶ Express controllers ──▶ Reservation service
  └── WS  /ws  ◀── Scoped notifications ◀── Committed writes
                                                    │
                                            Mongoose models
                                                    │
                                        MongoDB replica set
                                         Private data network
```

The backend uses an MVC-style separation. Express handlers coordinate HTTP work, Mongoose models persist domain objects, and React renders user views. Validation and price calculation are kept in a shared backend module and used by the reservation service. That separation reflects the single-responsibility principle where responsibilities actually differ. Reusing validation avoids duplicating price, quantity and identity checks in each handler. Local demo storage has an independent implementation because it cannot offer the same cross-client guarantees.

A user may organise many events and hold many bookings. An event embeds its tiers and claimed seat IDs. Each booking references its user and event, records the tier and seats, and retains a snapshot for later viewing. Credentials use bcrypt hashes and a signed JWT session. Roles and event ownership are checked at the point of access. Admin account responses exclude password hashes.

When a customer confirms, the server reads the tier and seat claims inside a MongoDB transaction. It calculates the price from stored values, modifies inventory and saves the booking before committing. Competing reservations update the same event document. A retried transaction observes the updated inventory and can reject the newly unavailable allocation. An optional request ID lets the same customer repeat an identical request without producing a second booking. Cancellation changes booking status and inventory together. Check-in has a conditional update restricted to confirmed bookings. MongoDB supports multi-document transactions on replica sets and compatible sharded deployments (MongoDB, n.d.-a).

After a commit, the API sends an event ID and action to matching sockets. Event visitors receive public availability notifications. Organisers and administrators receive their authorised notifications and refetch data through the same REST permissions. Reconnecting clients refetch after joining. The source repository includes component, entity relationship, domain, booking, WebSocket and CI sequence diagrams in the architecture document.

## 3. Testing

Testing used the Node test runner, a disposable MongoDB replica set, and headless Chrome against the Docker stack. The frontend unit suite passed **3 of 3** tests for legacy inventory, public availability data and seat identifiers. The backend runner reported **13 passed, 0 failed and 0 skipped**. Its validation tests covered decimal totals, password byte length, invalid dates and capacity, duplicate identifiers and changes in row numbering between tiers. The integration cases exercised signup, hashing, profile validation, authentication, owner-scoped event management, private drafts, favourites, booking, cancellation and check-in.

Concurrent requests were important because a single successful checkout provides little evidence about contention. When two requests targeted the same numbered seats, one was accepted and the other returned a conflict. Competing general-admission orders also produced one acceptance and one conflict. Simultaneous cancellations restored stock once. The same replay key gave one new booking and one successful replay of that record. Repeated check-in was rejected. WebSocket tests checked event and staff subscriptions, invalid access and isolation from an unrelated organiser.

The system test ran three independent Chrome contexts, including a mobile-sized customer viewport, against the healthy Compose stack. The organiser signed in, created and published a numbered event. The customer registered, selected a seat and saw its QR. The observer count dropped from three to two without a refresh. The organiser dashboard received the booking. The booked seat was disabled. Cancellation restored the count to three and the dashboard status changed. After an induced socket disconnect, the observer rejoined and received a new update. One-time check-in was exercised with the second booking.

The evidence records commands, named cases and limitations in the testing document. The browser run is technical system testing. Human usability sessions were not conducted, so there are no participant findings. A worksheet is provided for future sessions. Production load, separate physical hosts and hosted GitHub Actions still need verification.

## 4. DevOps and CI/CD

The repository has separate npm lockfiles for frontend and backend. The GitHub workflow triggers on pushes to `main` and on pull requests targeting `main`. It checks out with read-only contents permission and no persisted checkout credential, sets up Node 22 and caches downloads using both lockfiles. It performs reproducible installs, linting, frontend unit tests, the Vite build and backend syntax and seed checks. A disposable MongoDB replica set runs the API and WebSocket integration tests. The dependency audit runs after the functional tests. The YAML passed local actionlint validation, and the underlying checks ran locally. A hosted run requires an approved repository push or pull request (GitHub, n.d.).

Compose forms the local deployment environment. Nginx serves the production Vite bundle, a Node container runs the API, and a private network connects the API to MongoDB. A one-shot service initiates the single-member replica set, and health checks gate service startup. A persistent named volume holds MongoDB data. Host ports bind to loopback and can be changed in the environment. Docker documents health-based service ordering through Compose dependency conditions (Docker, n.d.).

Docker built both images and brought up the three long-running services on one host. The first attempt at port 5000 collided with a local listener. The stack subsequently ran on alternate ports, all three services were healthy, the database became primary and the API reported readiness. The browser scenario ran against those containers. Testing used temporary credentials and an isolated Compose project. The workflow has no deployment job. The supplied public frontend URL is recorded for submission verification.

## 5. Evaluation

EventHub demonstrates end-to-end booking integrity and live coordination across connected browser sessions. The server settles competing claims, calculates totals and restores inventory after cancellation. The connected organiser dashboard reflects state changes without forcing a refresh. The demo mode remained available for browser-local exploration. The main trade-off is that transactional connected mode needs a replica set, which raises the setup cost compared with a standalone database but enables consistent changes to booking and event documents.

The old backend audit reproduced two critical package entries along the Mongoose 8.24.13 and MongoDB 6.20.0 dependency path. The revised lock uses Mongoose 9.13.4 and driver 7.9.1. The migration and driver guidance were reviewed and the upgraded dependencies were tested (Mongoose, n.d.; MongoDB, n.d.-b). Current client and server npm audits reported zero vulnerabilities. This measures known dependency findings at the time of testing. It provides no coverage of application penetration, production configuration or subsequent advisories.

A production service would require login throttling, stronger session lifecycle controls, backups and operational monitoring. One API process currently holds the WebSocket subscriptions. Horizontal scale would need a shared notification transport and operational testing, while database transactions would still govern inventory. Independent usability testing and a separate-host deployment would strengthen the evidence.

**Conclusion.** The semester project provides a verified local full-stack demonstration with a documented route from event publication to reservation, cancellation and QR check-in. The hosted workflow and final submission links require confirmation.

## References

- Docker (n.d.) [Control startup and shutdown order in Compose](https://docs.docker.com/compose/how-tos/startup-order/). Accessed 13 December 2026.
- GitHub (n.d.) [Workflow syntax for GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax). Accessed 13 December 2026.
- MongoDB (n.d.-a) [Transactions in the MongoDB manual](https://www.mongodb.com/docs/manual/core/transactions/). Accessed 13 December 2026.
- MongoDB (n.d.-b) [MongoDB Node.js driver release notes](https://www.mongodb.com/docs/drivers/node/current/reference/release-notes/). Accessed 13 December 2026.
- Mongoose (n.d.) [Migrating to Mongoose 9](https://mongoosejs.com/docs/migrating_to_9.html). Accessed 13 December 2026.
- websockets (n.d.) [ws documentation and examples](https://github.com/websockets/ws). Accessed 13 December 2026.
