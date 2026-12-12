from fastapi import APIRouter, Depends, Query
from models.schemas import AnalyticsSummaryResponse
from database.connection import get_db

router = APIRouter()

@router.get("/summary", response_model=AnalyticsSummaryResponse)
async def analytics_summary(period: str = Query("monthly"), db=Depends(get_db)):
    return AnalyticsSummaryResponse(
        period=period, total_deliveries=12847, on_time_rate=94.2,
        avg_delivery_time_hours=26.4, total_fuel_liters=89240,
        total_cost_usd=1284700, cost_savings_usd=84200,
        fuel_savings_liters=12840, delay_reduction_percent=31.0, fleet_health_avg=94.2,
        top_routes=[{"route":"NYC→LA","deliveries":1241,"on_time_pct":96.2}],
        daily_performance=[{"day":"Mon","on_time":182,"delayed":12},{"day":"Tue","on_time":195,"delayed":8}]
    )
