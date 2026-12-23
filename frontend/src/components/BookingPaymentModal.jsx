import { useState } from "react";
import { createBooking } from "../lib/api";

export default function BookingPaymentModal({ bus, source, destination, user, onRequireAuth, onClose, onBooked }) {
  const [seats, setSeats] = useState(1);
  const [method, setMethod] = useState("upi"); // upi | card | dmrc_card
  const [upiId, setUpiId] = useState("commuter@upi");
  const [cardNo, setCardNo] = useState("4532 •••• •••• 8841");
  const [dmrcCard, setDmrcCard] = useState("DMRC-9042-1188");
  const [processing, setProcessing] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");

  if (!bus) return null;

  const totalFare = seats * bus.fare_inr;

  async function handlePay(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setError("");
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      const detail = method === "upi" ? upiId : method === "card" ? cardNo : dmrcCard;
      const booked = await createBooking({
        user_email: user.email,
        passenger_name: user.name,
        bus_number: bus.bus_number,
        route_id: bus.route_id,
        route_name: bus.route_name,
        source_stop: source,
        destination_stop: destination,
        departure_time: bus.boarding_clock,
        eta_to_stop_minutes: bus.eta_to_stop_minutes,
        journey_minutes: bus.journey_minutes,
        seats,
        fare_per_seat: bus.fare_inr,
        payment_method: method,
        payment_detail: detail,
      });
      setTicket(booked);
      if (onBooked) onBooked(booked);
    } catch (err) {
      setError(err.message || "Payment failed");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {ticket ? "Digital Bus Ticket Confirmed" : "Book Delhi Bus Ticket"}
            </h3>
            <p className="font-mono text-xs text-slate-500">
              {bus.bus_number} · {bus.bus_type}
            </p>
          </div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-200">
            ✕
          </button>
        </div>

        {ticket ? (
          <div className="space-y-4 p-6">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 font-mono text-xs font-bold text-white">
                  ✓ {ticket.status}
                </span>
                <span className="font-mono text-sm font-bold text-slate-900">{ticket.booking_id}</span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-[11px] uppercase text-slate-500">Passenger</p>
                  <p className="font-semibold text-slate-900">{ticket.passenger_name}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-slate-500">Bus Number</p>
                  <p className="font-mono font-semibold text-slate-900">{ticket.bus_number}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-slate-500">From</p>
                  <p className="font-semibold text-slate-900">{ticket.source_stop}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-slate-500">To</p>
                  <p className="font-semibold text-slate-900">{ticket.destination_stop}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-slate-500">Boarding Time</p>
                  <p className="font-mono font-semibold text-teal-700">{ticket.departure_time} (in {ticket.eta_to_stop_minutes}m)</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-slate-500">Paid ({ticket.seats} seat)</p>
                  <p className="font-mono font-bold text-slate-900">₹{ticket.fare_total} · {ticket.payment_method.toUpperCase()}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Show QR Pass to Bus Conductor</p>
                <p className="font-mono text-[11px]">Ref: {ticket.payment_ref}</p>
              </div>
              <div className="grid h-14 w-14 place-items-center rounded-lg border border-slate-300 bg-white font-mono text-[10px] font-bold text-slate-800">
                QR PASS
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-4 p-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>{source}</span>
                <span className="text-teal-600">→</span>
                <span>{destination}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 font-mono text-xs text-slate-600">
                <span>Arrives in {bus.eta_to_stop_minutes} min ({bus.boarding_clock})</span>
                <span>•</span>
                <span>Journey {bus.journey_minutes} min</span>
                <span>•</span>
                <span>₹{bus.fare_inr}/seat</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">Number of Passengers</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSeats((s) => Math.max(1, s - 1))}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 font-bold text-slate-700"
                >
                  −
                </button>
                <span className="w-6 text-center font-mono text-sm font-bold">{seats}</span>
                <button
                  type="button"
                  onClick={() => setSeats((s) => Math.min(Math.min(6, bus.seats_available), s + 1))}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 font-bold text-slate-700"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payment Gateway Method
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { id: "upi", label: "UPI / GPay" },
                  { id: "card", label: "Debit / Credit" },
                  { id: "dmrc_card", label: "DMRC Card" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      method === m.id
                        ? "border-teal-600 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {method === "upi" && (
              <div>
                <label className="text-xs font-medium text-slate-600">UPI ID</label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>
            )}
            {method === "card" && (
              <div>
                <label className="text-xs font-medium text-slate-600">Card Number</label>
                <input
                  type="text"
                  required
                  value={cardNo}
                  onChange={(e) => setCardNo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>
            )}
            {method === "dmrc_card" && (
              <div>
                <label className="text-xs font-medium text-slate-600">DMRC Smart Card No.</label>
                <input
                  type="text"
                  required
                  value={dmrcCard}
                  onChange={(e) => setDmrcCard(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>
            )}

            {!user && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
                Please sign in or register first to receive your digital QR bus ticket.
              </p>
            )}

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {processing
                ? "Processing Payment…"
                : user
                ? `Pay ₹${totalFare} & Book Ticket`
                : "Sign In to Pay & Book"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
