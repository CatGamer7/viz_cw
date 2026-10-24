import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import type { Bin, Prediction } from "../types";

interface Props { bins: Bin[]; prediction: Prediction; }

export default function DynamicsChart({ bins, prediction }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const gd = useRef<any>(null);

  useEffect(() => {
    Plotly.newPlot(ref.current!, [], {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      font: { color: "#e6e6e6" }, template: "plotly_dark",
      margin: { l: 40, r: 20, t: 30, b: 40 }, height: 280, bargap: 0.2,
    }, { displayModeBar: false, responsive: true }).then((g: any) => { gd.current = g; });
    return () => { if (gd.current) { Plotly.purge(gd.current); gd.current = null; } };
  }, []);

  useEffect(() => {
    if (!gd.current) return;
    
    // Format the dates nicely for the labels
    const formatDate = (iso: string) => {
      const d = new Date(iso);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    };

    const xLabels = bins.map((b) => formatDate(b.day_start));
    const hasPred = prediction.model_ok && prediction.count !== null;
    if (hasPred) {
      // Append "(pred)" to the formatted date
      xLabels.push(`${formatDate(prediction.target_day)} (pred)`);
    }

    const counts = bins.map((b) => b.count);
    const colors = bins.map((b) => b.partial ? "rgba(77,163,255,0.9)" : "#4da3ff");
    const opacities = bins.map((b) => b.partial ? b.elapsed_frac : 1);

    const traces: any[] = [{
      type: "bar",
      x: xLabels.slice(0, bins.length),
      y: counts,
      marker: {
        color: colors,
        opacity: opacities,
        pattern: bins.map((b) => b.partial
          ? { shape: "/", fgcolor: "rgba(255,255,255,0.25)", size: 6, solidity: 0.4 }
          : { shape: "" }),
      },
      hovertemplate: "%{x}<br>%{y} messages<extra></extra>",
    }];

    if (hasPred) {
      // Enforce a minimum visual height so a prediction of 0 is still visible
      const visualHeight = Math.max(0.5, prediction.count!);
      
      traces.push({
        type: "bar",
        x: [xLabels[xLabels.length - 1]],
        y: [visualHeight],
        customdata: [prediction.count],
        text: [String(prediction.count)],
        textposition: "outside",
        textfont: { color: "#ffb020", size: 12, weight: "bold" },
        marker: {
          color: "rgba(255,176,32,0.15)",
          line: { color: "#ffb020", width: 2, dash: "dot" },
          pattern: { shape: "/", fgcolor: "rgba(255,176,32,0.6)", size: 6, solidity: 0.6 },
        },
        hovertemplate: "Prediction<br>%{customdata} messages<extra></extra>",
      });
    }

    const layout = {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      font: { color: "#e6e6e6" }, template: "plotly_dark",
      margin: { l: 40, r: 20, t: 30, b: 40 }, height: 280, bargap: 0.2, 
      yaxis: { title: "messages", gridcolor: "rgba(255,255,255,0.06)", rangemode: "tozero" },
      xaxis: { 
        type: "category", // <--- FORCES PLOTLY TO READ LABELS AS PLAIN STRINGS
        gridcolor: "rgba(255,255,255,0.06)" 
      },
      showlegend: false,
    };
    
    Plotly.react(gd.current, traces, layout, { displayModeBar: false, responsive: true });
  }, [bins, prediction]);

  return <div ref={ref} className="my-2" />;
}