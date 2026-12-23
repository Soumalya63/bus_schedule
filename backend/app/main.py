import hashlib
import os
import random
import secrets
import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.models.predictor import get_model
from app.routing.graph_router import get_graph
from app.schemas import PredictRequest

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "transit_app.db")


def _get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _init_db():
    with _get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                token TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                booking_id TEXT PRIMARY KEY,
                user_email TEXT NOT NULL,
                passenger_name TEXT NOT NULL,
                bus_number TEXT NOT NULL,
                route_id TEXT NOT NULL,
                route_name TEXT NOT NULL,
                source_stop TEXT NOT NULL,
                destination_stop TEXT NOT NULL,
                departure_time TEXT NOT NULL,
                eta_to_stop_minutes INTEGER NOT NULL,
                journey_minutes INTEGER NOT NULL,
                seats INTEGER NOT NULL,
                fare_total INTEGER NOT NULL,
                payment_method TEXT NOT NULL,
                payment_ref TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


_init_db()


def _hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(8)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def _verify_password(password: str, stored: str) -> bool:
    try:
        salt, _ = stored.split("$", 1)
        return secrets.compare_digest(_hash_password(password, salt), stored)
    except Exception:
        return False


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=4)
    phone: str = Field(..., min_length=8)
    password: str = Field(..., min_length=4)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=4)
    password: str = Field(..., min_length=4)


class BookingRequest(BaseModel):
    user_email: str
    passenger_name: str
    bus_number: str
    route_id: str
    route_name: str
    source_stop: str
    destination_stop: str
    departure_time: str
    eta_to_stop_minutes: int
    journey_minutes: int
    seats: int = Field(1, ge=1, le=6)
    fare_per_seat: int = Field(..., ge=5)
    payment_method: str = Field(..., pattern="^(upi|card|dmrc_card)$")
    payment_detail: str = ""

app = FastAPI(
    title="DMRC Smart Feeder API",
    description="Predictive scheduling & routing engine for Delhi Metro last-mile bus feeders.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "dmrc-smart-feeder"}


@app.get("/api/stops")
def stops():
    return get_graph().list_stops()


@app.get("/api/routes")
def routes():
    return get_graph().list_routes()


@app.get("/api/network")
def network():
    """Ordered per-route stop lines (with coordinates) used to draw and
    animate the live network map on the frontend."""
    return get_graph().network_lines()


@app.get("/api/analytics")
def analytics():
    """GTFS ridership-frequency analytics & RandomForest model metrics."""
    data = get_graph().gtfs_analytics()
    data["model_metrics"] = get_model().get_metrics()
    return data



@app.post("/api/predict")
def predict(payload: PredictRequest):
    schedule = get_model().predict_schedule(
        route_id=payload.route_id,
        day_of_week=payload.day_of_week,
        weather=payload.weather,
    )
    total_passengers = round(sum(r["passengers"] for r in schedule), 1)
    peak_hour = max(schedule, key=lambda r: r["passengers"])["hour"]
    return {
        "route_id": payload.route_id,
        "day_of_week": payload.day_of_week,
        "weather": payload.weather,
        "schedule": schedule,
        "summary": {
            "total_daily_passengers": total_passengers,
            "peak_hour": peak_hour,
            "avg_buses_required": round(sum(r["buses_required"] for r in schedule) / 24, 1),
        },
    }


@app.get("/api/route")
def find_route(source: str = Query(...), destination: str = Query(...)):
    try:
        return get_graph().shortest_route(source, destination)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=422, detail=str(e))


@app.get("/api/live-ticker")
def live_ticker():
    """Simulated 'next departures' board — for demo purposes this is
    generated live rather than requiring a real-time GPS feed."""
    graph = get_graph()
    routes_list = graph.list_routes()
    now = datetime.now()
    board = []
    for r in routes_list:
        for _ in range(2):
            mins = random.randint(1, 18)
            eta = (now + timedelta(minutes=mins)).strftime("%H:%M")
            board.append({
                "route_id": r["route_id"],
                "route_name": r["route_long_name"],
                "color": r["route_color"],
                "eta_minutes": mins,
                "eta_clock": eta,
                "occupancy_pct": random.randint(20, 98),
            })
    board.sort(key=lambda x: x["eta_minutes"])
    return board


# =========================
# AUTH ENDPOINTS
# =========================
@app.post("/api/auth/register")
def register(payload: RegisterRequest):
    email = payload.email.strip().lower()
    token = secrets.token_hex(24)
    pw_hash = _hash_password(payload.password)
    now = datetime.now().isoformat()

    with _get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="Email is already registered. Please sign in.")
        cur = conn.execute(
            "INSERT INTO users (name, email, phone, password_hash, token, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (payload.name.strip(), email, payload.phone.strip(), pw_hash, token, now),
        )
        user_id = cur.lastrowid

    return {
        "token": token,
        "user": {"id": user_id, "name": payload.name.strip(), "email": email, "phone": payload.phone.strip()},
    }


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    with _get_db() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not row or not _verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        token = secrets.token_hex(24)
        conn.execute("UPDATE users SET token = ? WHERE id = ?", (token, row["id"]))

    return {
        "token": token,
        "user": {"id": row["id"], "name": row["name"], "email": row["email"], "phone": row["phone"]},
    }


