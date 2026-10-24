import os

import joblib
import numpy as np

from windows import FEATURES


class ModelHolder:
    def __init__(self) -> None:
        self.model = None
        self.ok = False

    def load(self) -> None:
        path = os.environ.get("MODEL_PATH", "/model/model.joblib")
        try:
            self.model = joblib.load(path)
            self.ok = True
            print(f"[inference] model loaded: {path}")
        except Exception as e:
            self.model = None
            self.ok = False
            print(f"[inference] model NOT loaded ({path}): {e}")

    def predict(self, feats: dict[str, float]) -> float | None:
        if not self.ok or self.model is None:
            return None
        try:
            X = np.array([[feats.get(f, 0.0) for f in FEATURES]], dtype=float)
            return max(0.0, float(self.model.predict(X)[0]))
        except Exception as e:
            print(f"[inference] predict failed: {e}")
            return None


holder = ModelHolder()