import type {
  AutocompleteHit, DashboardResponse, DetailResponse, Meta,
} from "./types";

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} -> ${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
}

export const fetchMeta = () => json<Meta>("/api/meta");

export function fetchDashboard(now: string, entity: string | null) {
  const p = new URLSearchParams({ now });
  if (entity) p.set("entity", entity);
  return json<DashboardResponse>(`/api/dashboard?${p}`);
}

export function fetchDetail(eventUID: string, now: string) {
  const p = new URLSearchParams({ now });
  return json<DetailResponse>(`/api/events/${encodeURIComponent(eventUID)}/detail?${p}`);
}

export function fetchAutocomplete(now: string, q: string) {
  const p = new URLSearchParams({ now, q });
  return json<AutocompleteHit[]>(`/api/entities/autocomplete?${p}`);
}