import hashlib
import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta

from fastapi import FastAPI, HTTPException
from psycopg_pool import ConnectionPool

import queries as q
from inference import holder
from windows import (
    EMOTIONS, WARN_THRESHOLD, active_window, bin_plan, ensure_utc, lag_window,
)

pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=1, max_size=8, open=False)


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
    return {"min_ts": lo.isoformat() if lo else None,
            "max_ts": hi.isoformat() if hi else None}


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

    warnings = [
        {"emotion": e, "stdev": feats[e]} for e in EMOTIONS if feats[e] > WARN_THRESHOLD
    ]

    cloud = []
    for ent in entities:
        h = hashlib.md5(ent.encode("utf-8")).digest()
        cloud.append({"name": ent, "weight": (int.from_bytes(h[:4], "big") % 1000) / 1000.0})

    return {
        "bins": bins,
        "prediction": {
            "target_day": target_day.isoformat(),
            "count": pred,
            "model_ok": pred is not None,
        },
        "features": feats,
        "warnings": warnings,
        "entities": cloud,
    }


@app.get("/api/entities/autocomplete")
def autocomplete(now: datetime, q: str):  # noqa: F811 — intentional param name
    q = q.strip()
    if len(q) < 2:
        return []
    start, end = active_window(ensure_utc(now))
    with pool.connection() as conn:
        return queries_autocomplete(conn, start, end, q)


# Small indirection so the endpoint param name `q` doesn't shadow the module import.
from queries import autocomplete_entities as queries_autocomplete  # noqa: E402



@app.post("/api/dev/reload-model")
def reload_model():
    if not os.environ.get("ALLOW_DEV_ENDPOINTS"):
        raise HTTPException(404)
    holder.load()
    return {"ok": holder.ok}