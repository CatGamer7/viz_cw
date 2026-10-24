CREATE TABLE IF NOT EXISTS events (
  event_UID TEXT PRIMARY KEY,
  entities  TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS messages (
  id                 BIGSERIAL PRIMARY KEY,
  event_UID          TEXT NOT NULL,
  message_UID        TEXT NOT NULL UNIQUE,
  publish_timestamp  BIGINT NOT NULL,
  publish_ts         TIMESTAMPTZ NOT NULL,
  very_negative      REAL,
  negative           REAL,
  neutral            REAL,
  positive           REAL,
  very_positive      REAL,
  anger              REAL,
  fear               REAL,
  joy                REAL,
  sadness            REAL,
  channel_UID        TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_event ON messages(event_UID);
CREATE INDEX IF NOT EXISTS idx_messages_ts    ON messages(publish_ts);
