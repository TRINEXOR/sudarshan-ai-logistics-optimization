from fastapi import APIRouter, Depends
from models.schemas import DeliveryPredictionRequest, DeliveryPredictionResponse
from ml.delivery_model import predict_delivery_delay
from database.connection import get_db

router = APIRouter()

@router.post("/predict-delay", response_model=DeliveryPredictionResponse)
async def predict_delay(request: DeliveryPredictionRequest, db=Depends(get_db)):
    result = predict_delivery_delay(
        distance_km=request.distance_km, weather=request.weather.value,
        traffic=request.traffic.value, vehicle_type=request.vehicle_type.value,
        driver_experience=request.driver_experience_years,
        weight_kg=request.package_weight_kg,
        departure_hour=request.departure_hour or 9, is_express=request.is_express,
    )
    return DeliveryPredictionResponse(**result)
