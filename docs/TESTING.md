# Testing and assessment evidence

Verification used isolated MongoDB databases and a disposable Compose project. The Windows runs used `npm.cmd` to avoid the PowerShell execution policy. The integration suite accepts either a local MongoDB executable or a test replica-set URI. Without either, Node reports the integration parent test as skipped.

## Automated results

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

For the automated browser replay, use a disposable Compose project and a fresh volume. Choose unique fixture passwords and a random JWT secret. The browser test uses its organiser password from the process environment and creates a new sample account and event. Keep it pointed at the isolated stack.

```powershell
npm.cmd install --prefix .submission-verification --no-save --no-package-lock playwright-core
$env:EVENTHUB_API_PORT = '15000'
$env:EVENTHUB_WEB_PORT = '18080'
# Set JWT_SECRET and DEMO_ORGANIZER_PASSWORD via the process environment or local configuration.
docker compose -p eventhub-assessment up --build -d --wait
docker compose -p eventhub-assessment ps
docker compose -p eventhub-assessment exec -T mongo mongosh --quiet --eval 'db.hello().isWritablePrimary'
curl.exe --fail http://localhost:15000/api/health
node scripts/browser-smoke.cjs
docker compose -p eventhub-assessment logs --tail 50 api frontend mongo-init
docker compose -p eventhub-assessment down
```

The script defaults to Windows Chrome and supports `CHROME_PATH`, `EVENTHUB_TEST_ORIGIN` and `EVENTHUB_TEST_API` overrides. Provide `DEMO_ORGANIZER_PASSWORD` to the browser script in the process environment even if Compose loads it from an ignored `.env` file.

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
