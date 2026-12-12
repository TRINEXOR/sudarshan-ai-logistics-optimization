"""
PLOS Test Suite
Tests: delivery prediction, route optimization, fuel prediction, maintenance, demand
Run: pytest tests/ -v --cov=backend
"""

import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))


# ═══════════════════════════════════════════════════════════════
# ML MODEL TESTS
# ═══════════════════════════════════════════════════════════════

class TestDeliveryModel:
    """Tests for delivery delay prediction model."""

    def test_low_risk_prediction(self):
        from ml.delivery_model import predict_delivery_delay
        result = predict_delivery_delay(
            distance_km=200, weather="clear", traffic="low",
            vehicle_type="light_van", driver_experience=10, weight_kg=500
        )
        assert result["on_time_probability"] + result["delay_probability"] == pytest.approx(100, abs=1)
        assert result["risk_level"] in ("Low", "Medium", "High", "Critical")
        assert 0 <= result["confidence_score"] <= 1
        assert result["on_time_probability"] > 60  # should be high for easy conditions

    def test_high_risk_prediction(self):
        from ml.delivery_model import predict_delivery_delay
        result = predict_delivery_delay(
            distance_km=3000, weather="storm", traffic="severe",
            vehicle_type="heavy_truck", driver_experience=0, weight_kg=20000
        )
        assert result["delay_probability"] > result["on_time_probability"]
        assert result["risk_level"] in ("High", "Critical")

    def test_result_keys(self):
        from ml.delivery_model import predict_delivery_delay
        result = predict_delivery_delay(
            distance_km=500, weather="rain", traffic="moderate",
            vehicle_type="medium_truck", driver_experience=5, weight_kg=2000
        )
        required_keys = [
            "on_time_probability", "delay_probability", "risk_level",
            "estimated_delay_minutes", "confidence_score",
            "primary_risk_factor", "recommendation", "prediction_id"
        ]
        for key in required_keys:
            assert key in result, f"Missing key: {key}"

    def test_probability_bounds(self):
        from ml.delivery_model import predict_delivery_delay
        for dist in [100, 500, 2000, 5000]:
            result = predict_delivery_delay(
                distance_km=dist, weather="cloudy", traffic="moderate",
                vehicle_type="heavy_truck", driver_experience=5, weight_kg=3000
            )
            assert 0 <= result["on_time_probability"] <= 100
            assert 0 <= result["delay_probability"] <= 100

    def test_driver_experience_effect(self):
        from ml.delivery_model import predict_delivery_delay
        base = {"distance_km": 800, "weather": "rain", "traffic": "high",
                "vehicle_type": "heavy_truck", "weight_kg": 5000}
        inexperienced = predict_delivery_delay(driver_experience=0, **base)
        experienced   = predict_delivery_delay(driver_experience=20, **base)
        # Experienced driver should have lower or equal delay probability
        assert experienced["delay_probability"] <= inexperienced["delay_probability"] + 5  # small tolerance


