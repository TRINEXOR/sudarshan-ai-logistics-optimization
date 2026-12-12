from fastapi import APIRouter, Depends
from models.schemas import RouteOptimizationRequest, RouteOptimizationResponse
from ml.route_engine import optimize_route
from database.connection import get_db

router = APIRouter()

@router.post("/optimize-route", response_model=RouteOptimizationResponse)
async def optimize(request: RouteOptimizationRequest, db=Depends(get_db)):
    result = optimize_route(
        source=request.source, destination=request.destination,
        algorithm=request.algorithm.value, vehicle_type=request.vehicle_type.value,
        cargo_weight_kg=request.cargo_weight_kg, priority=request.priority,
        avoid_tolls=request.avoid_tolls,
    )
    return RouteOptimizationResponse(**result)
