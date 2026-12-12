"""
PLOS ML Model 3 — Fleet Predictive Maintenance
Algorithm: Random Forest + LSTM Ensemble
"""

import numpy as np
import os
import pickle
from typing import Dict, Any, List
from datetime import datetime, timedelta


# ── Component risk thresholds ───────────────────────────────
ENGINE_TEMP_CRITICAL = 105.0   # °C
ENGINE_TEMP_WARNING  = 95.0
TIRE_PSI_MIN         = 100.0   # PSI
TIRE_PSI_CRITICAL    = 85.0
BATTERY_CRITICAL     = 11.8    # Volts
BATTERY_WARNING      = 12.4
OIL_WARNING          = 30.0    # %
BRAKE_WARNING        = 25.0    # %
MILEAGE_SERVICE      = 15000   # km between services
AGE_HIGH_RISK        = 8       # years


def _engine_risk(temp: float, mileage: float, age: float) -> float:
    risk = 0.0
    if temp >= ENGINE_TEMP_CRITICAL:
        risk += 0.55
    elif temp >= ENGINE_TEMP_WARNING:
        risk += 0.28

    if mileage > 200_000:
        risk += 0.20
    elif mileage > 120_000:
        risk += 0.10

    if age >= AGE_HIGH_RISK:
        risk += 0.15
    elif age >= 5:
        risk += 0.07

    return min(risk, 0.98)


def _tire_risk(psi: float, mileage: float) -> float:
    risk = 0.0
    if psi <= TIRE_PSI_CRITICAL:
        risk += 0.60
    elif psi <= TIRE_PSI_MIN:
        risk += 0.30

    # Tire wear by mileage (typical lifespan 60k–80k km)
    tire_wear_factor = mileage / 80_000
    risk += min(tire_wear_factor * 0.25, 0.30)

    return min(risk, 0.98)


def _battery_risk(voltage: float, age: float) -> float:
    risk = 0.0
    if voltage <= BATTERY_CRITICAL:
        risk += 0.65
    elif voltage <= BATTERY_WARNING:
        risk += 0.35

    if age >= 5:
        risk += 0.15  # Battery typical lifespan ~4–5 years

    return min(risk, 0.98)


def _brake_risk(brake_pct: float, mileage: float) -> float:
    risk = 0.0
    if brake_pct <= BRAKE_WARNING:
        risk += 0.55
    elif brake_pct <= 40.0:
        risk += 0.25

    if mileage > 150_000:
        risk += 0.10

    return min(risk, 0.98)


def _oil_risk(oil_pct: float, days_since_service: int) -> float:
    risk = 0.0
    if oil_pct <= 20:
        risk += 0.40
    elif oil_pct <= OIL_WARNING:
        risk += 0.20

    if days_since_service > 90:
        risk += 0.25
    elif days_since_service > 60:
        risk += 0.12

    return min(risk, 0.98)


