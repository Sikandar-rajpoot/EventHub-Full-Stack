# Testing and assessment evidence

Verification used isolated MongoDB databases and a disposable Compose project. The Windows runs used `npm.cmd` to avoid the PowerShell execution policy. The integration suite accepts either a local MongoDB executable or a test replica-set URI. Without either, Node reports the integration parent test as skipped.

## Mobile performance and Atlas recovery — 14 December 2026

The original local Express container returned HTTP 500 from both `/api/health` and `/api/events`; the Render endpoints returned 200 and the hosted catalogue reported one published event. The local API logs reported MongoDB server-selection errors. A private comparison showed that the running container used a different Atlas URI from the root `.env`. Both Windows and Docker initially received an Atlas TLS alert before password authentication. The saved URI later authenticated from a read-only Docker probe, and recreating the API picked it up. The live catalogue matched the published record in Atlas. The cause of the temporary TLS rejection and the original container password's validity were not independently established. No database records were edited during recovery.

The warm baseline used Lighthouse 13.8.0, headless Chrome, the default mobile profile, and the old Docker production frontend after the API recovered. Three home runs scored **10, 51 and 48**. Median metrics were LCP **5.19 s**, FCP **3.18 s**, Speed Index **6.94 s**, TBT **27 ms**, and CLS **0.888**. The large TBT outlier was **7.70 s**. The CSS hero background was the recorded LCP element in two runs. The waterfall showed about **377 kB** of startup JavaScript, up to three catalogue GETs, render-blocking requests, and an HTTP 404 console error. Lighthouse estimated about **215 kB** unused JavaScript and **39 kB** unused CSS for the first view. These are audit estimates, not bundle removal targets.

The optimized build renders the page shell independently of MongoDB responses, uses a high-priority responsive local WebP hero, and lazy-loads responsive city and event images. Login, checkout, event details, organiser tools, company pages and QR tickets load in route chunks. The two existing font families use local variable WOFF2 files. Nginx compresses text assets and caches fingerprinted files. Public catalogue GETs avoid CORS preflights, connected mode reports database outages explicitly, and the WebSocket reconnect path still refreshes data.

