"""
PLOS - Pydantic Schemas for Request/Response Validation
"""

from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import datetime


# ── Enums ───────────────────────────────────────────────────
class WeatherCondition(str, Enum):
    CLEAR = "clear"
    CLOUDY = "cloudy"
    RAIN = "rain"
    HEAVY_RAIN = "heavy_rain"
    SNOW = "snow"
    STORM = "storm"

class TrafficLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    SEVERE = "severe"

class VehicleType(str, Enum):
    LIGHT_VAN = "light_van"
    MEDIUM_TRUCK = "medium_truck"
    HEAVY_TRUCK = "heavy_truck"
    REFRIGERATED = "refrigerated"

class RoadType(str, Enum):
    HIGHWAY = "highway"
    MIXED = "mixed"
    CITY = "city"
    MOUNTAIN = "mountain"

class RouteAlgorithm(str, Enum):
    DIJKSTRA = "dijkstra"
    ASTAR = "astar"
    GENETIC = "genetic"
    VRP = "vrp"

class RiskLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"

class UserRole(str, Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    OPERATOR = "operator"
    VIEWER = "viewer"


# ── Auth Schemas ─────────────────────────────────────────────
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: UserRole = UserRole.OPERATOR

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 3600
    user: Dict[str, Any]

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True


# ── Delivery Prediction ──────────────────────────────────────
class DeliveryPredictionRequest(BaseModel):
    distance_km: float = Field(..., gt=0, le=20000, description="Distance in kilometers")
    weather: WeatherCondition = WeatherCondition.CLEAR
    traffic: TrafficLevel = TrafficLevel.MODERATE
    vehicle_type: VehicleType = VehicleType.HEAVY_TRUCK
    driver_experience_years: float = Field(..., ge=0, le=40)
    package_weight_kg: float = Field(..., gt=0, le=50000)
    departure_hour: Optional[int] = Field(None, ge=0, le=23)
    is_express: bool = False

    @validator("distance_km")
    def validate_distance(cls, v):
        if v <= 0:
            raise ValueError("Distance must be positive")
        return round(v, 2)

class DeliveryPredictionResponse(BaseModel):
    on_time_probability: float
    delay_probability: float
    risk_level: RiskLevel
    estimated_delay_minutes: int
    confidence_score: float
    primary_risk_factor: str
    recommendation: str
    alternative_action: str
    model_used: str = "XGBoost + Random Forest Ensemble"
    prediction_id: str


# ── Route Optimization ───────────────────────────────────────
class RouteOptimizationRequest(BaseModel):
    source: str = Field(..., min_length=2, max_length=200)
    destination: str = Field(..., min_length=2, max_length=200)
    algorithm: RouteAlgorithm = RouteAlgorithm.ASTAR
    vehicle_type: VehicleType = VehicleType.HEAVY_TRUCK
    cargo_weight_kg: float = Field(..., gt=0)
    priority: str = Field("balanced", description="fastest | fuel_efficient | lowest_cost | balanced")
    avoid_tolls: bool = False
    waypoints: Optional[List[str]] = []

class RouteInfo(BaseModel):
    name: str
    distance_km: float
    estimated_time_hours: float
    fuel_liters: float
    estimated_cost_usd: float
    waypoints: List[str]
    toll_cost_usd: float = 0.0

class RouteOptimizationResponse(BaseModel):
    best_route: RouteInfo
    alternative_routes: List[RouteInfo]
    fuel_savings_vs_standard: str
    co2_savings_kg: float
    recommendation: str
    algorithm_used: str
    computation_time_ms: float


# ── Fuel Prediction ──────────────────────────────────────────
class FuelPredictionRequest(BaseModel):
    distance_km: float = Field(..., gt=0)
    vehicle_type: VehicleType = VehicleType.HEAVY_TRUCK
    load_weight_kg: float = Field(..., gt=0)
    road_type: RoadType = RoadType.HIGHWAY
    average_speed_kmh: float = Field(..., gt=0, le=200)
    temperature_celsius: float = Field(..., ge=-40, le=60)
    ac_usage: bool = False

class FuelPredictionResponse(BaseModel):
    total_fuel_liters: float
    fuel_per_100km: float
    co2_emissions_kg: float
    estimated_cost_usd: float
    efficiency_rating: str
    savings_tip: str
    breakdown: Dict[str, float]
    comparison_vs_fleet_avg: str


# ── Fleet Maintenance ────────────────────────────────────────
class MaintenanceRequest(BaseModel):
    vehicle_id: str
    engine_temp_celsius: float = Field(..., ge=-20, le=300)
    tire_pressure_psi: float = Field(..., ge=0, le=200)
    battery_voltage: float = Field(..., ge=0, le=20)
    vehicle_age_years: float = Field(..., ge=0)
    total_mileage_km: float = Field(..., ge=0)
    days_since_last_service: int = Field(..., ge=0)
    oil_level_percent: float = Field(..., ge=0, le=100)
    brake_pad_percent: float = Field(..., ge=0, le=100)

class ComponentRisk(BaseModel):
    component: str
    risk_percent: float
    severity: str
    recommended_action: str
    estimated_service_cost_usd: float

class MaintenanceResponse(BaseModel):
    vehicle_id: str
    overall_health_score: float
    overall_risk: RiskLevel
    engine_failure_risk: float
    tire_failure_risk: float
    battery_failure_risk: float
    brake_failure_risk: float
    maintenance_urgency: str
    components: List[ComponentRisk]
    next_service_date: str
    estimated_total_cost_usd: float
    downtime_risk: str


# ── Demand Forecasting ───────────────────────────────────────
class DemandForecastRequest(BaseModel):
    warehouse_id: str
    forecast_days: int = Field(14, ge=1, le=90)
    include_seasonality: bool = True
    include_holidays: bool = True

class DailyForecast(BaseModel):
    date: str
    predicted_orders: int
    lower_bound: int
    upper_bound: int
    confidence: float

class DemandForecastResponse(BaseModel):
    warehouse_id: str
    forecast_period_days: int
    daily_forecasts: List[DailyForecast]
    total_predicted_volume: int
    peak_day: str
    peak_orders: int
    trend: str
    seasonality_factor: float
    model_used: str = "Prophet + LSTM Ensemble"


# ── Analytics ────────────────────────────────────────────────
class AnalyticsSummaryResponse(BaseModel):
    period: str
    total_deliveries: int
    on_time_rate: float
    avg_delivery_time_hours: float
    total_fuel_liters: float
    total_cost_usd: float
    cost_savings_usd: float
    fuel_savings_liters: float
    delay_reduction_percent: float
    fleet_health_avg: float
    top_routes: List[Dict[str, Any]]
    daily_performance: List[Dict[str, Any]]
