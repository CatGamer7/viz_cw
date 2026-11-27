import { useEffect, useRef, useState } from "react";
import { fetchDashboard, fetchDetail, fetchMeta } from "./api";
import type { DashboardResponse, DetailResponse } from "./types";
import ClockBar from "./components/ClockBar";
import CountersRow from "./components/CountersRow";
import EntitySearch from "./components/EntitySearch";
import TopEventsBar from "./components/TopEventsBar";
import EventDetail from "./components/EventDetail";

export default function App() {
  const [now, setNow] = useState<Date | null>(null);
  const [bounds, setBounds] = useState<{ min: Date | null; max: Date | null }>({
    min: null, max: null,
  });
  const [entity, setEntity] = useState<string | null>(null);
  const [selectedUID, setSelectedUID] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dashReq = useRef(0);
  const detailReq = useRef(0);

  // Bootstrap: load time bounds, start at data max so first screen isn't empty.
  useEffect(() => {
    fetchMeta()
      .then((m) => {
        setBounds({
          min: m.min_ts ? new Date(m.min_ts) : null,
          max: m.max_ts ? new Date(m.max_ts) : null,
        });
        setNow(m.max_ts ? new Date(m.max_ts) : new Date());
      })
      .catch((e) => setError(String(e)));
  }, []);

  // Dashboard fetch.
  useEffect(() => {
    if (!now) return;
    const id = ++dashReq.current;
    setDashLoading(true);
    fetchDashboard(now.toISOString(), entity)
      .then((d) => {
        if (id !== dashReq.current) return;
        setDashboard(d);
        if (selectedUID && !d.top_events.some((e) => e.event_UID === selectedUID)) {
          setSelectedUID(null);
        }
        setError(null);
      })
      .catch((e) => { if (id === dashReq.current) setError(String(e)); })
      .finally(() => { if (id === dashReq.current) setDashLoading(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, entity]);

  // Detail fetch.
  useEffect(() => {
    if (!now || !selectedUID) { setDetail(null); return; }
    const id = ++detailReq.current;
    setDetailLoading(true);
    fetchDetail(selectedUID, now.toISOString())
      .then((d) => { if (id === detailReq.current) setDetail(d); })
      .catch((e) => { if (id === detailReq.current) setError(String(e)); })
      .finally(() => { if (id === detailReq.current) setDetailLoading(false); });
  }, [now, selectedUID]);

  if (!now) {
    return (
      <div className="d-flex vh-100 align-items-center justify-content-center">
        <span className="spinner-border text-warning" />
      </div>
    );
  }

  const rootClassName = selectedUID 
    ? "container-fluid py-3 app-root drill-down-active" 
    : "container-fluid py-3 app-root";

  return (
    <div className={rootClassName}>
      <ClockBar now={now} bounds={bounds} onCommit={setNow} />
      {error && <div className="alert alert-danger py-1 my-2 small">{error}</div>}
      {dashboard && <CountersRow counters={dashboard.counters} />}
      <EntitySearch now={now} value={entity} onChange={setEntity} />
      {dashboard && (
        <TopEventsBar
          events={dashboard.top_events}
          selected={selectedUID}
          loading={dashLoading}
          onSelect={setSelectedUID}
        />
      )}
      {selectedUID && (
        <EventDetail 
          eventUID={selectedUID} 
          detail={detail} 
          loading={detailLoading} 
          onClear={() => setSelectedUID(null)} 
        />
      )}
    </div>
  );
}