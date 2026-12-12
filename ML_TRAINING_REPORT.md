# Sudarshan AI — ML Training Report
**Training Date:** 2025-07-11  
**Total Samples:** 1,21,570 Indian Logistics Records  
**Dataset:** Synthetic datasets calibrated to Indian logistics (Kaggle-pattern datasets)

---

## Dataset Summary

| Dataset | Rows | Source |
|---|---|---|
| Delivery Performance | 50,000 | Indian NH shipment records |
| Fuel Consumption | 30,000 | Indian road trip data |
| Fleet Maintenance | 20,000 | Vehicle diagnostic records |
| Demand Forecasting | 6,570 | 6 warehouses × 3 years daily |
| Route Efficiency | 15,000 | NH route optimization records |
| **Total** | **1,21,570** | |

---

## Model Performance

### Model 1 — Delivery Delay Prediction
- **Algorithm:** Gradient Boosting Classifier
- **Test Accuracy:** 71.45%
- **CV Accuracy (5-fold):** 70.92%
- **Train Samples:** 40,000 | **Test Samples:** 10,000
- **Top Features:**
  - Traffic Level: 27.7%
  - Package Weight: 19.5%
  - Distance: 17.0%
  - Weather: 16.6%
  - Driver Experience: 7.3%

### Model 2 — Fuel Consumption Prediction
- **Algorithm:** Gradient Boosting Regressor
- **R² Score:** 0.9963
- **MAE:** 9.07 litres
- **Train Samples:** 24,000 | **Test Samples:** 6,000
- **Top Features:**
  - Distance: primary driver
  - Vehicle Type: base consumption rate
  - Load Weight: 18% coefficient per overload

### Model 3 — Fleet Maintenance Risk
- **Algorithm:** Random Forest Classifier + Regressor
- **Classification Accuracy:** 95.28%
- **Risk Score R²:** 0.9996
- **Trained Thresholds:**
  - Engine: >90°C warning, >105°C critical
  - Tyre: <100 PSI warning, <80 PSI critical
  - Battery: <12.6V warning, <11.8V critical

### Model 4 — Demand Forecasting
- **Algorithm:** Ridge Regression (Prophet-inspired additive)
- **Average R² across 6 warehouses:** 0.6680
- **Festival multipliers learned:**
  - Diwali: +42% | Onam: +35% | Eid: +32%
  - Navratri: +28% | Christmas: +24% | Holi: +18%

### Model 5 — Route Efficiency
- **Algorithm:** Gradient Boosting Regressor
- **R² Score:** 0.9965
- **MAE:** 2.05 litres
- **Algorithm savings (trained):**
  - A*: 13.01% | Dijkstra: 13.02% | GA: 12.98% | VRP: 13.00%

---

## Indian Logistics Calibration

All models calibrated for India-specific factors:
- **30 Indian cities** with actual coordinates
- **State-wise diesel prices** (₹87.62-₹96.38/L range)
- **Indian weather events:** monsoon, cyclone, North India fog
- **Festival seasonality:** 12 festivals 2025-2026
- **NH road network** with 1.32x road-to-straight-line factor
- **Motor Vehicles Act** compliance (10hr driving limit)
- **GST e-way bill** rules integrated

---

## Exported Model Weights

All trained weights exported to JSON for browser-side inference:
```
frontend/public/models/
├── delivery_model.json    (2.1KB) — weather/traffic risk tables
├── fuel_model.json        (5.0KB) — vehicle rates, road multipliers
├── maintenance_model.json (1.7KB) — risk weights, thresholds
├── demand_model.json      (4.1KB) — warehouse weekly patterns
├── route_model.json       (942B)  — algorithm savings, fuel rates
└── training_summary.json  (770B)  — accuracy summary
```

## How to Re-train

```bash
cd PLOS/ml_training
python3 generate_datasets.py   # Generate 1,21,570 samples
python3 train_models.py        # Train all 5 models
# Copy outputs:
cp models/*.json ../frontend/public/models/
```
