import { useState } from "react";
import type { DetailResponse } from "../types";

interface Props {
  detail: DetailResponse;
  eventUID: string;
  now: Date; // <--- ADDED
}

export default function ExportAndDataInspector({ detail, eventUID, now }: Props) {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(detail, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const getTopEmotion = (emotions: Record<string, number>) => {
    return Object.entries(emotions).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour12: false, timeZone: "UTC" });
  };

  return (
    <div className="card p-3 detail-card h-100 d-flex flex-column">
      <h6 className="text-muted mb-3 text-uppercase small fw-bold">
        Export & Data Inspector
      </h6>

      {/* Export Actions */}
      <div className="row g-2 mb-3">
        <div className="col-4">
          <a
            // FIX: Use the mock 'now' prop instead of new Date()
            href={`/api/events/${encodeURIComponent(eventUID)}/export_csv?now=${now.toISOString()}`}
            className="btn btn-sm btn-outline-success w-100" // Changed to info (bright blue)
            download
          >
            Download CSV
          </a>
        </div>
        <div className="col-4">
          <button 
            className="btn btn-sm btn-outline-warning w-100" // Changed to warning (bright yellow)
            onClick={handleCopyJSON}
          >
            {copySuccess ? "Copied!" : "Copy JSON"}
          </button>
        </div>
        <div className="col-4">
          <button 
            className="btn btn-sm btn-outline-info w-100" // Changed to success (bright green)
            onClick={handlePrint}
          >
            Print / PDF
          </button>
        </div>
      </div>

      {/* Data Inspector Table */}
      <h6 className="text-muted mb-2 text-uppercase small fw-bold">Recent Messages ({detail.messages.length})</h6>
      <div className="table-responsive flex-grow-1" style={{ maxHeight: "250px", overflowY: "auto" }}>
        <table className="table table-dark table-sm table-striped mb-0 small">
          <thead className="sticky-top bg-dark">
            <tr>
              <th>Channel</th>
              <th>Time (UTC)</th>
              <th>Top Emotion</th>
            </tr>
          </thead>
          <tbody>
            {detail.messages.length === 0 ? (
              <tr><td colSpan={3} className="text-center text-muted">No messages found.</td></tr>
            ) : (
              detail.messages.map((msg) => {
                const topEmo = getTopEmotion(msg.emotions);
                return (
                  <tr key={msg.message_UID}>
                    <td className="text-truncate" style={{ maxWidth: "120px" }} title={msg.channel_UID}>
                      {msg.channel_UID}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatTime(msg.publish_ts)}</td>
                    <td>
                      <span className={`badge bg-${topEmo === 'joy' ? 'success' : topEmo === 'anger' ? 'danger' : topEmo === 'fear' ? 'warning' : 'secondary'} bg-opacity-25 text-${topEmo === 'joy' ? 'success' : topEmo === 'anger' ? 'danger' : topEmo === 'fear' ? 'warning' : 'light'}`}>
                        {topEmo}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}