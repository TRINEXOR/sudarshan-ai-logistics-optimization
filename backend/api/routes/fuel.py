from fastapi import APIRouter, Depends
from models.schemas import FuelPredictionRequest, FuelPredictionResponse
from ml.fuel_model import predict_fuel_consumption
from database.connection import get_db

router = APIRouter()

@router.post("/predict-fuel", response_model=FuelPredictionResponse)
async def predict_fuel(request: FuelPredictionRequest, db=Depends(get_db)):
    result = predict_fuel_consumption(
        distance_km=request.distance_km, vehicle_type=request.vehicle_type.value,
        load_weight_kg=request.load_weight_kg, road_type=request.road_type.value,
        average_speed_kmh=request.average_speed_kmh,
        temperature_celsius=request.temperature_celsius, ac_usage=request.ac_usage,
    )
    return FuelPredictionResponse(**result)
