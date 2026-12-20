# LabTrack

LabTrack is a web app for tracking lab test orders. I built it for the Frigga Cloud Labs developer intern assignment.

![LabTrack dashboard](docs/screenshots/dashboard.png)

[Patients](docs/screenshots/patients.png) · [Orders](docs/screenshots/orders.png) · [Order details](docs/screenshots/order-detail.png)

## Features

- Register patients and search by name or phone number.
- Select tests for a patient and see the total price before placing an order.
- Click a stage on the dashboard to see the orders at that stage.
- Update an order and see when each status changed.

Orders move one step at a time.

Ordered → Sample Collected → Processing → Report Ready → Delivered

## Tech Stack

- Frontend — React, React Router, Vite and CSS
- Backend — Node.js and Express
- Database — MongoDB with Mongoose
- API tests — Node.js test runner and Supertest

## Architecture

```text
client/src/
  pages/        Dashboard, patients, orders and order details
  components/   Status badges and error messages
  api.js        Calls to the backend

server/
  routes/       API endpoints
  controllers/  Patient and order handling
  models/       Patient and order schemas
  middleware/   Error handling
  tests/        API tests
```

React → route → controller → model → MongoDB

For example, when you update an order, React sends a request to `PATCH /api/orders/:id/status`. The route calls `updateStatus`, which checks that the order is moving to the next stage. The order model saves the new status and history in MongoDB.

## Run locally

Use Node.js 22.12 or newer and start MongoDB on port 27017. If you have Docker, you can use the command below to start MongoDB.

```bash
docker run -d --name labtrack-mongo -p 127.0.0.1:27017:27017 mongo:7
```

Open two terminals in the `labtrack` folder. Start the backend in the first one.

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

Start the frontend in the second one.

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API runs on port 4000.

For demo data, run `npm run seed` from `server`. **This deletes all existing patients and orders in the configured database** before adding 6 patients and 7 orders.

## Tests

Keep MongoDB running and use `npm test` in the `server` folder. The 15 API tests cover patient registration, search, order totals, status changes and error handling. They use a separate database called `labtrack_test` by default.

## How I used Code0

- **Order filter.** When I changed an order to Sample Collected, it still showed up under Ordered. Code0 fixed the filter in `Orders.jsx`. I tried it with the filter on and off. The order left the filtered list and stayed in the full list.
- **Patient search.** Code0 added two search tests. One uses a few digits of a phone number and the other uses `(`. I removed the code that escapes special characters and the second test failed. I put it back and all 15 tests passed.
- **Status updates.** Code0 explained how the server checks the next status. I checked `updateStatus` in `server/controllers/orders.js`. It rejects any status other than the next one in the list. Code0 also pointed out that two updates at the same time can add the same status to the history twice.

## Limitations

There's no login or report upload yet. Test names and prices are fixed in `server/models/Order.js`. The patient and order lists show all results on one page.
