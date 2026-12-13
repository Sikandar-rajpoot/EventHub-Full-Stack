# Local connected deployment

## Docker Compose

Required software is Docker Desktop or Docker Engine with Compose, and a browser. Nginx serves the Vite bundle, the API runs as the `node` user, and `mongo-init` initialises the MongoDB 8.0 replica set. Health checks gate the API and frontend. MongoDB keeps data in the named `mongo-data` volume. The API connects to MongoDB through the private data network. The frontend, API, and Compass ports bind to the host loopback interface.

1. Create `.env` from `.env.example` if it is missing. Generate a random secret and set `JWT_SECRET` if one is not already configured. Leave `SEED_DEMO_DATA=false` for ordinary local use. Fixture seeding is an explicit choice for an isolated demonstration stack with its own volume and fixture credentials.
2. Start and verify the stack.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
docker compose config -q
docker compose up --build -d --wait
docker compose ps
docker compose exec -T mongo mongosh --quiet --eval 'db.hello().isWritablePrimary'
curl.exe --fail http://localhost:15000/api/health
docker compose logs --tail 50 api frontend mongo-init
```

Open <http://localhost:18080>. If a host port is occupied, adjust `EVENTHUB_API_PORT`, `EVENTHUB_WEB_PORT` or `EVENTHUB_MONGO_PORT` in `.env` and run `docker compose up --build -d --wait` again. The frontend API URL and allowed browser origin follow the API and web ports by default. `VITE_API_URL` overrides the browser's API base address, and `CLIENT_ORIGIN` overrides the comma-separated allowlist. For Compass and first-account setup, see [MongoDB Compass guide](MONGODB_COMPASS_GUIDE.md).

Image bytes are stored in MongoDB alongside event media ownership. Keep the `mongo-data` volume and include `eventmedia` when planning backups. An API or frontend rebuild with `docker compose up --no-deps --build -d --wait api frontend` keeps the MongoDB service running.

Stop with `docker compose stop` or remove the containers with `docker compose down`. Both preserve the database volume. For isolated testing use a distinct Compose project via `-p` and distinct host ports. Check [TESTING.md](TESTING.md) for the exact scenario.

## Native Windows option

Install Node.js 22 and MongoDB Community with `mongosh`. Start a fresh local replica set in a separate folder and port. Leave an existing installation and existing databases alone.

```powershell
New-Item -ItemType Directory .submission-verification/local-mongo -Force
& 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe' --dbpath .submission-verification/local-mongo --replSet eventhub --bind_ip 127.0.0.1 --port 27027
```

In a separate terminal initialise the set, then wait for `db.hello().isWritablePrimary` to return true.

```powershell
mongosh --port 27027 --eval 'rs.initiate({_id:"eventhub",members:[{_id:0,host:"localhost:27027"}]})'
mongosh --port 27027 --quiet --eval 'db.hello().isWritablePrimary'
npm.cmd run install:all
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Set `MONGODB_URI=mongodb://localhost:27027/eventhub?replicaSet=eventhub`, a new `JWT_SECRET`, `SEED_DEMO_DATA=true` and fixture passwords in `server/.env`. Set `VITE_API_URL=http://localhost:5000` in `client/.env`. Start these in separate terminals.

```powershell
npm.cmd --prefix server start
npm.cmd --prefix client run dev
```

Open <http://localhost:5173>. Stop the processes with Ctrl+C in their respective terminals. The connected backend uses multi-document transactions and requires a replica set or a compatible sharded deployment.

## Use MongoDB Atlas

1. In Atlas, open **Database & Network Access → Database Users** and create a dedicated password-authenticated database user with `readWrite` on `eventhub`. Restrict it to the intended cluster and add the workstation's current public IP to the project access list. Atlas does not display existing database-user passwords. If a dedicated EventHub user already exists and its password is lost, edit the user and set a new password. Create a separate user if another application relies on the existing credentials. [Atlas connection requirements](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) · [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
2. In **Cluster0 → Connect → Drivers**, copy the SRV connection string. Enter the completed URI under `MONGODB_ATLAS_URI` in the ignored root `.env`. URL-encode reserved characters in the credentials. Keep `EVENTHUB_DB_MODE=local` during the connectivity check, so the current application still uses Docker MongoDB. Use the exact cluster string from Atlas.
3. Run `node --env-file=.env scripts/check-atlas.cjs` from the repo root. This authenticates, reads `eventhub`, and inserts and reads a probe inside an aborted transaction. No probe record is retained.
4. To switch the local API, set `EVENTHUB_DB_MODE=atlas` and run `docker compose up --no-deps --build -d --wait api`. Express uses the `eventhub` database with verified TLS. Atlas seeding is disabled. This switch does not copy records from Docker. To return to the Docker database, set the mode to `local` and recreate the API.

