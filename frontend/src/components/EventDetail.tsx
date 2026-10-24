import type { DetailResponse } from "../types";
import WarningChips from "./WarningChips";
import DynamicsChart from "./DynamicsChart";
import EntityCloud from "./EntityCloud";

interface Props {
  eventUID: string;
  detail: DetailResponse | null;
  loading: boolean;
}

export default function EventDetail({ eventUID, detail, loading }: Props) {
  return (
    <div className="card my-3 p-3 detail-card">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h5 className="mb-0">
          Event: <span className="text-warning">{eventUID}</span>
        </h5>
        {loading && <span className="spinner-border spinner-border-sm text-warning" />}
      </div>
      {detail && (
        <>
          <WarningChips warnings={detail.warnings} />
          <DynamicsChart bins={detail.bins} prediction={detail.prediction} />
          <EntityCloud entities={detail.entities} />
        </>
      )}
    </div>
  );
}