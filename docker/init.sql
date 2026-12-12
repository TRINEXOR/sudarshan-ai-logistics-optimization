-- PLOS India Database Initialization
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN CREATE TYPE user_role AS ENUM ('admin','manager','operator','viewer'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE shipment_status AS ENUM ('pending','in_transit','delivered','delayed','cancelled','at_risk'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE vehicle_status AS ENUM ('active','maintenance','idle','breakdown'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL, role user_role DEFAULT 'operator',
    is_active BOOLEAN DEFAULT TRUE, last_login TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS warehouses (
    id SERIAL PRIMARY KEY, warehouse_id VARCHAR(20) UNIQUE NOT NULL, name VARCHAR(200) NOT NULL,
    city VARCHAR(100) NOT NULL, state VARCHAR(100), country VARCHAR(100) DEFAULT 'India',
    latitude DOUBLE PRECISION, longitude DOUBLE PRECISION,
    capacity_mt DOUBLE PRECISION NOT NULL, current_utilization_percent DOUBLE PRECISION DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE, created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS vehicles (
    id SERIAL PRIMARY KEY, vehicle_id VARCHAR(20) UNIQUE NOT NULL, type VARCHAR(50) NOT NULL,
    status vehicle_status DEFAULT 'active', fuel_level_percent DOUBLE PRECISION DEFAULT 100,
    health_score DOUBLE PRECISION DEFAULT 100, total_mileage_km DOUBLE PRECISION DEFAULT 0,
    engine_temp_celsius DOUBLE PRECISION, tyre_pressure_psi DOUBLE PRECISION,
    battery_voltage DOUBLE PRECISION, oil_level_percent DOUBLE PRECISION DEFAULT 100,
    brake_pad_percent DOUBLE PRECISION DEFAULT 100,
    last_maintenance_date TIMESTAMPTZ, next_maintenance_due TIMESTAMPTZ,
    current_latitude DOUBLE PRECISION, current_longitude DOUBLE PRECISION,
    registration_state VARCHAR(2), created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS deliveries (
    id SERIAL PRIMARY KEY, shipment_id VARCHAR(50) UNIQUE NOT NULL,
    source VARCHAR(200) NOT NULL, destination VARCHAR(200) NOT NULL,
    distance_km DOUBLE PRECISION NOT NULL, status shipment_status DEFAULT 'pending',
    vehicle_id INTEGER REFERENCES vehicles(id), package_weight_kg DOUBLE PRECISION,
    scheduled_departure TIMESTAMPTZ, estimated_arrival TIMESTAMPTZ, actual_arrival TIMESTAMPTZ,
    delay_minutes INTEGER DEFAULT 0, weather_condition VARCHAR(50), traffic_level VARCHAR(50),
    eway_bill_number VARCHAR(50), gstin VARCHAR(15), created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY, prediction_id VARCHAR(50) UNIQUE NOT NULL DEFAULT uuid_generate_v4()::TEXT,
    model_type VARCHAR(50) NOT NULL, input_data JSONB NOT NULL, result JSONB NOT NULL,
    confidence_score DOUBLE PRECISION, user_id INTEGER REFERENCES users(id), created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY, alert_type VARCHAR(50) NOT NULL, category VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL, message TEXT NOT NULL, entity_id VARCHAR(50),
    is_read BOOLEAN DEFAULT FALSE, is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
CREATE INDEX IF NOT EXISTS idx_predictions_model  ON predictions(model_type);
CREATE INDEX IF NOT EXISTS idx_alerts_unread       ON alerts(is_read) WHERE is_read=FALSE;
CREATE INDEX IF NOT EXISTS idx_vehicles_status     ON vehicles(status);

-- Seed: Users
INSERT INTO users(name,email,hashed_password,role) VALUES
    ('Admin User','admin@plos.in','$2b$12$placeholder_admin','admin'),
    ('Operations Manager','ops@plos.in','$2b$12$placeholder_ops','manager'),
    ('Fleet Manager','fleet@plos.in','$2b$12$placeholder_fleet','operator')
ON CONFLICT(email) DO NOTHING;

-- Seed: Indian Warehouses
INSERT INTO warehouses(warehouse_id,name,city,state,capacity_mt,current_utilization_percent,latitude,longitude) VALUES
    ('W-1','Mumbai Central Distribution Hub','Mumbai','Maharashtra',80000,78,19.0760,72.8777),
    ('W-2','Delhi NCR Logistics Centre','Delhi','Delhi NCR',60000,65,28.6139,77.2090),
    ('W-3','Bengaluru Tech Logistics Park','Bengaluru','Karnataka',55000,92,12.9716,77.5946),
    ('W-4','Chennai Port Warehouse','Chennai','Tamil Nadu',45000,54,13.0827,80.2707),
    ('W-5','Kolkata Eastern Hub','Kolkata','West Bengal',38000,71,22.5726,88.3639),
    ('W-6','Hyderabad Central Hub','Hyderabad','Telangana',42000,60,17.3850,78.4867)
ON CONFLICT(warehouse_id) DO NOTHING;

-- Seed: Indian Vehicles
INSERT INTO vehicles(vehicle_id,type,health_score,total_mileage_km,engine_temp_celsius,tyre_pressure_psi,battery_voltage,registration_state) VALUES
    ('TN-2241','heavy_truck',82.0,148000,112.0,95.0,12.4,'TN'),
    ('MH-1182','light_commercial',96.0,42000,87.0,106.0,13.2,'MH'),
    ('KA-0934','refrigerated',74.0,198000,91.0,82.0,12.8,'KA'),
    ('DL-3310','container_truck',91.0,89000,89.0,104.0,13.5,'DL'),
    ('GJ-2204','medium_truck',98.0,12000,85.0,108.0,13.7,'GJ'),
    ('WB-5521','heavy_truck',68.0,210000,94.0,98.0,11.7,'WB')
ON CONFLICT(vehicle_id) DO NOTHING;

-- Seed: India-specific Alerts
INSERT INTO alerts(alert_type,category,title,message,entity_id) VALUES
    ('critical','fleet','Vehicle TN-2241 Engine Warning','Engine temperature 112°C — above safe limit. Immediate service required. Chennai→Coimbatore route.','TN-2241'),
    ('warning','weather','NH-44 Heavy Rain Alert','IMD red alert: Heavy rain Nagpur–Hyderabad corridor. 22 shipments at risk.','NH-44'),
    ('info','demand','Diwali Demand Spike — W-1 Mumbai','Prophet model: +34% volume surge Oct 15-23. Pre-book vehicles and reorder SKUs.','W-1'),
    ('critical','fleet','Tyre Blowout Risk: KA-0934','Tyre pressure 82 PSI — critical low. Blowout risk on Mysuru expressway.','KA-0934'),
    ('warning','compliance','GST E-Way Bill Expiry: 6 Shipments','6 shipments have e-way bills expiring in 4 hours. Renew at GSTN portal.','EWBILLS')
ON CONFLICT DO NOTHING;