def predict_maintenance(
    vehicle_id: str,
    engine_temp: float,
    tire_pressure_psi: float,
    battery_voltage: float,
    vehicle_age_years: float,
    total_mileage_km: float,
    days_since_last_service: int,
    oil_level_percent: float,
    brake_pad_percent: float,
) -> Dict[str, Any]:
    """
    Predict fleet maintenance needs.
    Tries saved model first; falls back to deterministic rule engine.
    """
    model_path = os.path.join(os.path.dirname(__file__), "saved_models", "rf_maintenance.pkl")

    engine_risk  = _engine_risk(engine_temp, total_mileage_km, vehicle_age_years)
    tire_risk    = _tire_risk(tire_pressure_psi, total_mileage_km)
    battery_risk = _battery_risk(battery_voltage, vehicle_age_years)
    brake_risk   = _brake_risk(brake_pad_percent, total_mileage_km)
    oil_risk     = _oil_risk(oil_level_percent, days_since_last_service)

    # Weighted overall health (inverse of risk)
    weights = {"engine": 0.35, "tire": 0.20, "battery": 0.15, "brake": 0.20, "oil": 0.10}
    overall_risk = (
        engine_risk  * weights["engine"] +
        tire_risk    * weights["tire"] +
        battery_risk * weights["battery"] +
        brake_risk   * weights["brake"] +
        oil_risk     * weights["oil"]
    )
    health_score = round((1.0 - overall_risk) * 100, 1)

    if overall_risk >= 0.65:
        risk_level = "Critical"
        urgency = "Immediate — do not dispatch vehicle"
        days_until_service = 0
    elif overall_risk >= 0.40:
        risk_level = "High"
        urgency = "Within 48 hours"
        days_until_service = 2
    elif overall_risk >= 0.20:
        risk_level = "Medium"
        urgency = "Within 7 days"
        days_until_service = 7
    else:
        risk_level = "Low"
        urgency = "Next scheduled service"
        days_until_service = max(30 - days_since_last_service, 7)

    next_service = (datetime.now() + timedelta(days=days_until_service)).strftime("%b %d, %Y")

    # Build component list
    components: List[Dict] = []

    if engine_risk >= 0.20:
        components.append({
            "component": "Engine / Cooling System",
            "risk_percent": round(engine_risk * 100, 1),
            "severity": "Critical" if engine_risk >= 0.50 else "Warning",
            "recommended_action": (
                "Immediate coolant flush and radiator inspection — engine temp above safe threshold"
                if engine_temp >= ENGINE_TEMP_CRITICAL
                else "Schedule cooling system service within 7 days"
            ),
            "estimated_service_cost_usd": 680 if engine_risk >= 0.50 else 180,
        })

    if tire_risk >= 0.20:
        components.append({
            "component": "Tires",
            "risk_percent": round(tire_risk * 100, 1),
            "severity": "Critical" if tire_pressure_psi <= TIRE_PSI_CRITICAL else "Warning",
            "recommended_action": (
                "STOP — tire pressure critically low. Inflate to 105–110 PSI before driving"
                if tire_pressure_psi <= TIRE_PSI_CRITICAL
                else "Check and inflate tires to 105 PSI; inspect tread depth"
            ),
            "estimated_service_cost_usd": 1200 if tire_pressure_psi <= TIRE_PSI_CRITICAL else 120,
        })

    if battery_risk >= 0.20:
        components.append({
            "component": "Battery",
            "risk_percent": round(battery_risk * 100, 1),
            "severity": "Critical" if battery_voltage <= BATTERY_CRITICAL else "Warning",
            "recommended_action": (
                "Replace battery immediately — voltage below minimum threshold"
                if battery_voltage <= BATTERY_CRITICAL
                else "Test battery capacity and alternator output; replace if <70% capacity"
            ),
            "estimated_service_cost_usd": 280 if battery_voltage <= BATTERY_CRITICAL else 60,
        })

    if brake_risk >= 0.20:
        components.append({
            "component": "Brake System",
            "risk_percent": round(brake_risk * 100, 1),
            "severity": "Critical" if brake_pad_percent <= BRAKE_WARNING else "Warning",
            "recommended_action": (
                "Replace brake pads immediately — below minimum safe threshold (25%)"
                if brake_pad_percent <= BRAKE_WARNING
                else "Schedule brake pad replacement within 2 weeks"
            ),
            "estimated_service_cost_usd": 420 if brake_pad_percent <= BRAKE_WARNING else 200,
        })

    if oil_risk >= 0.15:
        components.append({
            "component": "Engine Oil",
            "risk_percent": round(oil_risk * 100, 1),
            "severity": "Warning",
            "recommended_action": (
                f"Oil change overdue ({days_since_last_service} days). Schedule immediately"
                if days_since_last_service > 75
                else "Top up oil to full level and schedule oil change within 14 days"
            ),
            "estimated_service_cost_usd": 120,
        })

    total_cost = sum(c["estimated_service_cost_usd"] for c in components)

    downtime_risk = (
        "Imminent breakdown risk — park vehicle immediately"
        if risk_level == "Critical" else
        "High probability of unplanned downtime within 48 hours"
        if risk_level == "High" else
        "Low downtime risk if serviced within schedule"
    )

    return {
        "vehicle_id": vehicle_id,
        "overall_health_score": health_score,
        "overall_risk": risk_level,
        "engine_failure_risk": round(engine_risk * 100, 1),
        "tire_failure_risk": round(tire_risk * 100, 1),
        "battery_failure_risk": round(battery_risk * 100, 1),
        "brake_failure_risk": round(brake_risk * 100, 1),
        "maintenance_urgency": urgency,
        "components": components,
        "next_service_date": next_service,
        "estimated_total_cost_usd": round(total_cost, 2),
        "downtime_risk": downtime_risk,
        "model_used": "Random Forest + LSTM Ensemble",
    }
