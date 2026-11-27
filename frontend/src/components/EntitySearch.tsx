import { useEffect, useRef, useState } from "react";
import { fetchAutocomplete } from "../api";
import type { AutocompleteHit } from "../types";

interface Props {
  now: Date;
  value: string | null;
  onChange: (v: string | null) => void;
}

export default function EntitySearch({ now, value, onChange }: Props) {
  const [q, setQ] = useState(value ?? "");
  const [hits, setHits] = useState<AutocompleteHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  
  const timer = useRef<number | null>(null);
  const reqId = useRef(0);
  const justPicked = useRef(false); // Tracks if the last change was a selection

  useEffect(() => setQ(value ?? ""), [value]);

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    const term = q.trim();
    if (term.length < 2) { setHits([]); setOpen(false); return; }
    
    timer.current = window.setTimeout(async () => {
      const id = ++reqId.current;
      setLoading(true);
      try {
        const h = await fetchAutocomplete(now.toISOString(), term);
        if (id === reqId.current) { 
          setHits(h); 
          // Only open if the user didn't just pick an item
          if (!justPicked.current) setOpen(true); 
        }
      } catch { /* silent */ }
      finally { if (id === reqId.current) setLoading(false); }
    }, 250);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [q, now]);

  const pick = (e: string) => { 
    onChange(e); 
    setQ(e); 
    setOpen(false); 
    justPicked.current = true; // Block dropdown from reopening
  };
  
  const clear = () => { 
    onChange(null); 
    setQ(""); 
    setHits([]); 
    setOpen(false); 
  };

  return (
    <div className="my-2 position-relative">
      <label className="form-label small text-body-secondary">Filter by entity</label>
      <div className="input-group">
        <input
          className="form-control"
          placeholder="Type at least 2 characters…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            justPicked.current = false; // Re-enable dropdown when user types
          }}
          onFocus={() => hits.length > 0 && setOpen(true)}
        />
        {loading && (
          <span className="input-group-text">
            <span className="spinner-border spinner-border-sm" />
          </span>
        )}
        {value && (
          <button className="btn btn-outline-secondary" type="button" onClick={clear}>
            Clear
          </button>
        )}
      </div>
      {open && hits.length > 0 && (
        <ul className="list-group autocomplete-list position-absolute w-100">
          {hits.map((h) => (
            <li
              key={h.entity}
              className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
              style={{ cursor: "pointer" }}
              onClick={() => pick(h.entity)}
            >
              <span>{h.entity}</span>
              <span className="badge bg-secondary">{h.event_count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}