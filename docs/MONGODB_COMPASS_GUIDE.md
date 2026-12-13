# View local EventHub records in MongoDB Compass

| Service | Default address |
| --- | --- |
| Connected website | `http://localhost:18080` |
| Express API | `http://localhost:15000` |
| Windows Compass | `mongodb://127.0.0.1:27018/eventhub?directConnection=true` |
| Express-to-MongoDB connection inside Docker | `mongodb://mongo:27017/eventhub?replicaSet=eventhub` |

## Open the database

1. In MongoDB Compass, choose **New Connection**, paste the Windows Compass URI and click **Connect**.
2. Open **eventhub**, then **users**, **events**, or **bookings**. Use the database or collection refresh action after registering, publishing, or booking.
3. A registered account appears in **users**. A published event appears in **events**, searchable by its exact `title`. A confirmed order appears in **bookings**, searchable by the `code` displayed beneath the QR. The booking's `user` and `event` are references to their respective documents. An empty collection is expected before its first operation.

Port 27018 is the Docker publication bound to Windows loopback. Port 27017 can belong to a separate Windows MongoDB instance. `directConnection=true` keeps Compass on the published endpoint because the replica set advertises its Docker DNS name, `mongo:27017`. MongoDB server authentication and TLS are disabled for this loopback development configuration. Local software that can reach the port can read or write the database, so keep the binding on `127.0.0.1`. The website still uses its own account authentication. [MongoDB connection options](https://www.mongodb.com/docs/manual/reference/connection-string-options/)

## Create your own records

1. Open the connected website and register. Standard signup creates a customer. Once signed in, book a published event, if available, and refresh **bookings** in Compass.
2. To publish the first event, ask an existing local administrator to sign in and select **Dashboard → Users → Activate organiser** for your registered account. Sign out and back in, use **Add Event**, and publish it. Refresh **events** in Compass.
3. On a fresh local installation with no administrator, the machine owner can activate an existing account from Compass by finding the exact email in **eventhub → users**, confirming the account belongs to them, and editing its `role` from `customer` to `organizer`. This is a local database-owner operation. It only changes the selected account and creates no sample users. Use a separate customer account if you want to demonstrate both roles.

## Start, verify, and restart safely

```powershell
docker compose config -q
docker compose up --build -d --wait
docker compose ps -a
curl.exe --fail http://localhost:15000/api/health
mongosh 'mongodb://127.0.0.1:27018/eventhub?directConnection=true' --quiet --eval 'printjson(db.getCollectionNames())'
```

`mongo-init` is a one-time startup service and should exit with code 0. `docker compose restart` and `docker compose stop` retain data in the named volume. To resume stopped services, run `docker compose up -d --wait`. If a host port is occupied, choose a free port in the matching `EVENTHUB_API_PORT`, `EVENTHUB_WEB_PORT` or `EVENTHUB_MONGO_PORT` setting, then run `docker compose up --build -d --wait`. Use the new published port in your URL while leaving the internal Docker port and replica-set address intact.
