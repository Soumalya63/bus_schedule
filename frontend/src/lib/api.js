// Thin API client. Every function tries the real FastAPI backend first
// (see /backend) and falls back to locally generated mock data so the
// dashboard is fully demoable even if the server isn't running yet —
// useful during a hackathon judging round or offline preview.

const ROUTE_META = [
  { route_id: "R1", route_long_name: "DTC 764 AC · Rajiv Chowk – ISBT Kashmere Gate", route_color: "#0284C7" },
  { route_id: "R2", route_long_name: "DTC 828A EV · Karol Bagh – Dwarka Sec 21", route_color: "#059669" },
  { route_id: "R3", route_long_name: "DIMTS 534A · Hauz Khas – Saket Terminal", route_color: "#DC2626" },
  { route_id: "R4", route_long_name: "DEVI F-405 · Lajpat Nagar – Govindpuri", route_color: "#D97706" },
  { route_id: "R5", route_long_name: "DTC 971 · Rohini Sec 18 – Vasant Vihar", route_color: "#7C3AED" },
];

const STOP_META = [
  { stop_id: "S01", stop_name: "Rajiv Chowk Metro Gate 4", lat: 28.6328, lon: 77.2197 },
  { stop_id: "S02", stop_name: "ISBT Kashmere Gate Terminal", lat: 28.6675, lon: 77.228 },
  { stop_id: "S03", stop_name: "Chandni Chowk / Red Fort", lat: 28.6506, lon: 77.2303 },
  { stop_id: "S04", stop_name: "Connaught Place Outer Circle", lat: 28.6315, lon: 77.2167 },
  { stop_id: "S05", stop_name: "Karol Bagh Metro Crossing", lat: 28.6514, lon: 77.1906 },
  { stop_id: "S06", stop_name: "Rajouri Garden Main Market", lat: 28.6461, lon: 77.1211 },
  { stop_id: "S07", stop_name: "Dwarka Sector 21 Terminal", lat: 28.5522, lon: 77.0589 },
  { stop_id: "S08", stop_name: "Janakpuri West Metro", lat: 28.6299, lon: 77.0827 },
  { stop_id: "S09", stop_name: "Hauz Khas Enclave", lat: 28.5433, lon: 77.2066 },
  { stop_id: "S10", stop_name: "INA Market / Dilli Haat", lat: 28.5745, lon: 77.2093 },
  { stop_id: "S11", stop_name: "AIIMS Trauma / Ring Road", lat: 28.5672, lon: 77.21 },
  { stop_id: "S12", stop_name: "Saket District Centre", lat: 28.5245, lon: 77.2103 },
  { stop_id: "S13", stop_name: "Nehru Place Terminal", lat: 28.5487, lon: 77.2513 },
  { stop_id: "S14", stop_name: "Lajpat Nagar Central Market", lat: 28.5677, lon: 77.2434 },
];

function mockSchedule(routeIdNum, dayOfWeek, weather) {
  const rows = [];
  for (let hour = 0; hour < 24; hour++) {
    const morning = 22 * Math.exp(-Math.pow((hour - 9) / 2, 2));
    const evening = 26 * Math.exp(-Math.pow((hour - 18) / 2, 2));
    const weekend = dayOfWeek >= 5 ? -5 : 0;
    const weatherPenalty = -3.5 * weather;
    const passengers = Math.max(
      0,
      6 + morning + evening + routeIdNum * 1.6 + weekend + weatherPenalty + Math.random() * 5
    );
    const buses = passengers > 2 ? Math.max(1, Math.ceil(passengers / 30)) : 1;
    rows.push({
      hour,
      passengers: Math.round(passengers * 10) / 10,
      buses_required: buses,
      interval_minutes: Math.round((60 / buses) * 10) / 10,
      status: passengers > 28 ? "Peak" : passengers > 15 ? "Moderate" : "Low",
    });
  }
  return rows;
}

// Ordered stop sequence per route (mirrors backend/app/data/generate_gtfs.py)
// used only as the mock/offline fallback for the animated network map.
const NETWORK_MOCK = [
  { route_id: "R1", route_long_name: "Yellow Feeder 1", route_color: "#FFC800",
    stops: ["S01", "S04", "S03", "S02"] },
  { route_id: "R2", route_long_name: "Blue Feeder 2", route_color: "#0057B7",
    stops: ["S05", "S06", "S08", "S07"] },
  { route_id: "R3", route_long_name: "Magenta Feeder 3", route_color: "#D6006C",
    stops: ["S09", "S11", "S10", "S12"] },
  { route_id: "R4", route_long_name: "Green Feeder 4", route_color: "#00C48C",
    stops: ["S14", "S13", "S15", "S16"] },
  { route_id: "R5", route_long_name: "Pink Feeder 5", route_color: "#B14FFF",
    stops: ["S17", "S18", "S20", "S19"] },
].map((line) => ({
  ...line,
  stops: line.stops
    .map((id) => STOP_META.find((s) => s.stop_id === id) ?? { stop_id: id, stop_name: id, lat: 28.6, lon: 77.2 }),
}));

