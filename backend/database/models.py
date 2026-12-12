"""
PLOS - SQLAlchemy ORM Database Models
"""

from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime,
    ForeignKey, Text, Enum as SAEnum, JSON
)
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.sql import func
import enum

Base = declarative_base()


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    OPERATOR = "operator"
    VIEWER = "viewer"


class ShipmentStatus(str, enum.Enum):
    PENDING = "pending"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    DELAYED = "delayed"
    CANCELLED = "cancelled"
    AT_RISK = "at_risk"


class VehicleStatus(str, enum.Enum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    IDLE = "idle"
    BREAKDOWN = "breakdown"


# ── Users ────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.OPERATOR)
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    predictions = relationship("Prediction", back_populates="user")


# ── Deliveries ───────────────────────────────────────────────
class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)
    shipment_id = Column(String(50), unique=True, index=True, nullable=False)
    source = Column(String(200), nullable=False)
    destination = Column(String(200), nullable=False)
    distance_km = Column(Float, nullable=False)
    status = Column(SAEnum(ShipmentStatus), default=ShipmentStatus.PENDING)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=True)
    driver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    package_weight_kg = Column(Float, nullable=True)
    scheduled_departure = Column(DateTime, nullable=True)
    actual_departure = Column(DateTime, nullable=True)
    estimated_arrival = Column(DateTime, nullable=True)
    actual_arrival = Column(DateTime, nullable=True)
    delay_minutes = Column(Integer, default=0)
    weather_condition = Column(String(50), nullable=True)
    traffic_level = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    vehicle = relationship("Vehicle", back_populates="deliveries")


# ── Vehicles ─────────────────────────────────────────────────
class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(String(20), unique=True, index=True, nullable=False)
    type = Column(String(50), nullable=False)
    make = Column(String(100), nullable=True)
    model = Column(String(100), nullable=True)
    year = Column(Integer, nullable=True)
    status = Column(SAEnum(VehicleStatus), default=VehicleStatus.ACTIVE)
    fuel_level_percent = Column(Float, default=100.0)
    health_score = Column(Float, default=100.0)
    total_mileage_km = Column(Float, default=0.0)
    engine_temp_celsius = Column(Float, nullable=True)
    tire_pressure_psi = Column(Float, nullable=True)
    battery_voltage = Column(Float, nullable=True)
    oil_level_percent = Column(Float, default=100.0)
    brake_pad_percent = Column(Float, default=100.0)
    last_maintenance_date = Column(DateTime, nullable=True)
    next_maintenance_due = Column(DateTime, nullable=True)
    current_latitude = Column(Float, nullable=True)
    current_longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    deliveries = relationship("Delivery", back_populates="vehicle")
    maintenance_records = relationship("MaintenanceRecord", back_populates="vehicle")


# ── Predictions ──────────────────────────────────────────────
class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    prediction_id = Column(String(50), unique=True, index=True)
    model_type = Column(String(50), nullable=False)  # delay | fuel | maintenance | demand
    input_data = Column(JSON, nullable=False)
    result = Column(JSON, nullable=False)
    confidence_score = Column(Float, nullable=True)
    model_version = Column(String(20), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="predictions")


# ── Warehouses ───────────────────────────────────────────────
class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    warehouse_id = Column(String(20), unique=True, index=True)
    name = Column(String(200), nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=True)
    country = Column(String(100), default="USA")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    capacity_tons = Column(Float, nullable=False)
    current_utilization_percent = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())


# ── Maintenance Records ───────────────────────────────────────
class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    service_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    cost_usd = Column(Float, nullable=True)
    technician = Column(String(100), nullable=True)
    service_date = Column(DateTime, nullable=False)
    next_service_due = Column(DateTime, nullable=True)
    mileage_at_service = Column(Float, nullable=True)
    parts_replaced = Column(JSON, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    vehicle = relationship("Vehicle", back_populates="maintenance_records")


# ── Alerts ───────────────────────────────────────────────────
class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_type = Column(String(50), nullable=False)   # critical | warning | info
    category = Column(String(50), nullable=False)      # fleet | weather | demand | route
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    entity_id = Column(String(50), nullable=True)      # vehicle_id / route_id / warehouse_id
    is_read = Column(Boolean, default=False)
    is_resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())


# ── Historical Shipment Data (for ML training) ───────────────
class HistoricalShipment(Base):
    __tablename__ = "historical_shipments"

    id = Column(Integer, primary_key=True, index=True)
    distance_km = Column(Float, nullable=False)
    weather = Column(String(50), nullable=False)
    traffic = Column(String(50), nullable=False)
    vehicle_type = Column(String(50), nullable=False)
    driver_experience = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    was_delayed = Column(Boolean, nullable=False)
    delay_minutes = Column(Integer, default=0)
    fuel_used_liters = Column(Float, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
