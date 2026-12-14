import csv
import hashlib
import io
import os
import random
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from psycopg_pool import ConnectionPool
import queries as q
from queries import autocomplete_entities  # Direct import to avoid shadowing the 'q' parameter
from inference import holder
from windows import (
    EMOTIONS, WARN_THRESHOLD, active_window, bin_plan, ensure_utc, lag_window,
)

pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=1, max_size=8, open=False)

interventions_store: dict[str, list[dict]] = {}

class InterventionRequest(BaseModel):
    action: str
    note: str | None = None

@asynccontextmanager
async def lifespan(_app: FastAPI):
    pool.open()
    pool.wait()
    holder.load()
    yield
    pool.close()

app = FastAPI(lifespan=lifespan)

@app.get("/api/meta")
def meta():
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT MIN(publish_ts), MAX(publish_ts) FROM messages")
        lo, hi = cur.fetchone()
        return {"min_ts": lo.isoformat() if lo else None, "max_ts": hi.isoformat() if hi else None}

@app.get("/api/dashboard")
def dashboard(now: datetime, entity: str | None = None):
    now = ensure_utc(now)
    start, end = active_window(now)
    lag_start, lag_end = lag_window(now)
    with pool.connection() as conn:
        cur_s = q.counter_block(conn, start, end)
        lag_s = q.counter_block(conn, lag_start, lag_end)
        tops = q.top_events(conn, start, end, entity)
        counters = {
            k: {"current": cur_s[k], "lag_6h": lag_s[k], "delta": cur_s[k] - lag_s[k]}
            for k in cur_s
        }
        return {"counters": counters, "top_events": tops}

@app.get("/api/events/{event_uid}/detail")
def event_detail(event_uid: str, now: datetime):
    now = ensure_utc(now)
    start, end = active_window(now)
    with pool.connection() as conn:
        day_counts = q.event_day_counts(conn, event_uid, start, end)
        feats = q.event_features(conn, event_uid, start, end)
        entities = q.event_entities(conn, event_uid)
        if not entities:
            raise HTTPException(404, f"event not found: {event_uid}")
        
        channel_data = q.event_channel_graph(conn, event_uid)
        channels = [c["channel"] for c in channel_data]
        nodes = [{"id": ch, "label": ch, "val": 1} for ch in channels]
        edges = []
        for i in range(len(channels) - 1):
            if random.random() > 0.2:
                edges.append({"source": channels[i], "target": channels[i+1], "value": 1})
            if i + 2 < len(channels) and random.random() < 0.15:
                edges.append({"source": channels[i], "target": channels[i+2], "value": 1, "dashed": True})
        channel_graph = {"nodes": nodes, "edges": edges}

        bins = []
        for b in bin_plan(now):
            key = b["day_start"].isoformat()[:10]
            bins.append({
                "day_start": b["day_start"].isoformat(),
                "partial": b["partial"],
                "elapsed_frac": b["elapsed_frac"],
                "count": day_counts.get(key, 0),
            })
        
        pred_raw = holder.predict(feats)
        pred = int(max(0, round(pred_raw))) if pred_raw is not None else None
        target_day = now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
        
        warnings = [{"emotion": e, "stdev": feats[e]} for e in EMOTIONS if feats[e] > WARN_THRESHOLD]
        
        cloud = []
        for ent in entities:
            h = hashlib.md5(ent.encode("utf-8")).digest()
            cloud.append({"name": ent, "weight": (int.from_bytes(h[:4], "big") % 1000) / 1000.0})

        messages = q.event_messages(conn, event_uid, start, end, limit=10)
            
        return {
            "bins": bins,
            "prediction": {"target_day": target_day.isoformat(), "count": pred, "model_ok": pred is not None},
            "features": feats,
            "warnings": warnings,
            "entities": cloud,
            "channel_graph": channel_graph,
            "messages": messages,
        }

@app.get("/api/entities/autocomplete")
def autocomplete(now: datetime, q: str):  # Parameter is 'q' to match frontend api.ts
    q = q.strip()
    if len(q) < 2:
        return []
    start, end = active_window(ensure_utc(now))
    with pool.connection() as conn:
        # Use the directly imported function to avoid shadowing
        return autocomplete_entities(conn, start, end, q)

@app.get("/api/events/{event_uid}/interventions")
def get_interventions(event_uid: str):
    return interventions_store.get(event_uid, [])

@app.post("/api/events/{event_uid}/intervene")
def log_intervention(event_uid: str, req: InterventionRequest):
    if event_uid not in interventions_store:
        interventions_store[event_uid] = []
    entry = {
        "id": str(uuid.uuid4()), "action": req.action, "note": req.note,
        "timestamp": datetime.now(timezone.utc).isoformat(), "moderator": "Mod_Anon"
    }
    interventions_store[event_uid].append(entry)
    return entry

@app.get("/api/events/{event_uid}/export_csv")
def export_csv(event_uid: str, now: datetime):
    now = ensure_utc(now)
    start, end = active_window(now)
    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT message_UID, channel_UID, publish_ts, 
                       very_negative, negative, neutral, positive, very_positive, 
                       anger, fear, joy, sadness
                FROM messages
                WHERE event_UID = %s AND publish_ts >= %s AND publish_ts <= %s
                ORDER BY publish_ts DESC
                """,
                (event_uid, start, end),
            )
            rows = cur.fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["message_UID", "channel_UID", "publish_ts", "very_negative", "negative", "neutral", "positive", "very_positive", "anger", "fear", "joy", "sadness"])
    for r in rows:
        writer.writerow([r[0], r[1], r[2].isoformat(), r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11]])

    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename={event_uid}_messages.csv"
    return response

@app.post("/api/dev/reload-model")
def reload_model():
    if not os.environ.get("ALLOW_DEV_ENDPOINTS"):
        raise HTTPException(404)
    holder.load()
    return {"ok": holder.ok}