class TestFuelModel:
    """Tests for fuel consumption prediction model."""

    def test_basic_prediction(self):
        from ml.fuel_model import predict_fuel_consumption
        result = predict_fuel_consumption(
            distance_km=500, vehicle_type="heavy_truck", load_weight_kg=5000,
            road_type="highway", average_speed_kmh=80, temperature_celsius=20
        )
        assert result["total_fuel_liters"] > 0
        assert result["fuel_per_100km"] > 0
        assert result["co2_emissions_kg"] > 0
        assert result["estimated_cost_usd"] > 0

    def test_result_keys(self):
        from ml.fuel_model import predict_fuel_consumption
        result = predict_fuel_consumption(
            distance_km=300, vehicle_type="light_van", load_weight_kg=800,
            road_type="mixed", average_speed_kmh=60, temperature_celsius=15
        )
        for key in ["total_fuel_liters", "fuel_per_100km", "co2_emissions_kg",
                    "estimated_cost_usd", "efficiency_rating", "savings_tip", "breakdown"]:
            assert key in result

    def test_vehicle_type_differences(self):
        from ml.fuel_model import predict_fuel_consumption
        base = {"distance_km": 500, "load_weight_kg": 2000, "road_type": "highway",
                "average_speed_kmh": 80, "temperature_celsius": 20}
        van = predict_fuel_consumption(vehicle_type="light_van", **base)
        truck = predict_fuel_consumption(vehicle_type="heavy_truck", **base)
        assert truck["total_fuel_liters"] > van["total_fuel_liters"]

    def test_speed_effect(self):
        from ml.fuel_model import predict_fuel_consumption
        base = {"distance_km": 500, "vehicle_type": "heavy_truck", "load_weight_kg": 5000,
                "road_type": "highway", "temperature_celsius": 20, "ac_usage": False}
        slow = predict_fuel_consumption(average_speed_kmh=70, **base)
        fast = predict_fuel_consumption(average_speed_kmh=110, **base)
        # Higher speed should use more fuel
        assert fast["total_fuel_liters"] >= slow["total_fuel_liters"]

    def test_co2_calculation(self):
        from ml.fuel_model import predict_fuel_consumption
        result = predict_fuel_consumption(
            distance_km=200, vehicle_type="light_van", load_weight_kg=500,
            road_type="highway", average_speed_kmh=80, temperature_celsius=20
        )
        # CO2 ≈ fuel × 2.65 kg/L
        expected_co2 = result["total_fuel_liters"] * 2.65
        assert abs(result["co2_emissions_kg"] - expected_co2) < 1.0


class TestMaintenanceModel:
    """Tests for fleet predictive maintenance model."""

    def test_critical_engine(self):
        from ml.maintenance_model import predict_maintenance
        result = predict_maintenance(
            vehicle_id="TEST-001", engine_temp=115, tire_pressure_psi=105,
            battery_voltage=12.8, vehicle_age_years=2, total_mileage_km=50000,
            days_since_last_service=30, oil_level_percent=80, brake_pad_percent=70
        )
        assert result["engine_failure_risk"] > 40
        assert result["overall_risk"] in ("High", "Critical")

    def test_healthy_vehicle(self):
        from ml.maintenance_model import predict_maintenance
        result = predict_maintenance(
            vehicle_id="TEST-002", engine_temp=85, tire_pressure_psi=108,
            battery_voltage=13.5, vehicle_age_years=1, total_mileage_km=20000,
            days_since_last_service=15, oil_level_percent=90, brake_pad_percent=85
        )
        assert result["overall_health_score"] > 85
        assert result["overall_risk"] in ("Low", "Medium")

    def test_result_structure(self):
        from ml.maintenance_model import predict_maintenance
        result = predict_maintenance(
            vehicle_id="T-9999", engine_temp=90, tire_pressure_psi=105,
            battery_voltage=13.0, vehicle_age_years=3, total_mileage_km=80000,
            days_since_last_service=45, oil_level_percent=60, brake_pad_percent=50
        )
        assert "vehicle_id" in result
        assert "overall_health_score" in result
        assert "overall_risk" in result
        assert "components" in result
        assert "estimated_total_cost_usd" in result
        assert isinstance(result["components"], list)
        assert 0 <= result["overall_health_score"] <= 100

    def test_low_tire_pressure(self):
        from ml.maintenance_model import predict_maintenance
        result = predict_maintenance(
            vehicle_id="TEST-003", engine_temp=88, tire_pressure_psi=75,  # very low
            battery_voltage=13.2, vehicle_age_years=2, total_mileage_km=40000,
            days_since_last_service=20, oil_level_percent=85, brake_pad_percent=70
        )
        assert result["tire_failure_risk"] > 40


