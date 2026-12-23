export default function Footer() {
  return (
    <footer className="border-t border-transit-line/70">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 font-body text-xs text-transit-muted sm:flex-row">
        <p>Transit Pulse — built on GTFS, scikit-learn &amp; networkx.</p>
        <p className="font-mono">Data is synthetic, generated for demo purposes.</p>
      </div>
    </footer>
  );
}
