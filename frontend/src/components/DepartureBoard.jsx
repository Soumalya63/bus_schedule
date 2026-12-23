import { useEffect, useState } from "react";
import { getLiveTicker } from "../lib/api";

function FlapCell({ value }) {
  const [display, setDisplay] = useState(value);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (value !== display) {
      setPulse(true);
      const t = setTimeout(() => {
        setDisplay(value);
        setPulse(false);
      }, 160);
      return () => clearTimeout(t);
    }
  }, [value]);

  return <span className={`flap ${pulse ? "flap-enter" : ""}`}>{display}</span>;
}

export default function DepartureBoard() {
  const [rows, setRows] = useState([]);

  async function refresh() {
    const data = await getLiveTicker();
    setRows(data.slice(0, 6));
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 8000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-slate-700">
          Next Delhi Departures
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
          ● LIVE ETA
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {rows.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-slate-500">Loading departures…</div>
        )}
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: r.color }}
            />
            <span className="min-w-0 flex-1 truncate font-body text-sm font-medium text-slate-800">
              {r.route_name}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
              {r.occupancy_pct}% full
            </span>
            <span className="w-14 text-right font-mono text-sm font-bold text-teal-700">
              <FlapCell value={`${r.eta_minutes}m`} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
