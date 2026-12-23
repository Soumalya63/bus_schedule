export default function LineDiagram({ path, etaMinutes = 10 }) {
  if (!path?.length) return null;

  const perStop = path.length > 1 ? Math.round(etaMinutes / (path.length - 1)) : 0;

  return (
    <div className="mt-5 space-y-3">
      {path.map((stop, i) => {
        const isFirst = i === 0;
        const isLast = i === path.length - 1;
        const etaAtStop = i * perStop;

        return (
          <div key={stop.stop_id} className="flex items-start gap-4">
            {/* Timeline dot + connector */}
            <div className="flex flex-col items-center">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full border-2 text-[10px] font-bold ${
                  isFirst
                    ? "border-teal-600 bg-teal-600 text-white"
                    : isLast
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-teal-500 bg-white text-teal-700"
                }`}
              >
                {i + 1}
              </span>
              {!isLast && <div className="my-1 h-7 w-0.5 bg-teal-200" />}
            </div>

            {/* Stop details card */}
            <div className="flex flex-1 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-body text-sm font-semibold text-slate-900">
                    {stop.stop_name}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                    {stop.stop_id}
                  </span>
                </div>
                {isFirst && (
                  <span className="font-mono text-[10px] font-semibold uppercase text-teal-700">
                    Board Bus Here
                  </span>
                )}
                {isLast && (
                  <span className="font-mono text-[10px] font-semibold uppercase text-rose-600">
                    Destination • Get Off
                  </span>
                )}
              </div>

              <span className="font-mono text-xs font-semibold text-slate-600">
                {isFirst ? "0 min" : `+${etaAtStop} min`}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
