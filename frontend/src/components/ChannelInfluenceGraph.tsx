import React, { useRef, useEffect } from "react";
import ForceGraph2D from "react-force-graph-2d";
import type { DetailResponse } from "../types";

interface Props {
  detail: DetailResponse;
}

export default function ChannelInfluenceGraph({ detail }: Props) {
  const fgRef = useRef<any>();
  const { nodes, edges } = detail.channel_graph || { nodes: [], edges: [] };

  // Manual zoom and pan, bypassing zoomToFit entirely
  useEffect(() => {
    if (fgRef.current && nodes.length > 0) {
      const timer = setTimeout(() => {
        if (fgRef.current) {
          fgRef.current.zoom(1, 400);
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [nodes, edges]);

  if (nodes.length === 0) {
    return (
      <div className="card p-3 detail-card h-100 d-flex flex-column">
        <h6 className="text-muted mb-3 text-uppercase small fw-bold">
          Channel Influence Graph
        </h6>
        <div className="flex-grow-1 d-flex align-items-center justify-content-center text-muted border border-secondary border-dashed rounded bg-opacity-10 bg-dark">
          <span className="small">No channel data available for this event.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-3 detail-card h-100 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="text-muted mb-0 text-uppercase small fw-bold">
          Channel Influence Graph
        </h6>
        <span className="badge bg-secondary small">
          {nodes.length} Channels • {edges.length} Links
        </span>
      </div>
      
      <div 
        className="border border-secondary border-dashed rounded bg-opacity-10 bg-dark flex-grow-1" 
        style={{ height: "320px", width: "100%", borderRadius: "0.375rem", overflow: "hidden", position: "relative" }}
      >
        <ForceGraph2D
          ref={fgRef}
          graphData={{ nodes, links: edges }}
          nodeLabel="label"
          nodeColor={() => "#ffb020"}
          nodeRelSize={6}
          linkColor={() => "rgba(77, 163, 255, 0.6)"}
          linkDirectionalParticles={2}
          linkDirectionalParticleSpeed={0.005}
          backgroundColor="transparent"
          linkLineDash={(link: any) => (link.dashed ? [5, 5] : undefined)}
        />
      </div>
      
      <div className="mt-2 small text-muted d-flex flex-wrap gap-3">
        <span><span className="badge bg-warning text-dark me-1" style={{fontSize: '0.6rem'}}>●</span> Channel</span>
        <span><span style={{ borderBottom: "2px solid rgba(77, 163, 255, 0.6)", display: 'inline-block', width: '15px', marginRight: '4px' }}></span>Direct Influence</span>
        <span><span style={{ borderBottom: "2px dashed rgba(77, 163, 255, 0.6)", display: 'inline-block', width: '15px', marginRight: '4px' }}></span>Mention</span>
      </div>
    </div>
  );
}