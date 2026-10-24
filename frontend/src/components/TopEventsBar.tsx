import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import type { TopEvent } from "../types";

interface Props {
  events: TopEvent[];
  selected: string | null;
  loading: boolean;
  onSelect: (uid: string | null) => void;
}

export default function TopEventsBar({ events, selected, loading, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const gd = useRef<any>(null);
  const selRef = useRef(selected);
  const onSelRef = useRef(onSelect);

  useEffect(() => { selRef.current = selected; }, [selected]);
  useEffect(() => { onSelRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const el = ref.current!;
    Plotly.newPlot(el, [], {
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor:  "rgba(0,0,0,0)",
      font: { color: "#e6e6e6" },
      margin: { l: 200, r: 20, t: 10, b: 40 },
      height: 560,
      template: "plotly_dark",
      bargap: 0.15,
    }, { displayModeBar: false, responsive: true }).then((g: any) => {
      gd.current = g;
      g.on("plotly_click", (data: any) => {
        const p = data?.points?.[0];
        if (!p) return;
        const uid = String(p.y);
        onSelRef.current(uid === selRef.current ? null : uid);
      });
    });
    return () => {
      if (gd.current) { Plotly.purge(gd.current); gd.current = null; }
    };
  }, []);

  useEffect(() => {
    if (!gd.current) return;
    const reversed = [...events].reverse();
    const colors = reversed.map((e) => e.event_UID === selected ? "#ffb020" : "#4da3ff");
    const traces = [{
      type: "bar",
      orientation: "h",
      x: reversed.map((e) => e.count),
      y: reversed.map((e) => e.event_UID),
      customdata: reversed.map((e) => e.top_entities.join(", ")),
      marker: { color: colors },
      hovertemplate: "<b>%{y}</b><br>%{x} messages<br>%{customdata}<extra></extra>",
    }];
    const layout = {
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor:  "rgba(0,0,0,0)",
      font: { color: "#e6e6e6" },
      margin: { l: 200, r: 20, t: 10, b: 40 },
      height: 560,
      template: "plotly_dark",
      bargap: 0.15,
      xaxis: { title: "messages in window", gridcolor: "rgba(255,255,255,0.06)" },
      yaxis: { automargin: true, tickfont: { size: 11 } },
    };
    Plotly.react(gd.current, traces, layout, { displayModeBar: false, responsive: true });
  }, [events, selected]);

  return (
    <div className="card my-3 p-2 position-relative">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h5 className="mb-0">Top events by traction</h5>
        {loading && <span className="spinner-border spinner-border-sm text-info" />}
      </div>
      <div ref={ref} />
    </div>
  );
}