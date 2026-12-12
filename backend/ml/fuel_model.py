"""
PLOS ML Model 2 — Fuel Consumption Prediction
Algorithm: XGBoost Regressor
"""

import numpy as np
import os
import pickle
from typing import Dict, Any


VEHICLE_BASE_L_PER_100KM = {
    "light_van": 8.0,
    "medium_truck": 18.0,
    "heavy_truck": 28.0,
    "refrigerated": 32.0,
}

ROAD_MULTIPLIERS = {
    "highway": 1.0,
    "mixed": 1.12,
    "city": 1.35,
    "mountain": 1.28,
}

FUEL_PRICE_USD_PER_LITER = 1.15  # US diesel average
CO2_KG_PER_LITER = 2.65          # Diesel CO2 factor


def predict_fuel_consumption(
    distance_km: float,
    vehicle_type: str,
    load_weight_kg: float,
    road_type: str,
    average_speed_kmh: float,
    temperature_celsius: float,
    ac_usage: bool = False,
) -> Dict[str, Any]:
    """
    Predict fuel consumption using physics-based regression model.
    Falls back from saved XGBoost model → rule-based physics model.
    """
    model_path = os.path.join(os.path.dirname(__file__), "saved_models", "xgb_fuel.pkl")

    if os.path.exists(model_path):
        try:
            import xgboost as xgb
            with open(model_path, "rb") as f:
                model = pickle.load(f)

            vehicle_enc = list(VEHICLE_BASE_L_PER_100KM.keys()).index(vehicle_type.lower())
            road_enc = list(ROAD_MULTIPLIERS.keys()).index(road_type.lower())
            speed_factor = _speed_efficiency_factor(average_speed_kmh)

            features = np.array([[
                distance_km, load_weight_kg, vehicle_enc, road_enc,
                average_speed_kmh, temperature_celsius, int(ac_usage),
                speed_factor, load_weight_kg / max(distance_km, 1),
            ]])
            total_fuel = float(model.predict(features)[0])
            return _build_response(total_fuel, distance_km, vehicle_type, load_weight_kg,
                                   road_type, average_speed_kmh, temperature_celsius, ac_usage, "XGBoost Regressor")
        except Exception:
            pass

    # ── Physics-based fallback ───────────────────────────────
    base_rate = VEHICLE_BASE_L_PER_100KM.get(vehicle_type.lower(), 20.0)
    road_mult = ROAD_MULTIPLIERS.get(road_type.lower(), 1.0)

    # Load factor: every 1000kg above empty adds ~1.8% consumption
    empty_weight = {"light_van": 1800, "medium_truck": 6500, "heavy_truck": 12000, "refrigerated": 14000}
    ew = empty_weight.get(vehicle_type.lower(), 8000)
    load_factor = 1.0 + max(0, (load_weight_kg - ew) / ew) * 0.18

    # Speed efficiency (optimal ~80–90 km/h)
    speed_factor = _speed_efficiency_factor(average_speed_kmh)

    # Temperature effect (cold engine, hot = AC)
    temp_factor = 1.0
    if temperature_celsius < 5:
        temp_factor += 0.08  # Cold start penalty
    if temperature_celsius > 30 and ac_usage:
        temp_factor += 0.06  # AC load

    effective_rate = base_rate * road_mult * load_factor * speed_factor * temp_factor
    total_fuel = (distance_km / 100) * effective_rate

    return _build_response(total_fuel, distance_km, vehicle_type, load_weight_kg,
                           road_type, average_speed_kmh, temperature_celsius, ac_usage,
                           "Physics-Based Regression Model")


def _speed_efficiency_factor(speed_kmh: float) -> float:
    """Aerodynamic drag increases cubically above ~85 km/h."""
    optimal = 85.0
    if speed_kmh <= optimal:
        return 1.0 - (optimal - speed_kmh) * 0.001  # slight improvement slowing down
    excess = speed_kmh - optimal
    return 1.0 + (excess / optimal) ** 1.8 * 0.12


def _build_response(
    total_fuel: float,
    distance_km: float,
    vehicle_type: str,
    load_weight_kg: float,
    road_type: str,
    speed_kmh: float,
    temp_c: float,
    ac_usage: bool,
    model_name: str,
) -> Dict[str, Any]:
    fuel_per_100km = (total_fuel / distance_km) * 100
    co2 = total_fuel * CO2_KG_PER_LITER
    cost = total_fuel * FUEL_PRICE_USD_PER_LITER

    fleet_avg = VEHICLE_BASE_L_PER_100KM.get(vehicle_type.lower(), 20.0) * 1.05
    comparison = fuel_per_100km - fleet_avg
    comparison_str = f"{comparison:+.1f}L/100km vs fleet avg ({'-' if comparison < 0 else '+'}{'better' if comparison < 0 else 'worse'})"

    efficiency = "Excellent" if fuel_per_100km < fleet_avg * 0.92 else \
                 "Good" if fuel_per_100km < fleet_avg else \
                 "Average" if fuel_per_100km < fleet_avg * 1.10 else "Poor"

    tips = []
    if speed_kmh > 90:
        tips.append(f"Reduce speed to 85km/h — could save ~{(speed_kmh - 85) * 0.08:.1f}% fuel")
    if road_type.lower() == "city":
        tips.append("Plan route to maximise highway segments — city driving burns 35% more fuel")
    if temp_c < 5:
        tips.append("Allow engine to warm up for 3 minutes before departure in cold weather")
    if load_weight_kg > 15000:
        tips.append("Consider splitting load across two vehicles to improve per-unit efficiency")
    tip = tips[0] if tips else "Operating within optimal parameters — maintain current driving style"

    base = VEHICLE_BASE_L_PER_100KM.get(vehicle_type.lower(), 20.0)
    breakdown = {
        "base_consumption_percent": round(base / fuel_per_100km * 100, 1),
        "load_impact_percent": round(min(((load_weight_kg / 10000) * 0.18) / (fuel_per_100km / 100) * 10, 25), 1),
        "road_condition_percent": round((ROAD_MULTIPLIERS.get(road_type.lower(), 1.0) - 1) * 100, 1),
        "speed_impact_percent": round((_speed_efficiency_factor(speed_kmh) - 1) * 100, 1),
        "temperature_effect_percent": round((1.0 + (0.08 if temp_c < 5 else 0) + (0.06 if temp_c > 30 and ac_usage else 0) - 1) * 100, 1),
    }

    return {
        "total_fuel_liters": round(total_fuel, 1),
        "fuel_per_100km": round(fuel_per_100km, 2),
        "co2_emissions_kg": round(co2, 1),
        "estimated_cost_usd": round(cost, 2),
        "efficiency_rating": efficiency,
        "savings_tip": tip,
        "breakdown": breakdown,
        "comparison_vs_fleet_avg": comparison_str,
        "model_used": model_name,
    }
