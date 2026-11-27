import { useEffect, useState } from "react";
import { fetchInterventions, postIntervention } from "../api";
import type { Intervention } from "../types";

interface Props {
  eventUID: string;
}

const ACTIONS = [
  { id: "MONITORED", label: "Monitored", color: "info" },
  { id: "LIMITED", label: "Limited", color: "warning" },
  { id: "ESCALATED", label: "Escalated", color: "danger" },
  { id: "RESOLVED", label: "Resolved", color: "success" },
];

export default function InterventionWorkspace({ eventUID }: Props) {
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch existing interventions when the event changes
  useEffect(() => {
    setInterventions([]);
    setNote("");
    setError(null);
    fetchInterventions(eventUID)
      .then(setInterventions)
      .catch((e) => setError(String(e)));
  }, [eventUID]);

  const currentStatus = interventions.length > 0 ? interventions[interventions.length - 1].action : "UNREVIEWED";

  const handleAction = async (action: string) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const newEntry = await postIntervention(eventUID, action, note.trim() || null);
      setInterventions((prev) => [...prev, newEntry]);
      setNote(""); // Clear note after action
    } catch (e) {
      setError(String(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour12: false, timeZone: "UTC" });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "MONITORED": return "info";
      case "LIMITED": return "warning";
      case "ESCALATED": return "danger";
      case "RESOLVED": return "success";
      default: return "secondary";
    }
  };

  return (
    <div className="card p-3 detail-card h-100 d-flex flex-column">
      <h6 className="text-muted mb-3 text-uppercase small fw-bold">
        Intervention Workspace
      </h6>

      {/* Current Status Badge */}
      <div className="text-center mb-3">
        <span className={`badge bg-${getStatusColor(currentStatus)} fs-6 px-3 py-2`}>
          {currentStatus}
        </span>
      </div>

      {/* Action Matrix */}
      <div className="row g-2 mb-3">
        {ACTIONS.map((act) => (
          <div key={act.id} className="col-6">
            <button
              className={`btn btn-sm btn-outline-${act.color} w-100`}
              onClick={() => handleAction(act.id)}
              disabled={isSubmitting}
            >
              {act.label}
            </button>
          </div>
        ))}
      </div>

      {/* Moderator Notes */}
      <div className="mb-3">
        <label className="form-label small text-muted mb-1">Shift Notes</label>
        <textarea
          className="form-control form-control-sm bg-dark text-light border-secondary"
          rows={2}
          placeholder="Add context for the next shift..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={isSubmitting}
        />
      </div>

      {error && <div className="alert alert-danger py-1 small mb-2">{error}</div>}

      {/* Audit Log */}
      <div className="mt-auto">
        <h6 className="text-muted mb-2 text-uppercase small fw-bold">Audit Log</h6>
        <div className="list-group list-group-flush small" style={{ maxHeight: "150px", overflowY: "auto" }}>
          {interventions.length === 0 ? (
            <div className="list-group-item bg-transparent text-muted border-0">No actions taken yet.</div>
          ) : (
            [...interventions].reverse().map((log) => (
              <div key={log.id} className="list-group-item bg-transparent text-light border-secondary py-1 px-0">
                <div className="d-flex justify-content-between">
                  <span className={`fw-bold text-${getStatusColor(log.action)}`}>{log.action}</span>
                  <span className="text-muted" style={{ fontSize: "0.75rem" }}>{formatTime(log.timestamp)} UTC</span>
                </div>
                {log.note && <div className="text-muted fst-italic mt-1" style={{ fontSize: "0.8rem" }}>{log.note}</div>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}