`MONGODB_URI` is the local replica-set connection setting. Compose supplies the internal local URI automatically. `MONGODB_ATLAS_URI` is consumed by Express at runtime, alongside `JWT_SECRET`. Both belong in ignored local configuration. Use `docker compose config -q` for validation, since the full resolved configuration includes secret values. An API recreation after changing `JWT_SECRET` invalidates previously issued sessions and users sign in again.

## Deploy the Express API on Render

1. In Render, open **New → Web Service** and connect `Sikandar-rajpoot/EventHub-Full-Stack`. Choose branch `main`, runtime **Node**, and root directory `server`.
2. Set the build command to `npm ci --omit=dev`, the start command to `npm start`, and the health check path to `/api/health`. Set Auto-Deploy to **Off** if you want to publish future revisions manually. Express already binds to `0.0.0.0` on Render's `PORT`. [Render Express setup](https://render.com/docs/deploy-node-express-app) · [Health checks](https://render.com/docs/health-checks)
3. Set these environment variables in the Render dashboard.

   | Variable | Setting |
   | --- | --- |
   | `NODE_VERSION` | `22` to use the same major version as CI |
   | `NODE_ENV` | `production` |
   | `EVENTHUB_DB_MODE` | `atlas` |
   | `MONGODB_ATLAS_URI` | Private Atlas Drivers SRV URI for the database user with `readWrite` on `eventhub` |
   | `JWT_SECRET` | A new random secret with at least 32 characters, dedicated to the hosted API |
   | `CLIENT_ORIGIN` | The exact public HTTPS frontend origin, without a trailing slash. Use a comma-separated list for multiple approved origins. |

4. In Atlas, add the ranges listed under the Render service's **Connect → Outbound** to the project IP access list. If the first deploy starts before Atlas allows those ranges, run **Manual Deploy → Deploy latest commit** after adding them. Confirm `/api/health` reports `database: ready` at the Render HTTPS URL. [Render outbound IPs](https://render.com/docs/outbound-ip-addresses) · [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
5. To connect the public Vercel frontend, set `VITE_API_URL` to the Render HTTPS origin and rebuild the frontend. Event images are stored in Atlas, and `/ws` uses the same API origin. Local database credentials, demo account settings, and one-time admin bootstrap settings are unnecessary for this service.

### Provision the first administrator

The browser provides organiser signup and admin review. The first administrator on an empty database is created by a local database operator. In the ignored root `.env`, set `EVENTHUB_DB_MODE` to the database you intend to use and temporarily add `EVENTHUB_BOOTSTRAP_ADMIN_NAME`, `EVENTHUB_BOOTSTRAP_ADMIN_EMAIL` and `EVENTHUB_BOOTSTRAP_ADMIN_PASSWORD`. Use a dedicated email and a strong password of 16 or more characters, up to 72 UTF-8 bytes. Do this once, from one operator session.

Run `node --env-file=.env scripts/bootstrap-admin.cjs` from the repository root after installing server dependencies. It creates the first administrator only if the database has no administrator and the email is unused. Then remove the three bootstrap variables from `.env` and keep the password in your password manager. Sign in and open **Admin Dashboard → Users** to approve or reject pending organiser applications.

## Two-browser demonstration

1. Sign in as organiser in one profile, create a small reserved-seating event and publish it. Open organiser **Bookings**.
2. In a second profile register a customer, then open the published event. An optional guest window on the same event shows the public count.
3. Book one seat and open the QR ticket. The guest count drops and the organiser bookings refresh. Return to the seat map and confirm the booked seat is disabled.
4. Cancel from **My tickets**. The public count returns and the organiser row changes to cancelled. Reserve again and enter that QR reference in Check-in.

## CI and hosted deployment

The [workflow](../.github/workflows/ci.yml) checks pushes and pull requests to `main` with read-only contents permissions. It uses Node 22, installs both lockfiles, runs lint and unit tests, builds Vite, validates backend syntax, starts a disposable MongoDB replica set, runs integration and WebSocket tests, then audits dependencies. Failed checks surface in the workflow. The pipeline contains no production deployment step.

Local workflow validation, local Docker verification and a hosted workflow run are distinct evidence. This project currently uses one Docker host. A separate physical-host deployment is unverified. The supplied Vercel URL returned HTTP 200. Its deployed revision and connected features are unverified. Express and MongoDB require separately running services.

For an approved public full-stack deployment, set Vercel's `VITE_API_URL` at build time to the public HTTPS API origin. The API needs the exact HTTPS frontend origin in `CLIENT_ORIGIN`, a private authenticated MongoDB replica set and durable backups. The same HTTPS API origin provides uploaded images and a WSS upgrade path at `/ws`. The local loopback URLs are for workstation access. An unset frontend API URL explicitly selects browser-demo mode.
