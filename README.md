# DelhiPulse — Smart Delhi Bus Booking & Live Transit Network

A full-stack **DTC / DIMTS / DMRC Feeder** transit web application inspired by modern Indian transit apps (Ama Bus & One Delhi). It combines GTFS route graphs, ML-powered headway & demand estimation, real-time OpenStreetMap bus tracking, and an end-to-end ticket booking + payment gateway flow.

---

## Features

- **Real-Time Delhi Map (`Leaflet` + OpenStreetMap):** Displays Delhi bus corridors (`DTC 764 AC`, `DTC 828A EV`, `DIMTS 534A`, `DEVI F-405`, `DTC 971`), interactive stop markers, live moving buses with speed/occupancy telemetry, and customer journey highlighting (`BOARD` / `DROP` pins).
- **Journey Planner & Bus Availability:** Pick boarding & destination Delhi stops plus travel time (`Now` or custom time) to view available bus numbers, seats remaining, exact arrival time at your stop, journey duration, and DTC fare (`₹`).
- **Commuter Auth & Digital QR Tickets:** Register/sign in (`/api/auth/register`, `/api/auth/login`), pay via **UPI / GPay**, **Debit / Credit Card**, or **DMRC Smart Card**, and receive a `CONFIRMED` digital QR bus pass (`DLB-...`) stored in SQLite (`transit_app.db`).
- **Live Departures & Timetable:** Real-time next departures board and full-day `DTC 764 AC` dispatch schedule powered silently by GTFS + `RandomForestRegressor` (`bus (1).ipynb` logic).

---

## Project Structure

```
dmrc-smart-transit/
├── .github/workflows/ci-cd.yml   # GitHub Actions CI (Backend + Frontend) & Pages CD
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app: auth, availability, bookings, routing
│   │   ├── schemas.py            # Pydantic request/response models
│   │   ├── models/predictor.py   # Demand & headway engine (from bus (1).ipynb)
│   │   ├── routing/graph_router.py # NetworkX shortest-path GTFS router
│   │   └── data/                 # GTFS CSVs (routes.csv, stops.csv, trips.csv, stop_times.csv)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── lib/api.js
│   │   └── components/
│   │       ├── NavBar.jsx
│   │       ├── Hero.jsx
│   │       ├── DepartureBoard.jsx
│   │       ├── RouteFinder.jsx
│   │       ├── LineDiagram.jsx
│   │       ├── NetworkMap.jsx
│   │       ├── FleetSchedule.jsx
│   │       ├── AuthModal.jsx
│   │       ├── BookingPaymentModal.jsx
│   │       └── MyTicketsModal.jsx
│   └── package.json
├── bus (1).ipynb                 # Exploratory GTFS & ML notebook
├── render.yaml                   # Render deployment blueprint
└── README.md
```

---

## Local Setup

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite + Tailwind + Leaflet)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/`.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/stops` | List all Delhi bus stops with coordinates |
| `GET` | `/api/routes` | List all Delhi feeder routes |
| `GET` | `/api/network` | Ordered stops per route for live map rendering |
| `GET` | `/api/buses/availability` | Bus availability, Bus No., seats, ETA to stop & fare |
| `GET` | `/api/route` | Shortest stop-to-stop path (`?source=&destination=`) |
| `GET` | `/api/live-ticker` | Simulated live next-departures feed |
| `POST` | `/api/auth/register` | Register a commuter account |
| `POST` | `/api/auth/login` | Sign in and receive session token |
| `POST` | `/api/bookings` | Process payment & issue confirmed QR ticket |
| `GET` | `/api/bookings` | List booked tickets for a user (`?email=`) |

---

## CI/CD & Deployment

- **GitHub Actions (`.github/workflows/ci-cd.yml`):**
  - Runs backend API smoke tests (`TestClient`) and frontend production build (`vite build`) on every push/PR to `main`.
  - Deploys the built frontend to **GitHub Pages** on pushes to `main`.
- **Render (`render.yaml`):** Ready for one-click backend + frontend deployment on Render.
