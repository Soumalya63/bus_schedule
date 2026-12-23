import { useEffect, useState } from "react";

export default function NavBar({ user, onOpenAuth, onOpenTickets, onLogout }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const clock = time.toLocaleTimeString("en-IN", { hour12: false });

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-white shadow-sm">
            <span className="font-display text-lg font-bold">🚌</span>
          </div>
          <div className="leading-tight">
            <p className="font-display text-base font-bold tracking-tight text-slate-900">
              Delhi<span className="text-teal-600">Pulse</span>
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
              DTC · DIMTS · DMRC Feeder
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-7 font-body text-sm font-medium text-slate-600 md:flex">
          <a href="#route" className="transition hover:text-teal-600">Book Ticket</a>
          <a href="#network" className="transition hover:text-teal-600">Live Delhi Map</a>
          <a href="#fleet" className="transition hover:text-teal-600">Bus Timetable</a>
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-xs sm:flex">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-emerald-700">LIVE</span>
            <span className="text-slate-600">{clock}</span>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenTickets}
                className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 font-body text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
              >
                🎟️ My Tickets
              </button>
              <span className="hidden font-body text-xs font-semibold text-slate-700 sm:inline">
                Hi, {user.name.split(" ")[0]}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-body text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl bg-teal-600 px-4 py-2 font-body text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
