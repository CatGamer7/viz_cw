import type { DetailResponse } from "../types";
import WarningChips from "./WarningChips";
import DynamicsChart from "./DynamicsChart";
import EntityCloud from "./EntityCloud";
import ChannelInfluenceGraph from "./ChannelInfluenceGraph";
import InterventionWorkspace from "./InterventionWorkspace";
import ExportAndDataInspector from "./ExportAndDataInspector";

interface Props {
  eventUID: string;
  detail: DetailResponse | null;
  loading: boolean;
  onClear: () => void;
  now: Date;
}

export default function EventDetail({ eventUID, detail, loading, onClear, now }: Props) {
  if (loading) {
    return (
      <div className="card my-3 p-5 text-center text-muted detail-card">
        <span className="spinner-border spinner-border-sm text-warning me-2" />
        Loading event intelligence...
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="card my-3 p-5 text-center text-danger detail-card">
        <p className="mb-2">Failed to load event details.</p>
        <button className="btn btn-sm btn-outline-danger" onClick={onClear}>
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="drilldown-grid">
      <div className="drilldown-header d-flex justify-content-between align-items-center mb-2 px-1">
        <h5 className="mb-0 text-warning">
          <span className="badge bg-warning text-dark me-2">DRILL-DOWN</span>
          {eventUID}
        </h5>
        <button className="btn btn-sm btn-outline-secondary" onClick={onClear} title="Close details">
          ✕ Close
        </button>
      </div>

      <div className="drilldown-widgets">
        {/* Top-Left: Widget 3 (Dynamics, Warnings, Cloud) */}
        <div className="widget-cell">
          <div className="card p-3 detail-card h-100">
            <WarningChips warnings={detail.warnings} />
            <DynamicsChart bins={detail.bins} prediction={detail.prediction} />
            <EntityCloud entities={detail.entities} />
          </div>
        </div>

        {/* Top-Right: Widget 4 (Channel Influence Graph) */}
        <div className="widget-cell">
          <ChannelInfluenceGraph detail={detail} />
        </div>

        {/* Bottom-Left: Widget 5 (Intervention Workspace) */}
        <div className="widget-cell">
          <InterventionWorkspace eventUID={eventUID} />
        </div>

        {/* Bottom-Right: Widget 6 (Export & Data Inspector) */}
        <div className="widget-cell">
          <ExportAndDataInspector detail={detail} eventUID={eventUID} now={now} />
        </div>
      </div>
    </div>
  );
}