# =========================
# BUS AVAILABILITY & BOOKING
# =========================
_BUS_FLEET = {
    "R1": [("DL-1PD-4101", "AC Electric"), ("DL-1PD-4102", "AC Low-Floor")],
    "R2": [("DL-51GD-8201", "EV Feeder"), ("DL-51GD-8202", "EV Feeder")],
    "R3": [("DL-1PC-5341", "DIMTS Cluster"), ("DL-1PC-5342", "DIMTS AC")],
    "R4": [("DL-1PD-4051", "DEVI Mini EV"), ("DL-1PD-4052", "DEVI Mini EV")],
    "R5": [("DL-1PC-9711", "DTC Express"), ("DL-1PC-9712", "DTC AC")],
}


@app.get("/api/buses/availability")
def bus_availability(
    source: str = Query(...),
    destination: str = Query(...),
    travel_time: Optional[str] = Query(None, description="HH:MM 24h format"),
):
    graph = get_graph()
    try:
        route_info = graph.shortest_route(source, destination)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=422, detail=str(e))

    now = datetime.now()
    if travel_time and ":" in travel_time:
        try:
            hh, mm = [int(x) for x in travel_time.split(":")[:2]]
            selected_dt = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
        except Exception:
            selected_dt = now
    else:
        selected_dt = now

    hour = selected_dt.hour
    dow = selected_dt.weekday()

    # Determine matching feeder corridor(s)
    path_ids = {s["stop_id"] for s in route_info["path"]}
    lines = graph.network_lines()
    matched_lines = [
        line for line in lines
        if path_ids.intersection({s["stop_id"] for s in line["stops"]})
    ]
    if not matched_lines:
        matched_lines = lines[:1]

    # Night depot window (00:00 - 05:00)
    is_night_closed = 0 <= hour < 5
    fare_per_seat = min(25, max(10, route_info["stop_count"] * 5))
    model = get_model()

    buses = []
    for line in matched_lines[:2]:
        rid = line["route_id"]
        route_num = int(rid.replace("R", "")) if rid.startswith("R") and rid[1:].isdigit() else 1
        est_demand = model.predict_hour(hour, dow, route_num, 0)
        fleet = _BUS_FLEET.get(rid, [("DL-1PD-1001", "AC Feeder"), ("DL-1PD-1002", "AC Feeder")])

        for idx, (bus_no, bus_type) in enumerate(fleet):
            eta_to_stop = 3 + idx * 7 + (route_num % 3) * 2
            seats_left = 0 if is_night_closed else max(3, min(28, 30 - int(est_demand * 0.55) + idx * 4))
            dep_dt = selected_dt + timedelta(minutes=eta_to_stop)
            arr_dt = dep_dt + timedelta(minutes=route_info["estimated_minutes"])

            buses.append({
                "bus_number": bus_no,
                "bus_type": bus_type,
                "route_id": rid,
                "route_name": line["route_long_name"],
                "route_color": line["route_color"],
                "available": (not is_night_closed) and seats_left > 0,
                "seats_available": seats_left,
                "total_seats": 30,
                "eta_to_stop_minutes": eta_to_stop,
                "boarding_clock": dep_dt.strftime("%H:%M"),
                "arrival_clock": arr_dt.strftime("%H:%M"),
                "journey_minutes": route_info["estimated_minutes"],
                "fare_inr": fare_per_seat,
                "status_note": "Depot hours (Next bus 05:30)" if is_night_closed else "On Time · Live GPS",
            })

    buses.sort(key=lambda b: b["eta_to_stop_minutes"])
    return {
        "route": route_info,
        "selected_time": selected_dt.strftime("%H:%M"),
        "service_active": not is_night_closed,
        "buses": buses,
    }


@app.post("/api/bookings")
def create_booking(payload: BookingRequest):
    booking_id = f"DLB-{secrets.token_hex(3).upper()}"
    payment_ref = f"PAY-{secrets.token_hex(4).upper()}"
    fare_total = payload.seats * payload.fare_per_seat
    now = datetime.now().isoformat()

    with _get_db() as conn:
        conn.execute(
            """
            INSERT INTO bookings (
                booking_id, user_email, passenger_name, bus_number, route_id, route_name,
                source_stop, destination_stop, departure_time, eta_to_stop_minutes,
                journey_minutes, seats, fare_total, payment_method, payment_ref, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                booking_id, payload.user_email.strip().lower(), payload.passenger_name.strip(),
                payload.bus_number, payload.route_id, payload.route_name,
                payload.source_stop, payload.destination_stop, payload.departure_time,
                payload.eta_to_stop_minutes, payload.journey_minutes, payload.seats,
                fare_total, payload.payment_method, payment_ref, "CONFIRMED", now,
            ),
        )

    return {
        "booking_id": booking_id,
        "payment_ref": payment_ref,
        "status": "CONFIRMED",
        "fare_total": fare_total,
        "created_at": now,
        **payload.model_dump(),
    }


@app.get("/api/bookings")
def list_bookings(email: str = Query(...)):
    with _get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM bookings WHERE user_email = ? ORDER BY created_at DESC",
            (email.strip().lower(),),
        ).fetchall()
    return [dict(r) for r in rows]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