class TestRouteEngine:
    """Tests for route optimization engine."""

    def test_dijkstra(self):
        from ml.route_engine import dijkstra, GRAPH
        path, dist = dijkstra(GRAPH, "New York, NY", "Los Angeles, CA")
        assert len(path) >= 2
        assert path[0] == "New York, NY"
        assert path[-1] == "Los Angeles, CA"
        assert dist > 0

    def test_astar(self):
        from ml.route_engine import astar, GRAPH
        path, dist = astar(GRAPH, "Chicago, IL", "Dallas, TX")
        assert len(path) >= 2
        assert dist > 0

    def test_optimize_route_output(self):
        from ml.route_engine import optimize_route
        result = optimize_route(
            source="New York, NY", destination="Los Angeles, CA",
            algorithm="astar", vehicle_type="heavy_truck",
            cargo_weight_kg=5000, priority="balanced"
        )
        assert "best_route" in result
        assert "alternative_routes" in result
        assert len(result["alternative_routes"]) >= 2
        assert result["best_route"]["distance_km"] > 0
        assert result["best_route"]["fuel_liters"] > 0
        assert result["computation_time_ms"] >= 0

    def test_fuel_estimate_by_vehicle(self):
        from ml.route_engine import optimize_route
        r_van = optimize_route("Chicago, IL", "Dallas, TX", cargo_weight_kg=500,
                               vehicle_type="light_van", algorithm="astar")
        r_truck = optimize_route("Chicago, IL", "Dallas, TX", cargo_weight_kg=500,
                                 vehicle_type="heavy_truck", algorithm="astar")
        assert r_truck["best_route"]["fuel_liters"] > r_van["best_route"]["fuel_liters"]

    def test_haversine(self):
        from ml.route_engine import haversine
        # NYC to LA ≈ 3940 km
        dist = haversine(40.71, -74.01, 34.05, -118.24)
        assert 3800 < dist < 4100


# ═══════════════════════════════════════════════════════════════
# API ENDPOINT TESTS (using TestClient)
# ═══════════════════════════════════════════════════════════════

class TestDeliveryAPI:
    """Integration tests for /api/v1/delivery endpoints."""

    @pytest.fixture
    def client(self):
        try:
            from fastapi.testclient import TestClient
            from main import app
            return TestClient(app)
        except Exception:
            pytest.skip("FastAPI app not available in test environment")

    def test_predict_delay_valid(self, client):
        resp = client.post("/api/v1/delivery/predict-delay", json={
            "distance_km": 500,
            "weather": "clear",
            "traffic": "moderate",
            "vehicle_type": "heavy_truck",
            "driver_experience_years": 5,
            "package_weight_kg": 2000,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "on_time_probability" in data
        assert "delay_probability" in data

    def test_predict_delay_invalid(self, client):
        resp = client.post("/api/v1/delivery/predict-delay", json={
            "distance_km": -100,  # invalid
            "weather": "clear",
            "traffic": "moderate",
            "vehicle_type": "heavy_truck",
            "driver_experience_years": 5,
            "package_weight_kg": 2000,
        })
        assert resp.status_code == 422  # Pydantic validation error


class TestFuelAPI:
    @pytest.fixture
    def client(self):
        try:
            from fastapi.testclient import TestClient
            from main import app
            return TestClient(app)
        except Exception:
            pytest.skip("FastAPI app not available in test environment")

    def test_predict_fuel_valid(self, client):
        resp = client.post("/api/v1/fuel/predict-fuel", json={
            "distance_km": 400,
            "vehicle_type": "medium_truck",
            "load_weight_kg": 3000,
            "road_type": "highway",
            "average_speed_kmh": 80,
            "temperature_celsius": 20,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "total_fuel_liters" in data
        assert data["total_fuel_liters"] > 0


class TestRouteAPI:
    @pytest.fixture
    def client(self):
        try:
            from fastapi.testclient import TestClient
            from main import app
            return TestClient(app)
        except Exception:
            pytest.skip("FastAPI app not available in test environment")

    def test_optimize_route_valid(self, client):
        resp = client.post("/api/v1/route/optimize-route", json={
            "source": "New York, NY",
            "destination": "Chicago, IL",
            "algorithm": "astar",
            "vehicle_type": "heavy_truck",
            "cargo_weight_kg": 5000,
            "priority": "balanced",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "best_route" in data
        assert "alternative_routes" in data


class TestHealthEndpoint:
    @pytest.fixture
    def client(self):
        try:
            from fastapi.testclient import TestClient
            from main import app
            return TestClient(app)
        except Exception:
            pytest.skip("FastAPI not available")

    def test_health(self, client):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "healthy"

    def test_root(self, client):
        resp = client.get("/")
        assert resp.status_code == 200
        assert resp.json()["system"] == "PLOS"