The Lahore, Karachi and Islamabad city illustrations replace remote image URLs that returned HTTP 404. Photos are available under the Unsplash license. [Lahore](https://unsplash.com/photos/a-grand-mosque-illuminated-at-night-with-glowing-domes-urfPZaP-kuI) · [Karachi](https://unsplash.com/photos/beige-dome-building-1977Z0bAeu0) · [Islamabad](https://unsplash.com/photos/a-building-with-a-tower-OgP5pfVRdhk)

| Warm mobile measure | Before | Final |
| --- | ---: | ---: |
| Home performance scores, three runs | 10, 51, 48 | 70, 98, 99 |
| Home median performance | 48 | 98 |
| Home median LCP | 5.19 s | 2.21 s |
| Home median FCP | 3.18 s | 0.91 s |
| Home median Speed Index | 6.94 s | 0.91 s |
| Home median TBT | 27 ms | 87 ms |
| Home median CLS | 0.888 | 0 |
| Explore performance, one run | 68 | 100 |

All three final home runs scored 100 for Accessibility, Best Practices and SEO. The mobile WebP was the final LCP element. The final waterfall recorded about 111 kB of script transfer, one catalogue GET, one render-blocking resource and no console findings on the three home runs. Lighthouse estimated about 52 kB of unused JavaScript and 12 kB of unused CSS. The lowest final home score coincided with 1.83 s of total blocking time, so the remaining performance variability is visible in the full reports. The intermediate audit's robots.txt problem and catalogue layout shift were corrected before the final audit.

Commands included `npm.cmd --prefix client run lint`, `npm.cmd --prefix client test`, `npm.cmd --prefix client run build`, and `npm.cmd --prefix server test` with an isolated `MONGO_TEST_BINARY`. Lint and builds passed, along with 3 frontend tests and 23 backend tests, with zero failures or skips. Chromium run `dd359e29` verified authentication, organiser approval, publishing, media, seat booking, QR tickets, check-in and WebSocket updates in an isolated database. A separate read-only check loaded the existing Atlas event without console errors or extra catalogue requests. Lighthouse HTML and JSON evidence is saved locally under `.submission-verification/mobile-before-warm/` and `.submission-verification/mobile-final-warm/`.

## Organiser signup and approval verification

The latest Windows run used `npm.cmd --prefix client run lint`, `npm.cmd --prefix client test`, `npm.cmd --prefix client run build`, and `npm.cmd --prefix server run check`. Lint, the production build and syntax checks passed. The frontend unit suite passed 3 tests. With `MONGO_TEST_BINARY` set to the local `mongod.exe`, `npm.cmd --prefix server test` passed 23 tests with zero failures and skips. This includes server validation, duplicate email handling, admin-only review, concurrent decisions, and compatibility with existing pending requests.

The running Docker frontend and API were tested against Atlas `eventhub` using separate Chromium sessions. At 375 px, the signup page fit without horizontal overflow. The browser showed the pending confirmation after the API stored the application, and the account remained a customer in MongoDB. Pending organiser sign-in, anonymous review, and customer review were denied. An administrator approved one application and rejected another from **Users**. The approved applicant opened the organiser dashboard, uploaded an image, and used the authenticated API to save a private draft, publish it, and change ticket sales availability. The rejected applicant was blocked at organiser sign-in. Direct Atlas queries verified stored application details and review metadata. The isolated test accounts, event and image were removed and their absence was confirmed. The test did not modify existing records.

## Earlier automated results

| Test or command | Expected result | Observed result |
| --- | --- | --- |
| `npm.cmd --prefix client run lint` | Active application and test files have no denied lint findings | Passed |
| `npm.cmd --prefix client test` | Legacy inventory derives capacity, remaining-only API data is handled, and seats preserve IDs and states | 3 passed, 0 failed, 0 skipped |
| `npm.cmd --prefix client run build` | Vite produces a production bundle | Passed |
| `npm.cmd --prefix server run check` | Backend modules parse | Passed |
| `npm.cmd --prefix server test` with `MONGO_TEST_BINARY` | All validation, reserve, auth and database tests run on a replica set | 13 passed, 0 failed, 0 skipped. Includes a parent system test and seven integration subtests. |
| `actionlint .github/workflows/ci.yml` | GitHub Actions syntax and static rules pass | Passed locally, hosted execution unverified |
| `docker compose config -q` | Service configuration validates | Passed |
| `docker compose up --build -d --wait` in a disposable project | Containers become healthy and serve the connected app | Passed on local host ports 15000 and 18080. The initial default-port attempt failed because port 5000 was occupied. |
| `node scripts/browser-smoke.cjs` | Chromium renders the workflow and three independent contexts share connected updates | Passed, 3 scenario groups. Confirmed the mobile customer viewport, QR display, seat restoration, reconnect and replayed check-in rejection. |
| Mobile browser-only smoke check against the Vite production build | Demo sign-in, general-admission booking, QR and cancellation work with isolated browser storage | Passed, 1 scenario group |
| `npm.cmd --prefix client audit --audit-level=high` | Advisory registry returns no unresolved findings | Passed, 0 vulnerabilities reported |
| `npm.cmd --prefix server audit --audit-level=high` | Prior critical Mongoose and MongoDB findings disappear | Passed, 0 vulnerabilities reported |

### Named backend tests

| Test | Expected and observed result |
| --- | --- |
| Calculates exact minor-unit ticket totals | Decimal prices multiply to the exact expectation |
| Validates bcrypt byte boundary | 72 bytes accepted, 74 rejected |
| Rejects malformed date, capacity and duplicate ticket tiers | Invalid input rejected and valid draft capacity derived |
| Rejects duplicate seats and out-of-range quantities | Repeated seat and quantity 11 rejected |
| Maps stable consecutive seats across ticket categories | Tier boundary produces A8 and B1 |
| Signup, hashing, login, profile validation and authorization | Public signup stays customer, password stored as a hash, unauthenticated/unauthorised requests denied |
| Admin-only activation, organiser ownership, draft/create/edit/delete and favourites | Private draft, publishing, owner checks and toggled favourites verified |
| Real WebSocket subscriptions enforce staff and event permissions | Valid sockets join, unauthorised staff and missing event subscriptions close 1008 |
| Concurrent reservation permits one duplicate-seat request and broadcasts only committed changes | One 201 and one 409. Only one booking persists. Two public clients and the owner receive the committed event. An unrelated organiser does not receive it. |
| Concurrent cancellation releases seats once and broadcasts restored inventory | One 200 and one 409. Seats and exact capacity restored once. |
| Competing general-admission orders never exceed capacity | One 201 and one 409 against a four-seat allocation. One seat remains. |
| Idempotent booking, invalid QR, atomic check-in and customer-to-organiser activation | Replay resolves to the same record, concurrent check-in gives one success, reuse fails and only an administrator activates staff access |

## Reproduce on Windows

```powershell
npm.cmd run install:all
npm.cmd --prefix client run lint
npm.cmd --prefix client test
npm.cmd --prefix client run build
npm.cmd --prefix server run check
$env:MONGO_TEST_BINARY = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
npm.cmd --prefix server test
npm.cmd --prefix client audit --audit-level=high
npm.cmd --prefix server audit --audit-level=high
```

For the automated browser replay, use a separate Compose project and a fresh volume. Choose unique fixture passwords and a random JWT secret. The current browser script uses the local admin credentials from the process environment and creates clearly labelled users and records through the actual forms. Keep it pointed at the isolated stack.

```powershell
npm.cmd install --prefix .submission-verification --no-save --no-package-lock playwright-core
$env:EVENTHUB_API_PORT = '15010'
$env:EVENTHUB_WEB_PORT = '18081'
$env:EVENTHUB_MONGO_PORT = '27019'
$env:EVENTHUB_TEST_API = 'http://localhost:15010'
$env:EVENTHUB_TEST_ORIGIN = 'http://localhost:18081'
$env:EVENTHUB_TEST_MONGO = 'mongodb://127.0.0.1:27019/eventhub?directConnection=true'
$env:SEED_DEMO_DATA = 'true'
# Create .submission-verification/isolated.env with only JWT_SECRET, DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD.
docker compose --env-file .submission-verification/isolated.env -p eventhub-assessment up --build -d --wait
docker compose --env-file .submission-verification/isolated.env -p eventhub-assessment ps
docker compose --env-file .submission-verification/isolated.env -p eventhub-assessment exec -T mongo mongosh --quiet --eval 'db.hello().isWritablePrimary'
curl.exe --fail http://localhost:15010/api/health
node --env-file=.submission-verification/isolated.env scripts/browser-smoke.cjs
docker compose --env-file .submission-verification/isolated.env -p eventhub-assessment logs --tail 50 api frontend mongo-init
docker compose --env-file .submission-verification/isolated.env -p eventhub-assessment stop
```

The script defaults to Windows Chrome and supports `CHROME_PATH`, `EVENTHUB_TEST_ORIGIN`, `EVENTHUB_TEST_API` and `EVENTHUB_TEST_MONGO` overrides. Provide `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` to the browser script in the process environment. If the Compose environment file contains organiser or customer seed credentials, use a separate ignored environment file with those fixture settings absent.

## Connected reservations and media verification

Run `00f3e188` used actual Chrome sessions, Express routes and an isolated native MongoDB replica set. The customer and organiser registered through the website. An administrator approved the organiser, who uploaded a PNG in the wizard and published a three-seat event. The image loaded on the mobile discovery card. The API re-encoded it as WebP. An API restart returned the same image bytes, published event and last seat counts.

The customer reserved A1 and reopened the QR ticket after reload. The organiser and guest saw availability drop from three to two. A1 was blocked in the seat picker. Cancellation released A1 and restored the count to three. A second booking for A2 passed check-in, and a repeated check-in failed as expected. The Contact Us form returned a stored receipt and the admin inbox updated its status to reviewed.

| Record | Observed ID |
| --- | --- |
| Customer | `6b1ea446e4183ca51078893f` |
| Approved organiser | `6b1ea445e4183ca51078893e` |
| Published event | `6b1ea448e4183ca510788941` |
| Uploaded media | `6b1ea448e4183ca510788940` |
| Cancelled booking | `6b1ea449e4183ca510788942` |
| Checked-in booking | `6b1ea44ae4183ca510788943` |
| Contact receipt | `6b1ea44ae4183ca510788944` |

Counts in the temporary test database were 3 users (including the isolated administrator), 1 event, 1 media item, 2 bookings and 1 contact message. The process owned the test directory and cleaned it up after verification. These IDs are test evidence. The existing Docker database `eventhub` was queried read-only and showed 2 users, 0 events, 0 bookings and 1 existing contact message. The existing Docker services were healthy; replacing their images required a declined approval. Local Docker Compose validation passed for the new configuration. The updated Docker image and hosted Vercel deployment remain unverified.

The final automated rerun passed 3 frontend tests and 18 backend tests, with zero failures or skips. Frontend lint, both production bundle configurations, backend syntax, the browser-demo smoke check and local actionlint validation passed. Both final npm dependency audits reported zero vulnerabilities. The added tests verified catalogue publication without draft disclosure, oversized and invalid uploads, upload ownership, cover replacement, and admin-only contact updates and booking cancellation.

## Security checks

Auditing the preserved pre-upgrade lockfile reproduced two critical package entries on `eventhub-api → mongoose@8.24.13 → mongodb@6.20.0`. npm surfaced the direct driver's SRV validation, timeout isolation and OIDC host-boundary advisories. The Mongoose entry inherited the driver flag. The recommended fix was a Mongoose major upgrade. [SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [Timeout advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm) · [OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj)

This version uses Mongoose **9.13.4**, MongoDB driver **7.9.1**, and `ws` **8.23.2**. The Mongoose major upgrade was checked against the migration notes and driver documentation, then exercised through the full replica-set tests and Docker browser scenario. Both current lockfiles returned zero npm findings. Registry audits provide point-in-time dependency evidence. [Mongoose migration notes](https://mongoosejs.com/docs/migrating_to_9.html) · [MongoDB driver release notes](https://www.mongodb.com/docs/drivers/node/current/reference/release-notes/)

Tracked filenames and reachable Git history were checked for common private-key, token, credentialed connection-string and access-key patterns. The scan found none of those patterns. Only environment templates are tracked. The predecessor included publicly displayed browser demo credentials. Those accounts are isolated in local browser storage, and connected seed passwords come from ignored configuration. The scan is pattern-based.

## Usability worksheet

Human usability sessions were not conducted. To collect evidence, record participant consent and an anonymous participant code, device, date, and task. Ask the participant to find an event, select a seat, locate the booking reference, and cancel a reservation. Record completion, observed friction, time and feedback in their own words. Record the task outcome separately from an observer's interpretation.

| Participant code | Task | Completed | Time | Observed friction | Participant feedback |
| --- | --- | --- | --- | --- | --- |

## Unverified scope

The public Vercel URL returned HTTP 200. The revision deployed there and its connected features are unverified. Hosted GitHub Actions, separate physical-host deployment, production load and formal accessibility testing are also unverified. Browser system testing covered a local Docker host, three independent contexts and an induced socket disconnect with synthetic data.
