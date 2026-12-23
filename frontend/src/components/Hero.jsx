import DepartureBoard from "./DepartureBoard";

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white">
      <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-teal-50 blur-3xl" />

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 font-mono text-xs font-semibold text-teal-700">
            ● DELHI SMART TRANSIT · DTC &amp; DMRC FEEDER
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
            Smart Delhi buses that
            <br />
            arrive <span className="text-teal-600">before</span> the rush.
          </h1>
          <p className="mt-5 max-w-lg font-body text-base leading-relaxed text-slate-600">
            Track live DTC, DIMTS &amp; DEVI electric feeder buses across Delhi, plan stop-to-stop
            routes in seconds, and forecast hourly passenger demand using our RandomForest ML model.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#route"
              className="rounded-xl bg-teal-600 px-5 py-3 font-body text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
            >
              Plan Delhi Route
            </a>
            <a
              href="#network"
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-body text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
            >
              View Live Bus Map
            </a>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-slate-200 pt-6">
            <div>
              <dt className="font-mono text-2xl font-bold text-slate-900">20</dt>
              <dd className="text-xs font-medium uppercase tracking-wide text-slate-500">Delhi Bus Stops</dd>
            </div>
            <div>
              <dt className="font-mono text-2xl font-bold text-teal-600">5</dt>
              <dd className="text-xs font-medium uppercase tracking-wide text-slate-500">DTC / DEVI Lines</dd>
            </div>
            <div>
              <dt className="font-mono text-2xl font-bold text-slate-900">24/7</dt>
              <dd className="text-xs font-medium uppercase tracking-wide text-slate-500">ML Dispatch</dd>
            </div>
          </dl>
        </div>

        <DepartureBoard />
      </div>
    </section>
  );
}
