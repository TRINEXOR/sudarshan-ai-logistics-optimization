-- Sudarshan AI — Supabase Database Schema
-- Run in: https://app.supabase.com → SQL Editor → New Query

create extension if not exists "uuid-ossp";

-- User Profiles
create table if not exists user_profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  mobile         text unique not null,
  company_name   text not null,
  contact_person text not null,
  city           text not null,
  created_at     timestamptz default now()
);
alter table user_profiles enable row level security;
create policy "own_profile_select" on user_profiles for select using (auth.uid()=id);
create policy "own_profile_update" on user_profiles for update using (auth.uid()=id);
create policy "own_profile_insert" on user_profiles for insert with check (auth.uid()=id);

-- Shipments
create table if not exists shipments (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid references auth.users(id) on delete cascade,
  shipment_id  text, source text, destination text,
  distance_km  numeric, vehicle_type text, weight_kg numeric,
  status       text default 'In Transit',
  driver_name  text, driver_phone text, vehicle_id text,
  eway_bill    text, notes text, eta text,
  created_at   timestamptz default now()
);
alter table shipments enable row level security;
create policy "own_shipments" on shipments for all using (auth.uid()=user_id);

-- Vehicles
create table if not exists vehicles (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid references auth.users(id) on delete cascade,
  vehicle_id          text, type text, registration_state text,
  driver_name         text, route text, health_score numeric,
  engine_temp         numeric, tyre_psi numeric, battery_volt numeric,
  oil_level           numeric, brake_pad numeric, mileage numeric,
  age_years           numeric, days_since_service numeric,
  status              text default 'Active',
  added_at            timestamptz default now()
);
alter table vehicles enable row level security;
create policy "own_vehicles" on vehicles for all using (auth.uid()=user_id);

-- Warehouses
create table if not exists warehouses (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid references auth.users(id) on delete cascade,
  warehouse_id text, name text, city text, state text,
  capacity_mt  numeric, current_mt numeric,
  added_at     timestamptz default now()
);
alter table warehouses enable row level security;
create policy "own_warehouses" on warehouses for all using (auth.uid()=user_id);

-- Predictions log
create table if not exists predictions (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade,
  type       text, input jsonb, result jsonb,
  created_at timestamptz default now()
);
alter table predictions enable row level security;
create policy "own_predictions" on predictions for all using (auth.uid()=user_id);
