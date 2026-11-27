from datetime import datetime
from typing import Optional
from windows import FEATURES

def counter_block(conn, start: datetime, end: datetime) -> dict:
    with conn.cursor() as cur:
        cur.execute(
            """
            WITH active AS (
                SELECT DISTINCT event_UID FROM messages
                WHERE publish_ts >= %s AND publish_ts <= %s
            )
            SELECT
                (SELECT COUNT(*) FROM messages WHERE publish_ts >= %s AND publish_ts <= %s),
                (SELECT COUNT(*) FROM active),
                (SELECT COUNT(DISTINCT ent) FROM (
                    SELECT unnest(ev.entities) AS ent
                    FROM events ev
                    WHERE ev.event_UID IN (SELECT event_UID FROM active)
                ) t)
            """,
            (start, end, start, end),
        )
        msgs, evs, ents = cur.fetchone()
        return {"messages": int(msgs or 0), "events": int(evs or 0), "entities": int(ents or 0)}

def top_events(conn, start: datetime, end: datetime, entity: Optional[str] = None) -> list:
    entity_clause = "AND %s = ANY(e.entities)" if entity else ""
    params = [start, end] + ([entity] if entity else [])
    sql = f"""
    WITH active AS (
        SELECT event_UID, COUNT(*) AS cnt, MAX(publish_ts) AS last_ts
        FROM messages
        WHERE publish_ts >= %s AND publish_ts <= %s
        GROUP BY event_UID
    )
    SELECT a.event_UID, a.cnt, a.last_ts, e.entities
    FROM active a
    JOIN events e ON e.event_UID = a.event_UID
    WHERE 1=1 {entity_clause}
    ORDER BY a.cnt DESC, a.last_ts DESC, a.event_UID ASC
    LIMIT 20
    """
    with conn.cursor() as cur:
        cur.execute(sql, params)
        rows = cur.fetchall()
        return [
            {
                "event_UID": r[0],
                "count": int(r[1]),
                "last_message_ts": r[2].isoformat(),
                "top_entities": list(r[3] or [])[:3],
            }
            for r in rows
        ]

def event_day_counts(conn, event_uid: str, start: datetime, end: datetime) -> dict[str, int]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT (publish_ts AT TIME ZONE 'UTC')::date AS day, COUNT(*)
            FROM messages
            WHERE event_UID = %s AND publish_ts >= %s AND publish_ts <= %s
            GROUP BY day
            """,
            (event_uid, start, end),
        )
        return {r[0].isoformat(): int(r[1]) for r in cur.fetchall()}

def event_features(conn, event_uid: str, start: datetime, end: datetime) -> dict[str, float]:
    cols = ", ".join(f"COALESCE(STDDEV_POP({f}), 0)" for f in FEATURES)
    with conn.cursor() as cur:
        cur.execute(
            f"""SELECT {cols} FROM messages
            WHERE event_UID = %s AND publish_ts >= %s AND publish_ts <= %s""",
            (event_uid, start, end),
        )
        row = cur.fetchone()
        return {k: float(v) for k, v in zip(FEATURES, row)}

def event_entities(conn, event_uid: str) -> list[str]:
    with conn.cursor() as cur:
        cur.execute("SELECT entities FROM events WHERE event_UID = %s", (event_uid,))
        row = cur.fetchone()
        return list(row[0]) if row and row[0] else []

def event_channel_graph(conn, event_uid: str) -> list[dict]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT channel_UID, MIN(publish_ts) as first_ts
            FROM messages
            WHERE event_UID = %s AND channel_UID IS NOT NULL
            GROUP BY channel_UID
            ORDER BY first_ts ASC
            """,
            (event_uid,),
        )
        return [{"channel": r[0], "first_ts": r[1].isoformat()} for r in cur.fetchall()]

def event_messages(conn, event_uid: str, start: datetime, end: datetime, limit: int = 10) -> list[dict]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT message_UID, channel_UID, publish_ts, 
                   very_negative, negative, neutral, positive, very_positive, 
                   anger, fear, joy, sadness
            FROM messages
            WHERE event_UID = %s AND publish_ts >= %s AND publish_ts <= %s
            ORDER BY publish_ts DESC
            LIMIT %s
            """,
            (event_uid, start, end, limit),
        )
        return [
            {
                "message_UID": r[0],
                "channel_UID": r[1],
                "publish_ts": r[2].isoformat(),
                "sentiment": {"very_negative": r[3], "negative": r[4], "neutral": r[5], "positive": r[6], "very_positive": r[7]},
                "emotions": {"anger": r[8], "fear": r[9], "joy": r[10], "sadness": r[11]}
            }
            for r in cur.fetchall()
        ]

def autocomplete_entities(conn, start: datetime, end: datetime, q: str) -> list[dict]:
    with conn.cursor() as cur:
        cur.execute(
            """
            WITH active AS (
                SELECT DISTINCT event_UID FROM messages
                WHERE publish_ts >= %s AND publish_ts <= %s
            ), counts AS (
                SELECT ent, COUNT(DISTINCT e.event_UID) AS event_count
                FROM events e, unnest(e.entities) AS ent
                WHERE e.event_UID IN (SELECT event_UID FROM active)
                AND LOWER(ent) LIKE %s
                GROUP BY ent
            )
            SELECT ent, event_count FROM counts
            ORDER BY event_count DESC, ent ASC
            LIMIT 10
            """,
            (start, end, f"%{q.lower()}%"),
        )
        return [{"entity": r[0], "event_count": int(r[1])} for r in cur.fetchall()]