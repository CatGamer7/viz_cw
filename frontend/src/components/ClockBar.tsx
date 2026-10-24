import { useEffect, useState } from "react";

interface Props {
  now: Date;
  bounds: { min: Date | null; max: Date | null };
  onCommit: (d: Date) => void;
}

export default function ClockBar({ now, bounds, onCommit }: Props) {
  const [draft, setDraft] = useState<Date>(now);
  const [committing, setCommitting] = useState(false);

  useEffect(() => setDraft(now), [now]);

  const dateStr = draft.toISOString().slice(0, 10);
  const timeStr = draft.toISOString().slice(11, 16);

  const setDate = (s: string) => setDraft(new Date(`${s}T${timeStr}:00Z`));
  const setTime = (s: string) => setDraft(new Date(`${dateStr}T${s}:00Z`));

  const commit = () => {
    setCommitting(true);
    setTimeout(() => { onCommit(draft); setCommitting(false); }, 250);
  };

  const jumpLive = () => {
    const d = new Date();
    setDraft(d);
    onCommit(d);
  };

  return (
    <div className="clock-bar d-flex flex-wrap align-items-center gap-3 p-3 rounded">
      <div className="text-body-secondary small">
        data as of <strong className="text-light">{now.toISOString().replace('T', ' ').slice(0, 19)} UTC</strong>
      </div>
      <div className="ms-auto d-flex gap-2 align-items-center">
        <span className="badge bg-secondary text-light">UTC</span>
        <input
          type="date"
          className="form-control form-control-sm clock-input"
          value={dateStr}
          min={bounds.min ? bounds.min.toISOString().slice(0, 10) : undefined}
          max={bounds.max ? bounds.max.toISOString().slice(0, 10) : undefined}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          type="time"
          className="form-control form-control-sm clock-input"
          value={timeStr}
          step={60}
          onChange={(e) => setTime(e.target.value)}
        />
        <button className="btn btn-sm btn-outline-warning" onClick={jumpLive}>
          Live
        </button>
        <button className="btn btn-warning" onClick={commit} disabled={committing}>
          {committing ? <span className="spinner-border spinner-border-sm" /> : "Set"}
        </button>
      </div>
    </div>
  );
}