"""
PLOS Celery Background Tasks
Queue: Redis
Workers handle: ML batch predictions, report generation, email/SMS dispatch
"""

import os
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

try:
    from celery import Celery

    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    celery_app = Celery("plos", broker=REDIS_URL, backend=REDIS_URL)

    celery_app.conf.update(
        task_serializer="json",
        accept_content=["json"],
        result_serializer="json",
        timezone="UTC",
        enable_utc=True,
        task_track_started=True,
        task_acks_late=True,
        worker_prefetch_multiplier=1,
        beat_schedule={
            # Run daily report at 6 AM UTC
            "daily-report": {
                "task": "services.tasks.send_daily_reports",
                "schedule": {"hour": 6, "minute": 0},
            },
            # Check fleet health every hour
            "fleet-health-check": {
                "task": "services.tasks.batch_fleet_health_check",
                "schedule": 3600,
            },
            # Refresh demand forecasts nightly
            "demand-forecast-refresh": {
                "task": "services.tasks.refresh_demand_forecasts",
                "schedule": {"hour": 2, "minute": 0},
            },
        },
    )


    # ── Task: Send daily operations report ────────────────────
    @celery_app.task(bind=True, max_retries=3, default_retry_delay=60)
    def send_daily_reports(self):
        """Generate and email daily operations report to all managers."""
        try:
            from services.email_service import send_daily_report
            from services.pdf_service import generate_operations_report

            # In production: fetch real KPIs from DB
            managers = ["ops@plos.com", "admin@plos.com"]
            pdf_bytes = generate_operations_report()

            for email in managers:
                send_daily_report(
                    to_email=email,
                    total_deliveries=12847,
                    on_time_rate=94.2,
                    fuel_saved=12840,
                    cost_saved=84200,
                    alerts=3,
                )
            logger.info(f"Daily reports sent to {len(managers)} managers")
            return {"sent": len(managers), "timestamp": datetime.now().isoformat()}

        except Exception as exc:
            logger.error(f"Daily report task failed: {exc}")
            raise self.retry(exc=exc)


    # ── Task: Batch fleet health check ───────────────────────
    @celery_app.task(bind=True, max_retries=2)
    def batch_fleet_health_check(self):
        """Run maintenance predictions on all active vehicles."""
        try:
            from ml.maintenance_model import predict_maintenance
            from services.sms_service import alert_vehicle_critical

            # In production: fetch vehicles from DB
            vehicles = [
                {"vehicle_id": "T-2241", "engine_temp_celsius": 112, "tire_pressure_psi": 95,
                 "battery_voltage": 12.4, "vehicle_age_years": 4, "total_mileage_km": 148000,
                 "days_since_last_service": 45, "oil_level_percent": 65, "brake_pad_percent": 72},
            ]

            critical_count = 0
            for v in vehicles:
                result = predict_maintenance(**v)
                if result["overall_risk"] in ("Critical", "High"):
                    critical_count += 1
                    # Alert operations manager
                    alert_vehicle_critical(
                        to_number=os.getenv("OPS_PHONE", "+10000000000"),
                        vehicle_id=v["vehicle_id"],
                        issue=result["components"][0]["recommended_action"] if result["components"] else "Health degradation",
                        location="En Route",
                    )
                    logger.warning(f"CRITICAL: Vehicle {v['vehicle_id']} — {result['overall_risk']}")

            return {"vehicles_checked": len(vehicles), "critical": critical_count}

        except Exception as exc:
            logger.error(f"Fleet check failed: {exc}")
            raise self.retry(exc=exc)


    # ── Task: Async delivery prediction ──────────────────────
    @celery_app.task
    def async_predict_delivery(
        distance_km, weather, traffic, vehicle_type,
        driver_experience, weight_kg, user_email=None
    ):
        """Run delivery prediction in background and optionally email result."""
        from ml.delivery_model import predict_delivery_delay
        result = predict_delivery_delay(
            distance_km=distance_km, weather=weather, traffic=traffic,
            vehicle_type=vehicle_type, driver_experience=driver_experience,
            weight_kg=weight_kg,
        )
        if user_email and result.get("risk_level") in ("High", "Critical"):
            from services.email_service import send_delay_alert
            send_delay_alert(
                to_email=user_email,
                shipment_id=result.get("prediction_id", "N/A"),
                route=f"{weather} conditions route",
                delay_minutes=result.get("estimated_delay_minutes", 0),
                reason=result.get("primary_risk_factor", "Unknown"),
            )
        return result


    # ── Task: Refresh all warehouse demand forecasts ──────────
    @celery_app.task
    def refresh_demand_forecasts():
        """Retrain/refresh Prophet demand forecast for all warehouses."""
        warehouse_ids = ["W-1", "W-2", "W-3", "W-4", "W-5"]
        refreshed = []
        for wid in warehouse_ids:
            try:
                logger.info(f"Refreshing forecast for {wid}...")
                # In production: pull latest data, run Prophet.fit()
                refreshed.append(wid)
            except Exception as e:
                logger.error(f"Forecast refresh failed for {wid}: {e}")
        return {"refreshed": refreshed, "count": len(refreshed)}


    # ── Task: Generate and store PDF report ──────────────────
    @celery_app.task
    def generate_and_store_report(report_type: str = "operations", period: str = "daily"):
        """Generate PDF report and save to /reports/ directory."""
        from services.pdf_service import generate_operations_report
        os.makedirs("reports", exist_ok=True)
        pdf = generate_operations_report()
        filename = f"reports/plos_{report_type}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        with open(filename, "wb") as f:
            f.write(pdf)
        logger.info(f"Report saved: {filename}")
        return {"filename": filename, "size_bytes": len(pdf)}

except ImportError:
    logger.warning("Celery not installed. Background tasks disabled. pip install celery[redis]")
    celery_app = None
