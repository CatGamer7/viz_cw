export interface Counter { current: number; lag_6h: number; delta: number; }
export interface Counters { events: Counter; messages: Counter; entities: Counter; }
export interface TopEvent {
  event_UID: string; count: number; last_message_ts: string; top_entities: string[];
}
export interface DashboardResponse { counters: Counters; top_events: TopEvent[]; }
export interface Bin {
  day_start: string; count: number; partial: boolean; elapsed_frac: number;
}
export interface Prediction { target_day: string; count: number | null; model_ok: boolean; }
export interface Warning { emotion: string; stdev: number; }
export interface WordEntity { name: string; weight: number; }

export interface GraphNode { id: string; label: string; val: number; }
export interface GraphEdge { source: string; target: string; value: number; dashed?: boolean; }
export interface ChannelGraph { nodes: GraphNode[]; edges: GraphEdge[]; }

export interface Intervention {
  id: string; action: string; note?: string; timestamp: string; moderator: string;
}

export interface Message {
  message_UID: string;
  channel_UID: string;
  publish_ts: string;
  sentiment: Record<string, number>;
  emotions: Record<string, number>;
}

export interface DetailResponse {
  bins: Bin[];
  prediction: Prediction;
  features: Record<string, number>;
  warnings: Warning[];
  entities: WordEntity[];
  channel_graph: ChannelGraph;
  messages: Message[];
}

export interface AutocompleteHit { entity: string; event_count: number; }
export interface Meta { min_ts: string | null; max_ts: string | null; }