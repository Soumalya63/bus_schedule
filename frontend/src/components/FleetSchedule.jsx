import { useEffect, useState } from "react";
import { predictSchedule } from "../lib/api";

const STATUS_STYLE = {
  Peak: "bg-transit-pink/15 text-transit-pink",
  Moderate: "bg-transit-yellow/15 text-transit-yellow",
  Low: "bg-transit-green/15 text-transit-green",
};

export default function FleetSchedule() {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    predictSchedule({ route_id: 1, day_of_week: 2, weather: 0 }).then((res) => setRows(res.schedule));
  }, []);

  return (
    <section id="fleet" className="mx-auto max-w-7xl px-6 py-20">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-teal-600">
        Delhi Bus Schedule
      </p>
      <h2 className="mt-2 font-display text-3xl font-bold text-slate-900">
        Today&apos;s DTC 764 AC dispatch timetable
      </h2>
      <p className="mt-2 max-w-2xl font-body text-sm text-slate-600">
        Hourly bus frequency, seat capacity, and peak-hour headway for Rajiv Chowk – ISBT Kashmere Gate.
      </p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-transit-line">
        <table className="w-full border-collapse text-left font-body text-sm">
          <thead className="bg-transit-panel2">
            <tr className="text-[11px] uppercase tracking-wide text-transit-muted">
              <th className="px-5 py-3 font-mono">Hour</th>
              <th className="px-5 py-3">Predicted riders</th>
              <th className="px-5 py-3">Buses required</th>
              <th className="px-5 py-3">Headway</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-transit-line">
            {rows.map((r) => (
              <tr key={r.hour} className="bg-transit-panel/60 hover:bg-transit-panel2/70">
                <td className="px-5 py-2.5 font-mono text-transit-text">{String(r.hour).padStart(2, "0")}:00</td>
                <td className="px-5 py-2.5 text-transit-text">{r.passengers}</td>
                <td className="px-5 py-2.5 text-transit-text">{r.buses_required}</td>
                <td className="px-5 py-2.5 text-transit-muted">every {r.interval_minutes} min</td>
                <td className="px-5 py-2.5">
                  <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${STATUS_STYLE[r.status]}`}>
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-transit-muted">Loading schedule…</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
