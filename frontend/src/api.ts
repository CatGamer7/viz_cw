import type {
  AutocompleteHit, DashboardResponse, DetailResponse, Intervention, Meta,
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

export function fetchInterventions(eventUID: string) {
  return json<Intervention[]>(`/api/events/${encodeURIComponent(eventUID)}/interventions`);
}

export function postIntervention(eventUID: string, action: string, note: string | null) {
  return fetch(`/api/events/${encodeURIComponent(eventUID)}/intervene`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, note }),
  }).then((r) => {
    if (!r.ok) throw new Error(`Intervention failed: ${r.status}`);
    return r.json() as Promise<Intervention>;
  });
}