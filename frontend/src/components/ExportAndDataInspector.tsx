import type { DetailResponse } from "../types";

interface Props {
  detail: DetailResponse;
  eventUID: string;
}

export default function ExportAndDataInspector({ detail, eventUID }: Props) {
  return (
    <div className="card p-3 detail-card">
      <h6 className="text-muted mb-3 text-uppercase small fw-bold">
        Widget 6: Export & Data Inspector
      </h6>
      <div className="p-4 text-center text-muted border border-secondary border-dashed rounded bg-opacity-10 bg-dark">
        <span className="small">PDF/CSV export & raw message preview placeholder</span>
      </div>
    </div>
  );
}