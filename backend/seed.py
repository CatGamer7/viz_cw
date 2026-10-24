"""Idempotent seed: truncate + load from /data CSVs. Run via:
   docker compose run --rm backend python seed.py
"""
import ast
import os

import pandas as pd
import psycopg

DATABASE_URL = os.environ["DATABASE_URL"]
DATA_DIR = "/data"
SCHEMA = os.path.join(os.path.dirname(__file__), "schema.sql")

NUMERIC = ["very_negative", "negative", "neutral", "positive", "very_positive",
           "anger", "fear", "joy", "sadness"]


def main() -> None:
    events = pd.read_csv(f"{DATA_DIR}/events.csv")
    events["entities"] = events["entities"].apply(
        lambda x: list(ast.literal_eval(x)) if isinstance(x, str) else []
    )

    msgs = pd.read_csv(f"{DATA_DIR}/messages.csv")
    msgs["publish_ts"] = pd.to_datetime(msgs["publish_ts"], utc=True)
    for c in NUMERIC:
        msgs[c] = msgs[c].astype(float)

    with psycopg.connect(DATABASE_URL) as conn, conn.cursor() as cur:
        with open(SCHEMA) as f:
            cur.execute(f.read())
        cur.execute("TRUNCATE messages, events")

        for _, r in events.iterrows():
            cur.execute(
                "INSERT INTO events (event_UID, entities) VALUES (%s, %s)",
                (r["event_UID"], list(r["entities"])),
            )

        copy_sql = """
            COPY messages (event_UID, message_UID, publish_timestamp, publish_ts,
                           very_negative, negative, neutral, positive, very_positive,
                           anger, fear, joy, sadness, channel_UID)
            FROM STDIN
        """
        with cur.copy(copy_sql) as cp:
            for _, r in msgs.iterrows():
                channel = r.get("channel_UID")
                channel = None if pd.isna(channel) else str(channel)
                cp.write_row((
                    r["event_UID"], r["message_UID"], int(r["publish_timestamp"]),
                    r["publish_ts"].to_pydatetime(),
                    *(float(r[c]) for c in NUMERIC),
                    channel,
                ))
        conn.commit()

    print(f"Seeded {len(events)} events, {len(msgs)} messages")


if __name__ == "__main__":
    main()