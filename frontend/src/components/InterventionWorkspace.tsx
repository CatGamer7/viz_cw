interface Props {
  eventUID: string;
}

export default function InterventionWorkspace({ eventUID }: Props) {
  return (
    <div className="card p-3 detail-card">
      <h6 className="text-muted mb-3 text-uppercase small fw-bold">
        Widget 5: Intervention Workspace
      </h6>
      <div className="p-4 text-center text-muted border border-secondary border-dashed rounded bg-opacity-10 bg-dark">
        <span className="small">Action matrix & audit log placeholder</span>
      </div>
    </div>
  );
}