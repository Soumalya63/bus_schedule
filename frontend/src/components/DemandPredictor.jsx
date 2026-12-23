import { useEffect, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { getRoutes, predictSchedule } from "../lib/api";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEATHER = [
  { value: 0, label: "Clear" },
  { value: 1, label: "Rain" },
  { value: 2, label: "Storm" },
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-transit-line bg-transit-panel2 px-3 py-2 font-mono text-xs shadow-xl">
      <p className="text-transit-muted">{String(label).padStart(2, "0")}:00</p>
      <p className="text-transit-yellow">{row.passengers} riders</p>
      <p className="text-transit-text">{row.buses_required} buses · every {row.interval_minutes}m</p>
    </div>
  );
}

export default function DemandPredictor() {
  const [routes, setRoutes] = useState([]);
  const [routeId, setRouteId] = useState(1);
  const [dayOfWeek, setDayOfWeek] = useState(2);
  const [weather, setWeather] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRoutes().then((r) => setRoutes(r));
  }, []);

  useEffect(() => {
    setLoading(true);
    predictSchedule({ route_id: routeId, day_of_week: dayOfWeek, weather }).then((res) => {
      setData(res);
      setLoading(false);
    });
  }, [routeId, dayOfWeek, weather]);

  const activeColor = routes.find((r) => (r.route_id === routeId || Number(r.route_id?.replace?.("R", "")) === routeId))?.route_color
    ?? "#FFC800";

  return (
    <section id="predict" className="mx-auto max-w-7xl px-6 py-20">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-transit-yellow">Predict</p>
      <h2 className="mt-3 font-display text-3xl font-semibold text-transit-text">
        Hourly demand → bus &amp; headway plan
      </h2>
      <p className="mt-2 max-w-2xl font-body text-sm text-transit-muted">
        A random-forest model trained on ridership patterns turns a route, day and weather
        condition into a 24-hour passenger curve, then converts that curve into how many 30-seat
        buses are needed and how often they should depart.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Controls */}
        <div className="space-y-6 rounded-2xl border border-transit-line bg-transit-panel/80 p-6">
          <div>
            <label className="font-mono text-[11px] uppercase tracking-wide text-transit-muted">Route</label>
            <select
              className="mt-2 w-full rounded-lg border border-transit-line bg-transit-panel2 px-3 py-2 font-body text-sm text-transit-text focus:border-transit-yellow focus:outline-none"
              value={routeId}
              onChange={(e) => setRouteId(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {routes[n - 1]?.route_long_name ?? `Route ${n}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-mono text-[11px] uppercase tracking-wide text-transit-muted">Day of week</label>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {DAYS.map((d, i) => (
                <button
                  key={d}
                  onClick={() => setDayOfWeek(i)}
                  className={`rounded-md py-1.5 font-mono text-[11px] transition ${
                    dayOfWeek === i
                      ? "bg-transit-yellow text-transit-bg"
                      : "bg-transit-panel2 text-transit-muted hover:text-transit-text"
                  }`}
                >
                  {d[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-mono text-[11px] uppercase tracking-wide text-transit-muted">Weather</label>
            <div className="mt-2 flex gap-2">
              {WEATHER.map((w) => (
                <button
                  key={w.value}
                  onClick={() => setWeather(w.value)}
                  className={`flex-1 rounded-md py-1.5 font-body text-xs transition ${
                    weather === w.value
                      ? "bg-transit-yellow text-transit-bg"
                      : "bg-transit-panel2 text-transit-muted hover:text-transit-text"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {data && (
            <div className="space-y-2 border-t border-transit-line pt-4 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-transit-muted">Daily riders</span>
                <span className="text-transit-text">{data.summary.total_daily_passengers}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-transit-muted">Peak hour</span>
                <span className="text-transit-text">{String(data.summary.peak_hour).padStart(2, "0")}:00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-transit-muted">Avg buses/hr</span>
                <span className="text-transit-text">{data.summary.avg_buses_required}</span>
              </div>
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="rounded-2xl border border-transit-line bg-transit-panel/80 p-6">
          <div className="h-80 w-full">
            {loading || !data ? (
              <div className="grid h-full place-items-center font-mono text-sm text-transit-muted">
                Computing forecast…
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.schedule} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillRiders" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={activeColor} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={activeColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    tickFormatter={(h) => `${h}`}
                    stroke="#64748B"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="passengers"
                    stroke={activeColor}
                    strokeWidth={2}
                    fill="url(#fillRiders)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
