# EventHub – Event Management System

EventHub is an LHPK6019 Full-Stack Development semester project for discovering events, managing event listings and reserving tickets. It retains its dark navy, coral and turquoise interface and supports responsive discovery, favourites, account profiles, an organiser event wizard, ticket inventory, numbered seating, simulated checkout and QR check-in.

| Mode | Persistence and access |
| --- | --- |
| Connected | Express and MongoDB hold accounts, event records and bookings. Customers register, admins can activate organiser access, and organisers manage their own events. Event and staff views receive scoped WebSocket notifications. |
| Browser demo | An empty `VITE_API_URL` enables browser-local sample accounts and data. Demo accounts use publicly displayed sample credentials. Bookings persist in that browser and are independent of other browsers. |

All payments and admission tickets are for academic demonstration.

## Run the connected application

Install Docker Desktop with Compose, copy the environment template and fill in the JWT secret and the organiser/admin fixture passwords locally. Generate unique values with the command below and put them in the ignored `.env` file. Restart with `--build` after changing the frontend API URL.

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
docker compose up --build -d --wait
docker compose ps
curl.exe --fail http://localhost:5000/api/health
```

Open <http://localhost:8080>. A port already in use can be changed with `EVENTHUB_API_PORT` or `EVENTHUB_WEB_PORT` in `.env`. Use the same hostname in the browser as in the allowed origin. See [Deployment](docs/DEPLOYMENT.md) for native MongoDB replica-set setup, environment settings, verification and safe shutdown.

## Run the browser demo

```powershell
npm.cmd --prefix client ci
npm.cmd --prefix client run dev
```

Keep `VITE_API_URL` empty for this session and open <http://localhost:5173>. The account screen lists the browser demo accounts. There is also a separate local organiser sign-up form.

## Test

```powershell
npm.cmd run install:all
npm.cmd --prefix client run lint
npm.cmd --prefix client test
npm.cmd --prefix client run build
npm.cmd --prefix server run check
$env:MONGO_TEST_BINARY = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
npm.cmd --prefix server test
```

Alternatively set `MONGODB_TEST_URI` to a disposable replica set. Integration tests create a randomly named database. See the [testing evidence](docs/TESTING.md) for test outcomes and the browser replay commands.

## Technical and submission material

- [Architecture and diagrams](docs/ARCHITECTURE.md)
- [API reference and security](docs/API.md)
- [Deployment and CI](docs/DEPLOYMENT.md)
- [Assessment report](docs/REPORT.md)
- [Four-minute demo script](docs/VIDEO_SCRIPT.md)
- [Final submission checklist](docs/FINAL_SUBMISSION_CHECKLIST.md)

The GitHub workflow checks push and pull requests to `main`. Production publication remains a separate action. The supplied personal [GitHub repository](https://github.com/Sikandar-rajpoot/EventHub-Full-Stack) and [Vercel URL](https://eventhub-semester-project.vercel.app) are the current references. See the checklist for verification and Classroom requirements.
