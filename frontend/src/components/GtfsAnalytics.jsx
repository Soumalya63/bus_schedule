import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAnalytics } from "../lib/api";

export default function GtfsAnalytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    getAnalytics().then(setData);
  }, []);

  if (!data) return null;

  const { summary, top_stops, route_volumes, model_metrics } = data;
  const maxEvents = Math.max(1, ...route_volumes.map((r) => r.stop_events));

  return (
    <section id="analytics" className="mx-auto max-w-7xl px-6 py-20">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-transit-green">
        GTFS &amp; Model Telemetry
      </p>
      <h2 className="mt-3 font-display text-3xl font-semibold text-transit-text">
        Network frequency &amp; RandomForest accuracy
      </h2>
      <p className="mt-2 max-w-2xl font-body text-sm text-transit-muted">
        Live summary computed from <code className="font-mono text-transit-text">stop_times.csv</code>,{" "}
        <code className="font-mono text-transit-text">trips.csv</code>, and holdout validation on the{" "}
        <code className="font-mono text-transit-text">RandomForestRegressor</code> demand model.
      </p>

      {/* KPI Strip */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-transit-line bg-transit-panel p-5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-transit-muted">
            GTFS Stops / Routes
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-transit-text">
            {summary.total_stops}{" "}
            <span className="text-sm font-normal text-transit-muted">/ {summary.total_routes} lines</span>
          </div>
        </div>

        <div className="rounded-2xl border border-transit-line bg-transit-panel p-5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-transit-muted">
            Scheduled Stop Events
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-transit-yellow">
            {summary.total_stop_events.toLocaleString()}
          </div>
        </div>

        <div className="rounded-2xl border border-transit-line bg-transit-panel p-5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-transit-muted">
            Model MAE (Holdout)
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-transit-green">
            ±{model_metrics.mae}{" "}
            <span className="text-sm font-normal text-transit-muted">riders</span>
          </div>
        </div>

        <div className="rounded-2xl border border-transit-line bg-transit-panel p-5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-transit-muted">
            Model R² / Trees
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-transit-text">
            {model_metrics.r2}{" "}
            <span className="text-sm font-normal text-transit-muted">({model_metrics.n_estimators} trees)</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-transit-line bg-transit-panel p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-medium text-transit-text">
              Top 10 Busiest Stops
            </h3>
            <span className="font-mono text-xs text-transit-muted">stop_times frequency</span>
          </div>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top_stops} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                <CartesianGrid stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="stop_name"
                  width={130}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "#0F172A",
                    boxShadow: "0 10px 25px -5px rgba(15,23,42,0.1)",
                  }}
                />
                <Bar dataKey="departures" fill="#FFC800" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-transit-line bg-transit-panel p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-medium text-transit-text">
              Route Volume
            </h3>
            <span className="font-mono text-xs text-transit-muted">{summary.total_trips} trips</span>
          </div>
          <div className="mt-5 space-y-4">
            {route_volumes.map((r) => (
              <div key={r.route_id}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-transit-text">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: r.route_color }}
                    />
                    {r.route_long_name}
                  </span>
                  <span className="font-mono text-xs text-transit-muted">{r.stop_events} stops</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-transit-panel2">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.round((r.stop_events / maxEvents) * 100)}%`,
                      backgroundColor: r.route_color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
