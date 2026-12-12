from fastapi import APIRouter, Depends
from models.schemas import MaintenanceRequest, MaintenanceResponse
from ml.maintenance_model import predict_maintenance
from database.connection import get_db

router = APIRouter()

@router.post("/predict-maintenance", response_model=MaintenanceResponse)
async def maintenance(request: MaintenanceRequest, db=Depends(get_db)):
    result = predict_maintenance(
        vehicle_id=request.vehicle_id, engine_temp=request.engine_temp_celsius,
        tire_pressure_psi=request.tire_pressure_psi, battery_voltage=request.battery_voltage,
        vehicle_age_years=request.vehicle_age_years, total_mileage_km=request.total_mileage_km,
        days_since_last_service=request.days_since_last_service,
        oil_level_percent=request.oil_level_percent, brake_pad_percent=request.brake_pad_percent,
    )
    return MaintenanceResponse(**result)
