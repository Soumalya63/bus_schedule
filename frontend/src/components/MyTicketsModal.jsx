import { useEffect, useState } from "react";
import { getMyBookings } from "../lib/api";

export default function MyTicketsModal({ user, onClose }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.email) return;
    getMyBookings(user.email)
      .then(setTickets)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">My Delhi Bus Tickets</h3>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-200">
            ✕
          </button>
        </div>

        <div className="max-h-[70vh] space-y-3 overflow-y-auto p-6">
          {loading && <p className="text-center text-sm text-slate-500">Loading tickets…</p>}
          {!loading && tickets.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">
              No tickets booked yet. Search a route and click “Book Ticket” to get started.
            </p>
          )}
          {tickets.map((t) => (
            <div key={t.booking_id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-teal-700">{t.booking_id}</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                  {t.status}
                </span>
              </div>
              <div className="mt-2 font-body text-sm font-semibold text-slate-900">
                {t.source_stop} → {t.destination_stop}
              </div>
              <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs text-slate-600">
                <span>Bus: {t.bus_number}</span>
                <span>•</span>
                <span>Departs: {t.departure_time}</span>
                <span>•</span>
                <span>{t.seats} seat(s) · ₹{t.fare_total}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
