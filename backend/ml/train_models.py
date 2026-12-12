"""
PLOS — ML Model Training Script
Trains: Delivery Delay (XGBoost + RF), Fuel (XGBoost Regressor),
        Fleet Maintenance (Random Forest), Demand Forecast (Prophet)

Run: python ml/train_models.py
"""

import numpy as np
import pandas as pd
import pickle
import os
import json
from datetime import datetime, timedelta

print("=" * 60)
print("PLOS — Machine Learning Model Training Pipeline")
print("=" * 60)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "saved_models")
os.makedirs(MODEL_DIR, exist_ok=True)


# ══════════════════════════════════════════════════════════════
# 1. DELIVERY DELAY PREDICTION (XGBoost + Random Forest)
# ══════════════════════════════════════════════════════════════
print("\n[1/4] Training Delivery Delay Prediction Model...")

np.random.seed(42)
N = 50_000  # training samples

WEATHER_MAP = {"clear": 0, "cloudy": 1, "rain": 2, "heavy_rain": 3, "snow": 4, "storm": 5}
TRAFFIC_MAP = {"low": 0, "moderate": 1, "high": 2, "severe": 3}
VEHICLE_MAP = {"light_van": 0, "medium_truck": 1, "heavy_truck": 2, "refrigerated": 3}

distances       = np.random.uniform(50, 5000, N)
weather_vals    = np.random.choice([0, 1, 2, 3, 4, 5], N, p=[0.40, 0.25, 0.18, 0.08, 0.06, 0.03])
traffic_vals    = np.random.choice([0, 1, 2, 3], N, p=[0.20, 0.45, 0.25, 0.10])
vehicle_vals    = np.random.choice([0, 1, 2, 3], N, p=[0.30, 0.35, 0.25, 0.10])
driver_exp      = np.random.uniform(0, 35, N)
weights         = np.random.uniform(50, 25000, N)
departure_hours = np.random.randint(0, 24, N)

# Derived features
weight_per_km   = weights / np.maximum(distances, 1)
is_rush_hour    = ((departure_hours >= 7) & (departure_hours <= 9) |
                   (departure_hours >= 16) & (departure_hours <= 20)).astype(int)
risk_index      = weather_vals * 0.3 + traffic_vals * 0.4 + weight_per_km * 0.001

X_delay = np.column_stack([
    distances, weather_vals, traffic_vals, vehicle_vals,
    driver_exp, weights, departure_hours,
    weight_per_km, is_rush_hour, risk_index,
])

# Label generation (realistic delay probability)
delay_prob = (
    0.05
    + weather_vals * 0.045
    + traffic_vals * 0.08
    + np.clip(distances / 10000, 0, 0.15)
    + np.clip(weights / 100000, 0, 0.08)
    - driver_exp * 0.005
    + is_rush_hour * 0.04
    + np.random.normal(0, 0.05, N)
)
y_delay = (delay_prob > 0.30).astype(int)
print(f"   Dataset: {N:,} samples | Delay rate: {y_delay.mean():.1%}")

