"""
Passenger-demand & bus-scheduling model.

This is a productionised version of the RandomForestRegressor logic from
the original notebook: same feature set (hour, day_of_week, route_id,
weather, peak flags) but wrapped so it trains once at startup, caches the
model to disk, and exposes clean predict_schedule()/predict_route_hour()
functions for the API layer.
"""
import math
import os
import pickle

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bus_model.pkl")
BUS_CAPACITY = 30


def _feature_row(hour, day_of_week, route_id, weather):
    return {
        "hour": hour,
        "day_of_week": day_of_week,
        "route_id": route_id,
        "weather": weather,
        "is_morning_peak": int(7 <= hour <= 10),
        "is_evening_peak": int(17 <= hour <= 20),
        "is_night": int(hour >= 22 or hour <= 5),
        "is_office_hour": int(9 <= hour <= 17),
        "is_weekend": int(day_of_week >= 5),
    }


FEATURE_COLUMNS = [
    "hour", "day_of_week", "route_id", "weather",
    "is_morning_peak", "is_evening_peak", "is_night",
    "is_office_hour", "is_weekend",
]


def _synthetic_training_frame(n_routes=5, days=60, seed=42):
    """Builds a synthetic but structurally realistic ridership history,
    same generative shape as the notebook's toy dataset, scaled up so the
    forest has enough signal."""
    rng = np.random.default_rng(seed)
    rows = []
    for day in range(days):
        dow = day % 7
        for route_id in range(1, n_routes + 1):
            weather = int(rng.integers(0, 3))
            for hour in range(24):
                feat = _feature_row(hour, dow, route_id, weather)
                passengers = (
                    5
                    + feat["is_morning_peak"] * 15
                    + feat["is_evening_peak"] * 18
                    + feat["is_office_hour"] * 8
                    - feat["is_night"] * 3
                    - feat["is_weekend"] * 2
                    + route_id * 2
                    - weather * 3
                    + rng.integers(0, 5)
                )
                feat["passengers"] = max(0, int(passengers))
                rows.append(feat)
    return pd.DataFrame(rows)


class BusDemandModel:
    def __init__(self):
        self.metrics = None
        self.model = self._load_or_train()

    def _compute_metrics(self, model):
        df = _synthetic_training_frame()
        X = df[FEATURE_COLUMNS]
        y = df["passengers"]
        _, X_test, _, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        y_pred = model.predict(X_test)
        return {
            "mae": round(float(mean_absolute_error(y_test, y_pred)), 3),
            "r2": round(float(r2_score(y_test, y_pred)), 4),
            "n_estimators": int(getattr(model, "n_estimators", 250)),
            "bus_capacity": BUS_CAPACITY,
            "test_samples": int(len(y_test)),
        }

    def get_metrics(self):
        if self.metrics is None:
            self.metrics = self._compute_metrics(self.model)
        return self.metrics

    def _load_or_train(self):
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, "rb") as f:
                model = pickle.load(f)
                self.metrics = self._compute_metrics(model)
                return model

        df = _synthetic_training_frame()
        X = df[FEATURE_COLUMNS]
        y = df["passengers"]
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        model = RandomForestRegressor(n_estimators=200, random_state=42)
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        self.metrics = {
            "mae": round(float(mean_absolute_error(y_test, y_pred)), 3),
            "r2": round(float(r2_score(y_test, y_pred)), 4),
            "n_estimators": 200,
            "bus_capacity": BUS_CAPACITY,
            "test_samples": int(len(y_test)),
        }

        with open(MODEL_PATH, "wb") as f:
            pickle.dump(model, f)
        return model

    def predict_hour(self, hour, day_of_week, route_id, weather):
        feat = _feature_row(hour, day_of_week, route_id, weather)
        X = pd.DataFrame([feat])[FEATURE_COLUMNS]
        pred = float(self.model.predict(X)[0])
        return max(0, pred)

    def predict_schedule(self, route_id, day_of_week, weather):
        """Returns the 24-hour forecast table: passengers, buses needed,
        headway (minutes), and a peak/normal label."""
        rows = []
        for hour in range(24):
            passengers = self.predict_hour(hour, day_of_week, route_id, weather)
            buses = max(1, math.ceil(passengers / BUS_CAPACITY)) if passengers > 2 else 1
            interval = round(60 / buses, 1)
            rows.append({
                "hour": hour,
                "passengers": round(passengers, 1),
                "buses_required": buses,
                "interval_minutes": interval,
                "smart_interval_minutes": 15 if passengers > 30 else (30 if passengers > 20 else 60),
                "status": "Peak" if passengers > 25 else ("Moderate" if passengers > 15 else "Low"),
            })
        return rows


_model_singleton = None


def get_model():
    global _model_singleton
    if _model_singleton is None:
        _model_singleton = BusDemandModel()
    return _model_singleton
