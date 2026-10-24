"""Train LGBM: stdev of 9 features over active 7-day window -> next-day count.
   docker compose run --rm backend python train.py
"""
import os

import joblib
import lightgbm as lgb
import pandas as pd

DATA_DIR = os.environ.get("DATA_DIR", "/data")
OUT = os.environ.get("MODEL_PATH", "/model/model.joblib")

FEATURES = ["very_negative", "negative", "neutral", "positive", "very_positive",
            "anger", "fear", "joy", "sadness"]


def build_samples(msgs: pd.DataFrame) -> pd.DataFrame:
    samples = []
    for event_uid, g in msgs.groupby("event_UID"):
        g = g.sort_values("publish_ts").reset_index(drop=True)
        t_first, t_last = g["publish_ts"].min(), g["publish_ts"].max()
        start = t_first + pd.Timedelta(days=6)
        if start >= t_last:
            continue
        for t in pd.date_range(start=start, end=t_last, periods=5):
            window_start = t.normalize() - pd.Timedelta(days=6)
            w = g[(g["publish_ts"] >= window_start) & (g["publish_ts"] <= t)]
            if len(w) < 3:
                continue
            target_day_start = t.normalize() + pd.Timedelta(days=1)
            target_day_end = target_day_start + pd.Timedelta(days=1)
            if target_day_end > t_last:
                continue
            target = int(((g["publish_ts"] >= target_day_start) &
                          (g["publish_ts"] <  target_day_end)).sum())
            row = {"event_UID": event_uid, "target": target}
            for f in FEATURES:
                row[f] = float(w[f].std(ddof=0)) if len(w) > 1 else 0.0
            samples.append(row)
    return pd.DataFrame(samples)


def main() -> None:
    msgs = pd.read_csv(f"{DATA_DIR}/messages.csv")
    msgs["publish_ts"] = pd.to_datetime(msgs["publish_ts"], utc=True)
    for f in FEATURES:
        msgs[f] = msgs[f].astype(float)

    df = build_samples(msgs)
    print(f"[train] samples={len(df)} events={df['event_UID'].nunique() if len(df) else 0}")
    if len(df) < 10:
        print("[train] too few samples — aborting")
        return

    model = lgb.LGBMRegressor(
        n_estimators=300, learning_rate=0.05, num_leaves=31,
        min_child_samples=5, random_state=42, verbose=-1,
    )
    model.fit(df[FEATURES].values, df["target"].values)
    joblib.dump(model, OUT)
    print(f"[train] wrote {OUT}")


if __name__ == "__main__":
    main()