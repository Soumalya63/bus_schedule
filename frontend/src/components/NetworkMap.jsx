import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { getNetwork } from "../lib/api";

function interpolateAlongPath(stops, progress) {
  if (!stops || stops.length === 0) return { lat: 28.6139, lon: 77.209, nextStop: "—" };
  if (stops.length === 1) return { lat: stops[0].lat, lon: stops[0].lon, nextStop: stops[0].stop_name };

  // Ping-pong 0 -> 1 -> 0 along corridor
  const p = progress % 2;
  const forward = p <= 1;
  const t = forward ? p : 2 - p;

  const segCount = stops.length - 1;
  const scaled = t * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;

  const a = stops[idx];
  const b = stops[idx + 1];
  const lat = a.lat + (b.lat - a.lat) * localT;
  const lon = a.lon + (b.lon - a.lon) * localT;
  const nextStop = forward ? b.stop_name : a.stop_name;

  return { lat, lon, nextStop };
}

export default function NetworkMap({ activeJourney = null, onClearJourney }) {
  const [lines, setLines] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState("ALL");
  const [paused, setPaused] = useState(false);
  const [busTelemetry, setBusTelemetry] = useState([]);
  const [focusedBusId, setFocusedBusId] = useState(null);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const busMarkersRef = useRef({});
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    getNetwork().then(setLines);
  }, []);

  const visibleLines = useMemo(
    () => (selectedRoute === "ALL" ? lines : lines.filter((l) => l.route_id === selectedRoute)),
    [lines, selectedRoute]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [28.6139, 77.209],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Draw Delhi corridors, stops, and animate live buses
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || visibleLines.length === 0) return;

    group.clearLayers();
    busMarkersRef.current = {};

    const bounds = [];
    const buses = [];

    visibleLines.forEach((line, rIdx) => {
      if (!line.stops || line.stops.length === 0) return;
      const latlngs = line.stops.map((s) => [s.lat, s.lon]);
      latlngs.forEach((pt) => bounds.push(pt));

      // Outer subtle casing + main Delhi Metro feeder line
      L.polyline(latlngs, { color: "#FFFFFF", weight: 7, opacity: 0.9 }).addTo(group);
      L.polyline(latlngs, { color: line.route_color, weight: 4, opacity: 0.95 }).addTo(group);

      // Stop markers
      line.stops.forEach((s) => {
        L.circleMarker([s.lat, s.lon], {
          radius: 6,
          color: line.route_color,
          weight: 2.5,
          fillColor: "#FFFFFF",
          fillOpacity: 1,
        })
          .bindPopup(
            `<div style="font-family:Inter,sans-serif;min-width:140px">
              <div style="font-weight:700;color:#0F172A;font-size:13px">${s.stop_name}</div>
              <div style="color:#64748B;font-size:11px;margin-top:2px">${line.route_long_name} • ${s.stop_id}</div>
            </div>`
          )
          .addTo(group);
      });

      // 2 live Delhi buses per corridor with authentic DTC/DIMTS/DEVI codes
      const routeShort = (line.route_long_name || line.route_id).split("·")[0].trim();
      [0, 1].forEach((bIdx) => {
        const regPlates = ["DL-1PD-410", "DL-51GD-82", "DL-1PC-534", "DL-1PD-405", "DL-1PC-971"];
        const busId = `${regPlates[rIdx % regPlates.length]}${bIdx + 1} · ${routeShort}`;
        const icon = L.divIcon({
          className: "",
          html: `<div style="display:flex;align-items:center;gap:4px;background:${line.route_color};color:#fff;padding:3px 8px;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;box-shadow:0 3px 10px rgba(15,23,42,0.28);border:2px solid #fff;white-space:nowrap;transform:translate(-50%,-50%)">🚌 ${routeShort}</div>`,
          iconSize: [0, 0],
        });

        const pos = interpolateAlongPath(line.stops, bIdx * 0.85);
        const marker = L.marker([pos.lat, pos.lon], { icon, zIndexOffset: 500 })
          .bindPopup(
            `<div style="font-family:Inter,sans-serif">
              <div style="font-weight:700;color:#0F172A">${busId}</div>
              <div style="color:#64748B;font-size:11px">${line.route_long_name}</div>
            </div>`
          )
          .addTo(group);

        busMarkersRef.current[busId] = marker;
        buses.push({
          busId,
          route_id: line.route_id,
          route_name: line.route_long_name,
          color: line.route_color,
          stops: line.stops,
          phase: bIdx * 0.9 + rIdx * 0.23,
          speedKmh: 24 + ((rIdx * 3 + bIdx * 5) % 14),
          occupancy: 38 + ((rIdx * 13 + bIdx * 19) % 52),
          nextStop: pos.nextStop,
          lat: pos.lat,
          lon: pos.lon,
        });
      });
    });

    if (activeJourney?.path?.length) {
      const jLatLngs = activeJourney.path.map((s) => [s.lat, s.lon]);
      L.polyline(jLatLngs, { color: "#FFFFFF", weight: 10, opacity: 0.95 }).addTo(group);
      L.polyline(jLatLngs, { color: "#0D9488", weight: 6, opacity: 1 }).addTo(group);

      const first = activeJourney.path[0];
      const last = activeJourney.path[activeJourney.path.length - 1];

      L.marker([first.lat, first.lon], {
        icon: L.divIcon({
          className: "",
          html: `<div style="background:#0D9488;color:#fff;padding:3px 8px;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.25);white-space:nowrap;transform:translate(-50%,-120%)">BOARD: ${first.stop_name}</div>`,
          iconSize: [0, 0],
        }),
        zIndexOffset: 900,
      }).addTo(group);

      L.marker([last.lat, last.lon], {
        icon: L.divIcon({
          className: "",
          html: `<div style="background:#E11D48;color:#fff;padding:3px 8px;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.25);white-space:nowrap;transform:translate(-50%,-120%)">DROP: ${last.stop_name}</div>`,
          iconSize: [0, 0],
        }),
        zIndexOffset: 900,
      }).addTo(group);

      map.fitBounds(jLatLngs, { padding: [55, 55], maxZoom: 14 });
    } else if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }

    setBusTelemetry(buses);

    let rafId;
    let lastTs = performance.now();
    let lastUiSync = 0;

    const tick = (now) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      if (!pausedRef.current) {
        buses.forEach((b) => {
          b.phase = (b.phase + dt * 0.055) % 2;
          const pos = interpolateAlongPath(b.stops, b.phase);
          b.lat = pos.lat;
          b.lon = pos.lon;
          b.nextStop = pos.nextStop;
          const marker = busMarkersRef.current[b.busId];
          if (marker) marker.setLatLng([pos.lat, pos.lon]);
        });

        if (now - lastUiSync > 700) {
          lastUiSync = now;
          setBusTelemetry(buses.map(({ busId, route_id, route_name, color, speedKmh, occupancy, nextStop, lat, lon }) => ({
            busId, route_id, route_name, color, speedKmh, occupancy, nextStop, lat, lon,
          })));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visibleLines, activeJourney]);

  const focusBus = (bus) => {
    setFocusedBusId(bus.busId);
    if (mapRef.current && bus.lat && bus.lon) {
      mapRef.current.flyTo([bus.lat, bus.lon], 14, { duration: 0.7 });
      const marker = busMarkersRef.current[bus.busId];
      if (marker) marker.openPopup();
    }
  };

  return (
    <section id="network" className="mx-auto max-w-7xl px-6 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-transit-blue font-semibold">
            Live Delhi Transit Map
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-transit-text">
            Real-time Delhi feeder buses &amp; corridors
          </h2>
          <p className="mt-2 max-w-2xl font-body text-sm text-transit-muted">
            Interactive OpenStreetMap view of Delhi Metro last-mile feeder corridors. Click any stop
            or live bus to inspect coordinates, next stop, and occupancy.
          </p>
        </div>

        <button
          onClick={() => setPaused((p) => !p)}
          className="rounded-xl border border-transit-line bg-white px-4 py-2 font-mono text-xs font-medium text-transit-text shadow-sm transition hover:bg-transit-panel2"
        >
          {paused ? "▶ Resume Live GPS" : "⏸ Pause Live GPS"}
        </button>
      </div>

      {/* Customer Journey Banner */}
      {activeJourney?.path?.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3.5">
          <div className="text-sm">
            <span className="font-mono text-xs font-bold uppercase text-teal-700">Tracking Your Journey: </span>
            <span className="font-semibold text-slate-900">
              {activeJourney.source} → {activeJourney.destination}
            </span>
            {activeJourney.bus && (
              <span className="ml-2 font-mono text-xs text-teal-800">
                • Bus {activeJourney.bus.bus_number} arriving in {activeJourney.bus.eta_to_stop_minutes} min
              </span>
            )}
          </div>
          {onClearJourney && (
            <button
              type="button"
              onClick={onClearJourney}
              className="rounded-lg border border-teal-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-teal-700 hover:bg-teal-100"
            >
              Show All Delhi Routes
            </button>
          )}
        </div>
      )}

      {/* Corridor filter chips */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedRoute("ALL")}
          className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition ${
            selectedRoute === "ALL"
              ? "bg-transit-text text-white shadow-sm"
              : "border border-transit-line bg-white text-transit-muted hover:text-transit-text"
          }`}
        >
          All Corridors ({lines.length})
        </button>
        {lines.map((l) => (
          <button
            key={l.route_id}
            onClick={() => setSelectedRoute(l.route_id)}
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition ${
              selectedRoute === l.route_id
                ? "bg-transit-text text-white shadow-sm"
                : "border border-transit-line bg-white text-transit-muted hover:text-transit-text"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.route_color }} />
            {l.route_long_name}
          </button>
        ))}
      </div>

      {/* Map + Live Bus Fleet Sidebar */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-transit-line bg-white shadow-sm lg:col-span-8">
          <div ref={mapContainerRef} className="h-[30rem] w-full" />
        </div>

        <div className="flex flex-col rounded-2xl border border-transit-line bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b border-transit-line pb-3">
            <h3 className="font-display text-base font-semibold text-transit-text">
              Active Delhi Fleet
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {busTelemetry.length} Buses Live
            </span>
          </div>

          <div className="mt-3 max-h-[25rem] space-y-2.5 overflow-y-auto pr-1">
            {busTelemetry.map((b) => (
              <button
                key={b.busId}
                onClick={() => focusBus(b)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  focusedBusId === b.busId
                    ? "border-transit-blue bg-blue-50/50"
                    : "border-transit-line bg-transit-panel hover:bg-transit-panel2"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-mono text-xs font-semibold text-transit-text">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                    {b.busId}
                  </span>
                  <span className="font-mono text-[11px] text-transit-muted">{b.speedKmh} km/h</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-transit-muted">
                  <span className="truncate pr-2">Next: <strong className="text-transit-text">{b.nextStop}</strong></span>
                  <span className="font-mono text-[11px]">{b.occupancy}% full</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
