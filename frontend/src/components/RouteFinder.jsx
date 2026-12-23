import { useEffect, useState } from "react";
import { checkBusAvailability, getStops } from "../lib/api";
import LineDiagram from "./LineDiagram";

const QUICK_ROUTES = [
  { label: "Rajiv Chowk → ISBT Kashmere Gate", from: "Rajiv Chowk Metro Gate 4", to: "ISBT Kashmere Gate Terminal" },
  { label: "Karol Bagh → Dwarka Sec 21", from: "Karol Bagh Metro Crossing", to: "Dwarka Sector 21 Terminal" },
  { label: "Hauz Khas → Saket", from: "Hauz Khas Enclave", to: "Saket District Centre" },
];

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function RouteFinder({ onSelectJourney, onBookBus }) {
  const [stops, setStops] = useState([]);
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [travelTime, setTravelTime] = useState(nowTimeStr());
  const [availability, setAvailability] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getStops().then((s) => {
      setStops(s);
      if (s[0]) setSource(s[0].stop_name);
      if (s[1]) setDestination(s[1].stop_name);
    });
  }, []);

  async function runSearch(src, dst, timeVal = travelTime) {
    setError("");
    setAvailability(null);
    if (src === dst) {
      setError("Boarding stop and destination stop cannot be the same.");
      return;
    }
    setLoading(true);
    try {
      const res = await checkBusAvailability(src, dst, timeVal);
      setAvailability(res);
      if (onSelectJourney && res?.route?.path?.length) {
        onSelectJourney({
          source: src,
          destination: dst,
          path: res.route.path,
          bus: res.buses?.[0] || null,
        });
      }
    } catch (err) {
      setError(err.message || "No feeder-bus path connects these two stops yet.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    runSearch(source, destination, travelTime);
  }

  function swapStops() {
    setSource(destination);
    setDestination(source);
  }

  return (
    <section id="route" className="border-y border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-teal-600">
          Journey Planner &amp; Ticket Booking
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-slate-900">
          Check bus availability, arrival time &amp; book tickets
        </h2>
        <p className="mt-2 max-w-2xl font-body text-sm text-slate-600">
          Choose your Delhi boarding stop, destination, and travel time to see live bus numbers,
          seats available, and exact arrival time at your stop.
        </p>

        {/* Quick Delhi corridors */}
        <div className="mt-5 flex flex-wrap gap-2">
          {QUICK_ROUTES.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setSource(q.from);
                setDestination(q.to);
                runSearch(q.from, q.to, travelTime);
              }}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-body text-xs font-medium text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-700"
            >
              ⚡ {q.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_180px_auto] md:items-end">
            <div>
              <label className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Boarding Stop (From)
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-body text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {stops.map((s) => (
                  <option key={s.stop_id} value={s.stop_name}>
                    {s.stop_name} ({s.stop_id})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={swapStops}
              title="Swap stops"
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-300 bg-white text-slate-600 transition hover:border-teal-600 hover:text-teal-600"
            >
              ⇅
            </button>

            <div>
              <label className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Destination Stop (To)
              </label>
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-body text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {stops.map((s) => (
                  <option key={s.stop_id} value={s.stop_name}>
                    {s.stop_name} ({s.stop_id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Travel Time
                </label>
                <button
                  type="button"
                  onClick={() => setTravelTime(nowTimeStr())}
                  className="font-mono text-[10px] font-semibold text-teal-600 hover:underline"
                >
                  Now
                </button>
              </div>
              <input
                type="time"
                value={travelTime}
                onChange={(e) => setTravelTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-teal-600 px-6 py-2.5 font-body text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? "Checking…" : "Check Buses"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-body text-sm text-rose-700">
            {error}
          </div>
        )}

        {availability && (
          <div className="mt-6 space-y-6">
            {/* Available Buses Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              {availability.buses.map((bus) => (
                <div
                  key={bus.bus_number}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-400"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: bus.route_color }}
                        />
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {bus.bus_number}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                          {bus.bus_type}
                        </span>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                          bus.available
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {bus.available ? `${bus.seats_available} seats left` : "Not Operating"}
                      </span>
                    </div>

                    <p className="mt-2 font-body text-sm font-medium text-slate-700">
                      {bus.route_name}
                    </p>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">Reaches Stop</p>
                        <p className="font-mono text-sm font-bold text-teal-700">
                          {bus.available ? `in ${bus.eta_to_stop_minutes} min` : "05:30"}
                        </p>
                        <p className="font-mono text-[10px] text-slate-500">at {bus.boarding_clock}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">Journey</p>
                        <p className="font-mono text-sm font-bold text-slate-900">{bus.journey_minutes} min</p>
                        <p className="font-mono text-[10px] text-slate-500">drops {bus.arrival_clock}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">Ticket Fare</p>
                        <p className="font-mono text-sm font-bold text-slate-900">₹{bus.fare_inr}</p>
                        <p className="font-mono text-[10px] text-slate-500">{bus.status_note}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <a
                      href="#network"
                      onClick={() => {
                        if (onSelectJourney) {
                          onSelectJourney({
                            source,
                            destination,
                            path: availability.route.path,
                            bus,
                          });
                        }
                      }}
                      className="flex-1 rounded-xl border border-slate-300 bg-white py-2 text-center font-body text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Track on Map
                    </a>
                    <button
                      type="button"
                      disabled={!bus.available}
                      onClick={() => onBookBus && onBookBus(bus, source, destination)}
                      className="flex-1 rounded-xl bg-teal-600 py-2 font-body text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {bus.available ? "Book Bus Ticket" : "Unavailable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Stop-by-stop journey timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Your Stop-by-Stop Journey ({availability.route.stop_count} stops)
                </h3>
                <span className="font-mono text-xs font-semibold text-teal-700">
                  Est. {availability.route.estimated_minutes} min
                </span>
              </div>
              <LineDiagram
                path={availability.route.path}
                etaMinutes={availability.route.estimated_minutes}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
