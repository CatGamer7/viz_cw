from datetime import datetime, timedelta, timezone

FEATURES = ["very_negative", "negative", "neutral", "positive", "very_positive",
            "anger", "fear", "joy", "sadness"]
EMOTIONS = ["anger", "fear", "joy", "sadness"]
WARN_THRESHOLD = 0.1
LAG_HOURS = 6


def ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def active_window(now: datetime) -> tuple[datetime, datetime]:
    """[00:00 UTC of (now - 6 days), now]."""
    now = ensure_utc(now)
    start = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=6)
    return start, now


def lag_window(now: datetime) -> tuple[datetime, datetime]:
    return active_window(ensure_utc(now) - timedelta(hours=LAG_HOURS))


def bin_plan(now: datetime) -> list[dict]:
    """7 calendar buckets; last is today, flagged partial with elapsed fraction."""
    now = ensure_utc(now)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    out = []
    for i in range(7):
        day_start = today - timedelta(days=6 - i)
        is_today = i == 6
        frac = (now - day_start).total_seconds() / 86400.0 if is_today else 1.0
        out.append({
            "day_start": day_start,
            "partial": is_today,
            "elapsed_frac": max(0.15, min(1.0, frac)),
        })
    return out