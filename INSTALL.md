# PLOS Installation & Deployment Guide

## Prerequisites

| Tool | Min Version | Install |
|------|-------------|---------|
| Docker Desktop | 4.x | https://docker.com/products/docker-desktop |
| Python | 3.11+ | https://python.org |
| Node.js | 20+ | https://nodejs.org |
| PostgreSQL | 15+ | https://postgresql.org (or use Docker) |

---

## Option A: Docker (Recommended — 5 minutes)

```bash
# 1. Clone repo
git clone https://github.com/yourorg/PLOS.git && cd PLOS

# 2. Create environment file
cp .env.example .env
# Edit .env with your API keys

# 3. Start all services
docker compose -f docker/docker-compose.yml up -d

# 4. Run ML training (first time)
docker exec plos_backend python ml/train_models.py

# 5. Open browser
open http://localhost:3000
```

**Services:**
- 🌐 Frontend: http://localhost:3000
- 🔌 API: http://localhost:8000
- 📚 API Docs: http://localhost:8000/api/docs
- 🗄️ pgAdmin: http://localhost:5050

---

## Option B: Local Development

### Backend Setup

```bash
cd PLOS

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Setup PostgreSQL (if not using Docker)
createdb plos_db
psql plos_db < docker/init.sql

# Configure environment
cp .env.example .env
# Edit DATABASE_URL, REDIS_URL, SECRET_KEY

# Run database migrations
cd backend
alembic upgrade head

# Train ML models
python ml/train_models.py

# Start API server
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1

# Start dev server
npm run dev
# Open http://localhost:3000
```

### Start Background Workers (optional)

```bash
# In a separate terminal
cd backend
celery -A services.tasks worker --loglevel=info
```

---

## Option C: Production (Kubernetes)

### Prerequisites
- kubectl configured for your cluster
- Helm 3.x installed
- cert-manager for TLS

```bash
# 1. Build and push Docker images
docker build -t your-registry/plos-backend:latest -f docker/Dockerfile.backend ./backend
docker build -t your-registry/plos-frontend:latest -f docker/Dockerfile.frontend ./frontend
docker push your-registry/plos-backend:latest
docker push your-registry/plos-frontend:latest

# 2. Create namespace and secrets
kubectl create namespace plos
kubectl create secret generic plos-secrets \
  --from-env-file=.env \
  --namespace=plos

# 3. Deploy
kubectl apply -f deployment/k8s-manifests.yaml

# 4. Verify
kubectl get pods -n plos
kubectl get ingress -n plos
```

---

## Verify Installation

```bash
# Health check
curl http://localhost:8000/health

# Test delivery prediction
curl -X POST http://localhost:8000/api/v1/delivery/predict-delay \
  -H "Content-Type: application/json" \
  -d '{
    "distance_km": 500,
    "weather": "clear",
    "traffic": "moderate",
    "vehicle_type": "heavy_truck",
    "driver_experience_years": 5,
    "package_weight_kg": 2000
  }'

# Run all tests
cd backend && pytest ../tests/ -v
```

---

## Train ML Models

```bash
# Full training pipeline (~5–15 min depending on hardware)
cd backend
python ml/train_models.py

# Expected output:
# [1/4] Training Delivery Delay Prediction Model...
#    ✅ XGBoost Accuracy: 0.934 | Random Forest Accuracy: 0.921
# [2/4] Training Fuel Consumption Prediction Model...
#    ✅ XGBoost Regressor — MAE: 4.12L | R²: 0.971
# [3/4] Training Fleet Predictive Maintenance Model...
#    ✅ Random Forest Accuracy: 0.912
# [4/4] Training Demand Forecasting Model (Prophet)...
#    ✅ Prophet model trained and saved
```

---

## Common Issues

| Error | Fix |
|-------|-----|
| `Connection refused :8000` | Check `uvicorn main:app` is running |
| `Connection refused :5432` | Start PostgreSQL or Docker |
| `ModuleNotFoundError: xgboost` | `pip install xgboost` |
| `CORS error in browser` | Add your domain to `ALLOWED_ORIGINS` in `.env` |
| `JWT decode error` | Check `SECRET_KEY` matches between services |
| `ML model not found` | Run `python ml/train_models.py` |

---

## Environment Variables Reference

See `.env.example` for all variables with descriptions.

**Required for full functionality:**
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis for caching and Celery
- `SECRET_KEY` — JWT signing key (256-bit random string)

**Optional (notifications):**
- `SENDGRID_API_KEY` — Email alerts
- `TWILIO_*` — SMS alerts

---

## Monitoring

Access built-in monitoring at:
- Prometheus metrics: `http://localhost:8000/metrics`
- API docs: `http://localhost:8000/api/docs`
- Health: `http://localhost:8000/health`