async function tryFetch(path, opts) {
  try {
    const res = await fetch(`/api${path}`, opts);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function getStops() {
  const real = await tryFetch("/stops");
  return real ?? STOP_META;
}

export async function getRoutes() {
  const real = await tryFetch("/routes");
  return real ?? ROUTE_META;
}

export async function predictSchedule({ route_id, day_of_week, weather }) {
  const real = await tryFetch("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ route_id, day_of_week, weather }),
  });
  if (real) return real;

  const schedule = mockSchedule(route_id, day_of_week, weather);
  const total_daily_passengers = Math.round(schedule.reduce((a, r) => a + r.passengers, 0) * 10) / 10;
  const peak_hour = schedule.reduce((a, r) => (r.passengers > a.passengers ? r : a)).hour;
  const avg_buses_required =
    Math.round((schedule.reduce((a, r) => a + r.buses_required, 0) / 24) * 10) / 10;
  return { route_id, day_of_week, weather, schedule, summary: { total_daily_passengers, peak_hour, avg_buses_required } };
}

export async function findRoute(source, destination) {
  const real = await tryFetch(`/route?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`);
  if (real) return real;

  const sIdx = STOP_META.findIndex((s) => s.stop_name === source);
  const dIdx = STOP_META.findIndex((s) => s.stop_name === destination);
  if (sIdx === -1 || dIdx === -1) throw new Error("Stop not found");
  const [lo, hi] = sIdx < dIdx ? [sIdx, dIdx] : [dIdx, sIdx];
  const path = STOP_META.slice(lo, hi + 1);
  return { path, stop_count: path.length, estimated_minutes: (path.length - 1) * 9 };
}

export async function getNetwork() {
  const real = await tryFetch("/network");
  return real ?? NETWORK_MOCK;
}

export async function getLiveTicker() {
  const real = await tryFetch("/live-ticker");
  if (real) return real;

  const board = [];
  ROUTE_META.forEach((r) => {
    for (let i = 0; i < 2; i++) {
      const mins = 1 + Math.floor(Math.random() * 18);
      const eta = new Date(Date.now() + mins * 60000);
      board.push({
        route_id: r.route_id,
        route_name: r.route_long_name,
        color: r.route_color,
        eta_minutes: mins,
        eta_clock: eta.toTimeString().slice(0, 5),
        occupancy_pct: 20 + Math.floor(Math.random() * 78),
      });
    }
  });
  board.sort((a, b) => a.eta_minutes - b.eta_minutes);
  return board;
}

export async function getAnalytics() {
  const real = await tryFetch("/analytics");
  if (real) return real;

  return {
    summary: {
      total_stops: STOP_META.length,
      total_routes: ROUTE_META.length,
      total_trips: 180,
      total_stop_events: 720,
    },
    top_stops: STOP_META.slice(0, 10).map((s, i) => ({
      stop_name: s.stop_name,
      departures: 68 - i * 4,
    })),
    route_volumes: ROUTE_META.map((r, i) => ({
      ...r,
      stop_events: 160 - i * 12,
    })),
    model_metrics: {
      mae: 1.85,
      r2: 0.964,
      n_estimators: 250,
      bus_capacity: 30,
      test_samples: 840,
    },
  };
}

async function postJson(path, body) {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
  return data;
}

export async function registerUser(payload) {
  return postJson("/auth/register", payload);
}

export async function loginUser(payload) {
  return postJson("/auth/login", payload);
}

export async function checkBusAvailability(source, destination, travelTime) {
  const params = new URLSearchParams({ source, destination });
  if (travelTime) params.set("travel_time", travelTime);
  const res = await fetch(`/api/buses/availability?${params.toString()}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "No bus route found between these stops.");
  return data;
}

export async function createBooking(payload) {
  return postJson("/bookings", payload);
}

export async function getMyBookings(email) {
  const res = await fetch(`/api/bookings?email=${encodeURIComponent(email)}`);
  if (!res.ok) return [];
  return res.json();
}
