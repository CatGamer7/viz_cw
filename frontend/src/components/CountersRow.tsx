import type { Counter, Counters } from "../types";

const LABELS: Record<keyof Counters, string> = {
  events: "Active events",
  messages: "Messages",
  entities: "Entities",
};

function Delta({ d }: { d: number }) {
  const cls = d > 0 ? "delta-up" : d < 0 ? "delta-down" : "delta-flat";
  const arrow = d > 0 ? "▲" : d < 0 ? "▼" : "•";
  return <span className={`counter-delta ${cls}`}>{arrow} {Math.abs(d).toLocaleString()}</span>;
}

function Card({ label, c }: { label: string; c: Counter }) {
  return (
    <div className="col">
      <div className="counter-card p-3 rounded h-100">
        <div className="text-body-secondary small text-uppercase mb-1">{label}</div>
        <div className="d-flex align-items-baseline gap-2">
          <span className="counter-value">{c.current.toLocaleString()}</span>
          <Delta d={c.delta} />
        </div>
        <div className="text-body-secondary small">6h ago: {c.lag_6h.toLocaleString()}</div>
      </div>
    </div>
  );
}

export default function CountersRow({ counters }: { counters: Counters }) {
  const keys = Object.keys(LABELS) as (keyof Counters)[];
  return (
    <div className="row g-3 my-2">
      {keys.map((k) => <Card key={k} label={LABELS[k]} c={counters[k]} />)}
    </div>
  );
}