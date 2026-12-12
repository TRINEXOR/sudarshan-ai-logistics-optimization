"""
PLOS - Predictive Logistics Operations Optimization System
FastAPI Backend - Main Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
import uvicorn
import logging
from contextlib import asynccontextmanager

from api.routes import delivery, route_optimization, fuel, maintenance, demand, auth, analytics
from database.connection import init_db

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 PLOS Backend starting...")
    try:
        await init_db()
        logger.info("✅ Database initialized")
    except Exception as e:
        logger.warning(f"DB init skipped (no DB configured): {e}")
    yield
    logger.info("🛑 PLOS Backend shutting down")


app = FastAPI(
    title="PLOS – Predictive Logistics Operations Optimization System",
    description="AI-Powered Smart Logistics and Supply Chain Optimization Platform",
    version="3.2.1",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

app.add_middleware(CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.include_router(auth.router,                  prefix="/api/v1/auth",      tags=["Auth"])
app.include_router(delivery.router,              prefix="/api/v1/delivery",  tags=["Delivery"])
app.include_router(route_optimization.router,    prefix="/api/v1/route",     tags=["Route"])
app.include_router(fuel.router,                  prefix="/api/v1/fuel",      tags=["Fuel"])
app.include_router(maintenance.router,           prefix="/api/v1/fleet",     tags=["Fleet"])
app.include_router(demand.router,                prefix="/api/v1/demand",    tags=["Demand"])
app.include_router(analytics.router,             prefix="/api/v1/analytics", tags=["Analytics"])


@app.get("/", tags=["Health"])
async def root():
    return {"system": "PLOS", "status": "operational", "version": "3.2.1"}

@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "services": {"api": "up", "ml_models": "loaded"}}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
