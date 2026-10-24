import type { Warning } from "../types";

export default function WarningChips({ warnings }: { warnings: Warning[] }) {
  if (warnings.length === 0) {
    return (
      <div className="text-body-secondary small mb-2">No polarization warnings.</div>
    );
  }
  return (
    <div className="d-flex flex-wrap gap-2 mb-2">
      {warnings.map((w) => (
        <span key={w.emotion} className="badge warning-chip">
          ⚠ high {w.emotion} polarization (σ={w.stdev.toFixed(3)})
        </span>
      ))}
    </div>
  );
}