try:
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.preprocessing import StandardScaler
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import accuracy_score, classification_report
    import xgboost as xgb

    X_tr, X_te, y_tr, y_te = train_test_split(X_delay, y_delay, test_size=0.20, random_state=42)

    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_tr)
    X_te_s = scaler.transform(X_te)

    # XGBoost
    xgb_model = xgb.XGBClassifier(
        n_estimators=400, max_depth=6, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8,
        use_label_encoder=False, eval_metric="logloss",
        random_state=42, n_jobs=-1,
    )
    xgb_model.fit(X_tr_s, y_tr, eval_set=[(X_te_s, y_te)], verbose=False)
    xgb_acc = accuracy_score(y_te, xgb_model.predict(X_te_s))

    # Random Forest
    rf_model = RandomForestClassifier(
        n_estimators=300, max_depth=12, min_samples_split=5,
        class_weight="balanced", random_state=42, n_jobs=-1,
    )
    rf_model.fit(X_tr_s, y_tr)
    rf_acc = accuracy_score(y_te, rf_model.predict(X_te_s))

    print(f"   ✅ XGBoost Accuracy: {xgb_acc:.3f} | Random Forest Accuracy: {rf_acc:.3f}")

    with open(os.path.join(MODEL_DIR, "xgb_delay.pkl"), "wb") as f:
        pickle.dump(xgb_model, f)
    with open(os.path.join(MODEL_DIR, "rf_delay.pkl"), "wb") as f:
        pickle.dump(rf_model, f)
    with open(os.path.join(MODEL_DIR, "scaler_delay.pkl"), "wb") as f:
        pickle.dump(scaler, f)

    metrics = {"xgb_accuracy": round(xgb_acc, 4), "rf_accuracy": round(rf_acc, 4),
               "trained_at": datetime.now().isoformat(), "samples": N}
    with open(os.path.join(MODEL_DIR, "delay_metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)

except ImportError as e:
    print(f"   ⚠ Skipping (missing library: {e}). Install with: pip install xgboost scikit-learn")


# ══════════════════════════════════════════════════════════════
# 2. FUEL CONSUMPTION PREDICTION (XGBoost Regressor)
# ══════════════════════════════════════════════════════════════
print("\n[2/4] Training Fuel Consumption Prediction Model...")

BASE_RATES = [8.0, 18.0, 28.0, 32.0]  # L/100km per vehicle type

distances_f    = np.random.uniform(100, 5000, N)
vehicle_f      = np.random.choice([0, 1, 2, 3], N)
loads_f        = np.random.uniform(500, 25000, N)
road_f         = np.random.choice([0, 1, 2, 3], N, p=[0.5, 0.25, 0.15, 0.10])
speed_f        = np.random.uniform(40, 120, N)
temp_f         = np.random.uniform(-20, 45, N)
ac_f           = np.random.choice([0, 1], N, p=[0.6, 0.4])

ROAD_MULT = [1.0, 1.12, 1.35, 1.28]
base_rate_f    = np.array([BASE_RATES[v] for v in vehicle_f])
road_mult_f    = np.array([ROAD_MULT[r] for r in road_f])
load_factor_f  = 1.0 + np.clip((loads_f - 5000) / 30000, 0, 0.30)
speed_factor_f = 1.0 + np.clip((speed_f - 85) / 85, 0, 0.25) ** 1.8 * 0.12
temp_factor_f  = 1.0 + (temp_f < 5).astype(float) * 0.08 + (ac_f * (temp_f > 30).astype(float)) * 0.06

true_rate_f    = base_rate_f * road_mult_f * load_factor_f * speed_factor_f * temp_factor_f
y_fuel         = (distances_f / 100) * true_rate_f + np.random.normal(0, 3, N)

speed_factor_2 = np.clip((speed_f - 85) / 85, 0, 1) ** 1.8 * 0.12
weight_per_km_f= loads_f / np.maximum(distances_f, 1)

X_fuel = np.column_stack([
    distances_f, loads_f, vehicle_f, road_f,
    speed_f, temp_f, ac_f, speed_factor_2, weight_per_km_f,
])

print(f"   Dataset: {N:,} samples | Avg fuel: {y_fuel.mean():.1f}L")

try:
    import xgboost as xgb
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import mean_absolute_error, r2_score

    X_tr, X_te, y_tr, y_te = train_test_split(X_fuel, y_fuel, test_size=0.20, random_state=42)
    xgb_fuel = xgb.XGBRegressor(
        n_estimators=500, max_depth=7, learning_rate=0.03,
        subsample=0.8, colsample_bytree=0.8, random_state=42, n_jobs=-1,
    )
    xgb_fuel.fit(X_tr, y_tr, eval_set=[(X_te, y_te)], verbose=False)
    preds = xgb_fuel.predict(X_te)
    mae = mean_absolute_error(y_te, preds)
    r2  = r2_score(y_te, preds)
    print(f"   ✅ XGBoost Regressor — MAE: {mae:.2f}L | R²: {r2:.4f}")

    with open(os.path.join(MODEL_DIR, "xgb_fuel.pkl"), "wb") as f:
        pickle.dump(xgb_fuel, f)
    with open(os.path.join(MODEL_DIR, "fuel_metrics.json"), "w") as f:
        json.dump({"mae_liters": round(mae, 3), "r2": round(r2, 4),
                   "trained_at": datetime.now().isoformat()}, f, indent=2)

except ImportError as e:
    print(f"   ⚠ Skipping (missing library: {e})")


# ══════════════════════════════════════════════════════════════
# 3. FLEET PREDICTIVE MAINTENANCE (Random Forest)
# ══════════════════════════════════════════════════════════════
print("\n[3/4] Training Fleet Predictive Maintenance Model...")

engine_temps    = np.random.uniform(60, 140, N)
tire_pressures  = np.random.uniform(60, 125, N)
battery_volts   = np.random.uniform(10.5, 14.8, N)
vehicle_ages    = np.random.uniform(0, 15, N)
mileages        = np.random.uniform(0, 500_000, N)
days_service    = np.random.randint(0, 365, N)
oil_levels      = np.random.uniform(0, 100, N)
brake_pads      = np.random.uniform(0, 100, N)

# Failure label: True if any critical threshold exceeded
y_maint = (
    (engine_temps > 105) |
    (tire_pressures < 85) |
    (battery_volts < 11.8) |
    (brake_pads < 20) |
    (days_service > 90) & (oil_levels < 25)
).astype(int)

X_maint = np.column_stack([
    engine_temps, tire_pressures, battery_volts, vehicle_ages,
    mileages, days_service, oil_levels, brake_pads,
    mileages / 500_000, vehicle_ages / 15,
])

print(f"   Dataset: {N:,} samples | Failure rate: {y_maint.mean():.1%}")

try:
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import accuracy_score

    X_tr, X_te, y_tr, y_te = train_test_split(X_maint, y_maint, test_size=0.20, random_state=42)
    rf_maint = RandomForestClassifier(
        n_estimators=350, max_depth=14, min_samples_split=4,
        class_weight="balanced", random_state=42, n_jobs=-1,
    )
    rf_maint.fit(X_tr, y_tr)
    acc = accuracy_score(y_te, rf_maint.predict(X_te))
    print(f"   ✅ Random Forest Accuracy: {acc:.4f}")

    with open(os.path.join(MODEL_DIR, "rf_maintenance.pkl"), "wb") as f:
        pickle.dump(rf_maint, f)
    with open(os.path.join(MODEL_DIR, "maintenance_metrics.json"), "w") as f:
        json.dump({"accuracy": round(acc, 4), "trained_at": datetime.now().isoformat()}, f, indent=2)

except ImportError as e:
    print(f"   ⚠ Skipping (missing library: {e})")


# ══════════════════════════════════════════════════════════════
# 4. DEMAND FORECASTING (Prophet)
# ══════════════════════════════════════════════════════════════
print("\n[4/4] Training Demand Forecasting Model (Prophet)...")

# Generate 2 years of daily shipment data
dates = pd.date_range(start="2022-01-01", end="2023-12-31", freq="D")
base  = 280
trend = np.linspace(0, 60, len(dates))               # upward trend
seasonal_weekly = 30 * np.sin(2 * np.pi * dates.dayofweek / 7)
seasonal_yearly = 50 * np.sin(2 * np.pi * dates.dayofyear / 365)
noise = np.random.normal(0, 20, len(dates))
shipments = np.maximum(base + trend + seasonal_weekly + seasonal_yearly + noise, 50).astype(int)

df_prophet = pd.DataFrame({"ds": dates, "y": shipments})
print(f"   Dataset: {len(df_prophet):,} days | Avg: {df_prophet.y.mean():.0f} shipments/day")

try:
    from prophet import Prophet

    model = Prophet(
        yearly_seasonality=True,
        weekly_seasonality=True,
        daily_seasonality=False,
        changepoint_prior_scale=0.1,
        seasonality_prior_scale=10,
    )
    model.fit(df_prophet)

    with open(os.path.join(MODEL_DIR, "prophet_demand.pkl"), "wb") as f:
        pickle.dump(model, f)
    print("   ✅ Prophet model trained and saved")

except ImportError:
    print("   ⚠ Prophet not installed. Install: pip install prophet")

# Save training dataset as CSV for reference
df_prophet.to_csv(os.path.join(os.path.dirname(__file__), "..", "..", "datasets", "demand_history.csv"), index=False)

print("\n" + "=" * 60)
print("✅ Training complete! Models saved to:", MODEL_DIR)
print("=" * 60)
print("\nModel Performance Summary:")
for f in os.listdir(MODEL_DIR):
    if f.endswith("_metrics.json"):
        with open(os.path.join(MODEL_DIR, f)) as mf:
            m = json.load(mf)
        print(f"  {f.replace('_metrics.json','').upper()}: {m}")
