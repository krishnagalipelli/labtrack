# LabTrack

LabTrack is a simple web app for diagnostic labs. Staff can register patients, create test orders and track each order until the report is delivered.

Built with the MERN stack (MongoDB, Express, React, Node.js) as part of the Frigga Cloud Labs Software Developer Intern assessment.

![Dashboard](docs/screenshots/dashboard.png)

## Problem

In many small labs, samples are tracked on paper or over WhatsApp. It's hard to know which sample is collected, which report is ready and which one is already delivered.

LabTrack fixes this by giving every order a fixed set of stages:

```
Ordered → Sample Collected → Processing → Report Ready → Delivered
```

An order can only move to the next stage. The backend does not allow skipping a stage or going back.

## Features

- Register patients (name, age, gender, phone) with validation
- Search patients by name or phone number
- Create a test order for a patient and see the total price
- Move an order to the next stage with one click
- Filter orders by stage
- Dashboard showing how many orders are in each stage
- Order details page with the full history of status changes
- Clear error messages, for example when a phone number is already registered

## Tech Stack

- **Frontend:** React, React Router, Vite, CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Testing:** Node test runner, Supertest
- **Tools:** VS Code, Code0, Git

## Project Structure

```
labtrack/
├── server/
│   ├── server.js          # starts the server and connects to MongoDB
│   ├── app.js             # Express app setup
│   ├── config/            # database connection
│   ├── models/            # Patient and Order schemas
│   ├── routes/            # API routes
│   ├── controllers/       # logic for each route
│   ├── middleware/        # error handling
│   ├── seed.js            # adds demo data
│   └── tests/             # API tests
└── client/
    └── src/
        ├── api.js         # functions that call the backend
        ├── App.jsx        # routes and navbar
        ├── components/    # small reusable components
        └── pages/         # Dashboard, Patients, Orders, Order Details
```

A request goes: **React → Express route → controller → Mongoose model → MongoDB**. If something goes wrong, the error handler sends back a JSON error message.

## API Endpoints

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/patients` | Add a patient |
| GET | `/api/patients?search=` | Get or search patients |
| GET | `/api/patients/:id` | Get one patient |
| GET | `/api/orders/catalog` | Get the list of tests and prices |
| GET | `/api/orders/stats` | Count of orders in each stage |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders?status=` | Get orders (optional stage filter) |
| GET | `/api/orders/:id` | Get one order |
| PATCH | `/api/orders/:id/status` | Move an order to the next stage |

## Setup

You need **Node.js** and **MongoDB** installed (or MongoDB running in Docker).

```bash
# start MongoDB with Docker (skip if you have MongoDB installed)
docker run -d --name labtrack-mongo -p 27017:27017 mongo:7

# clone the repo
git clone <repo-url>
cd labtrack

# install backend
cd server
npm install
cp .env.example .env

# install frontend
cd ../client
npm install
```

## How to Run

Open two terminals.

**Terminal 1 (backend):**
```bash
cd server
npm run seed   # optional, adds some demo patients and orders
npm run dev
```

**Terminal 2 (frontend):**
```bash
cd client
npm run dev
```

Then open **http://localhost:5173** in your browser. The backend runs on port 4000.

## Testing

```bash
cd server
npm test
```

There are 15 API tests. They check patient validation, duplicate phone numbers, search, order creation, the stage rules (including that a stage can't be skipped), filters and error responses. The tests use a separate test database.

I also tested the main flows by hand in the browser.

## Screenshots

**Orders**
![Orders](docs/screenshots/orders.png)

**Order details**
![Order details](docs/screenshots/order-detail.png)

**Patients**
![Patients](docs/screenshots/patients.png)

## How I Used Code0

I used the Code0 VS Code extension while working on this project. Code0 asks before changing any file, so I read every change before allowing it and then tested it myself.

**1. Fixing a filter bug**
On the Orders page, if the filter was set to "Ordered" and I moved an order to "Sample Collected", the order still stayed in the "Ordered" list. I asked Code0 to find the problem. It found that the `advance()` function in `Orders.jsx` updated the order but never checked it against the selected filter, and it added a check to remove the order when it no longer matches. Code0 mentioned it had not run the app, so I tested it in the browser with the filter on and off. It worked.

**2. Writing tests for patient search**
I asked Code0 to add tests for searching by part of a phone number and for searching with special characters like `(`. It added two tests and all tests passed. Code0 said it had not checked whether the second test could actually fail, so I removed the input escaping in `controllers/patients.js` for a moment and ran the tests again. The test failed with a 500 error ("Regular expression is invalid"). I put the code back and all 15 tests passed again. Now I know the test really protects that code.

**3. Understanding the status update flow**
I asked Code0 to explain what happens when the frontend calls `PATCH /api/orders/:id/status` and why a stage can't be skipped. It walked through the route, the controller, the model and the error handler, which matched my understanding. It also pointed out something I had missed: if someone double-clicks the button, two requests can both pass the check, and the same stage can be saved twice in the history. It can't skip a stage, but it is still a bug. I added it to the known issues below.

## Known Issues / Future Improvements

- No login. Anyone who can open the app can use it.
- A double-click on the status button can add the same stage twice to the history. This can be fixed by using `findOneAndUpdate` with the current status in the filter.
- The list of tests and prices is fixed in the code. It should be stored in the database.
- No pagination for long lists.
- No option to upload the actual report file.
