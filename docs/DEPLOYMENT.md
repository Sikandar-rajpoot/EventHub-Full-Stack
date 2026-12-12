# Local connected deployment

## Docker Compose

Required software is Docker Desktop or Docker Engine with Compose, and a browser. The frontend builds with Node 22 and serves the bundle from Nginx. The API runs as the `node` user. The MongoDB 8.0 container starts a single-member replica set and `mongo-init` initialises it. Health checks gate the API and frontend. MongoDB keeps data in the named `mongo-data` volume on an internal network. The frontend and API ports bind to the host loopback interface.

1. Copy `.env.example` to `.env`. Generate a random secret with the command below and set `JWT_SECRET`. Choose unique values for `DEMO_ORGANIZER_PASSWORD` and `DEMO_ADMIN_PASSWORD` or clear both the email and password for any demo role you want to omit.
2. Start and verify the stack.

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
docker compose config -q
docker compose up --build -d --wait
docker compose ps
docker compose exec -T mongo mongosh --quiet --eval 'db.hello().isWritablePrimary'
curl.exe --fail http://localhost:5000/api/health
docker compose logs --tail 50 api frontend mongo-init
```

Open <http://localhost:8080>. When a host port is occupied, set `EVENTHUB_API_PORT` and `EVENTHUB_WEB_PORT` in `.env` and build again. By default the frontend API URL and allowed browser origin follow those values. `VITE_API_URL` overrides the browser's API base address. `CLIENT_ORIGIN` overrides the comma-separated allowlist. Changing `VITE_API_URL` requires rebuilding the frontend. Keep local credentials private. For a deployed frontend, use HTTPS and a trusted matching origin for API and WebSocket access.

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

## Two-browser demonstration

1. Sign in as organiser in one profile, create a small reserved-seating event and publish it. Open organiser **Bookings**.
2. In a second profile register a customer, then open the published event. An optional guest window on the same event shows the public count.
3. Book one seat and open the QR ticket. The guest count drops and the organiser bookings refresh. Return to the seat map and confirm the booked seat is disabled.
4. Cancel from **My tickets**. The public count returns and the organiser row changes to cancelled. Reserve again and enter that QR reference in Check-in.

## CI and hosted deployment

The [workflow](../.github/workflows/ci.yml) checks pushes and pull requests to `main` with read-only contents permissions. It uses Node 22, installs both lockfiles, runs lint and unit tests, builds Vite, validates backend syntax, starts a disposable MongoDB replica set, runs integration and WebSocket tests, then audits dependencies. Failed checks surface in the workflow. The pipeline contains no production deployment step.

Local workflow validation, local Docker verification and a hosted workflow run are distinct evidence. This project currently uses one Docker host. A separate physical-host deployment is unverified. The supplied Vercel URL returned HTTP 200. Its deployed revision and connected features are unverified. Express and MongoDB require separately running services.
