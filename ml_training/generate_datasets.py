"""
Sudarshan AI — Synthetic Indian Logistics Dataset Generator
Calibrated to Indian logistics: INR, km, Indian cities, NH routes
"""
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random, json, os

np.random.seed(42); random.seed(42)

CITIES = ['Mumbai','Delhi','Bengaluru','Chennai','Kolkata','Hyderabad','Pune','Ahmedabad',
          'Jaipur','Lucknow','Surat','Nagpur','Indore','Bhopal','Patna','Kochi',
          'Chandigarh','Visakhapatnam','Coimbatore','Ranchi']
VEHICLE_TYPES = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']
WEATHER = ['Clear','Cloudy','Rain','Heavy Rain','Fog','Hail']
TRAFFIC = ['Low','Moderate','High','Severe']
GOODS   = ['FMCG','Electronics','Pharmaceuticals','Textiles','Auto Parts',
           'Agricultural Produce','Steel','Cement','Cold Chain','E-Commerce']
STATES  = {'Mumbai':'Maharashtra','Delhi':'Delhi','Bengaluru':'Karnataka',
           'Chennai':'Tamil Nadu','Kolkata':'West Bengal','Hyderabad':'Telangana',
           'Pune':'Maharashtra','Ahmedabad':'Gujarat','Jaipur':'Rajasthan',
           'Lucknow':'Uttar Pradesh','Surat':'Gujarat','Nagpur':'Maharashtra',
           'Indore':'Madhya Pradesh','Bhopal':'Madhya Pradesh','Patna':'Bihar',
           'Kochi':'Kerala','Chandigarh':'Punjab','Visakhapatnam':'Andhra Pradesh',
           'Coimbatore':'Tamil Nadu','Ranchi':'Jharkhand'}
DIST_MAP = {('Mumbai','Delhi'):1415,('Delhi','Kolkata'):1472,('Mumbai','Bengaluru'):980,
            ('Chennai','Hyderabad'):627,('Delhi','Jaipur'):268,('Kolkata','Patna'):572,
            ('Mumbai','Pune'):148,('Ahmedabad','Surat'):265,('Delhi','Lucknow'):549,
            ('Bengaluru','Chennai'):346,('Mumbai','Nagpur'):835,('Hyderabad','Bengaluru'):574,
            ('Delhi','Chandigarh'):244,('Mumbai','Ahmedabad'):524,('Chennai','Coimbatore'):495}
def get_dist(a,b):
    return DIST_MAP.get((a,b), DIST_MAP.get((b,a), int(np.random.uniform(200,1500))))

# Normalized 24-hour departure probability
HOUR_PROB = [0.0192,0.0192,0.0192,0.0192,0.0288,0.0385,0.0577,0.0769,0.0769,0.0577,
             0.0481,0.0385,0.0385,0.0385,0.0385,0.0481,0.0577,0.0673,0.0577,0.0481,
             0.0385,0.0288,0.0192,0.0192]
# Ensure sums to 1
HOUR_PROB = [x/sum(HOUR_PROB) for x in HOUR_PROB]

os.makedirs('/home/claude/PLOS/ml_training/data', exist_ok=True)
print("Generating datasets...")

# ── DATASET 1: DELIVERY PERFORMANCE (50,000) ─────────────────────────────────
print("  → Dataset 1: Delivery Performance (50,000 rows)...")
WRISK = {'Clear':0,'Cloudy':0.03,'Rain':0.12,'Heavy Rain':0.22,'Fog':0.18,'Hail':0.25}
TRISK = {'Low':-0.03,'Moderate':0.05,'High':0.15,'Severe':0.32}
rows = []
for i in range(50000):
    src   = random.choice(CITIES)
    dst   = random.choice([c for c in CITIES if c != src])
    dist  = get_dist(src, dst)
    vtype = random.choice(VEHICLE_TYPES)
    wthr  = np.random.choice(WEATHER, p=[0.45,0.20,0.15,0.08,0.07,0.05])
    traf  = np.random.choice(TRAFFIC, p=[0.20,0.40,0.28,0.12])
    exp   = int(np.random.uniform(1,20))
    wt    = int(np.random.uniform(500,20000))
    hour  = int(np.random.choice(24, p=HOUR_PROB))

    dp = 0.10 + WRISK[wthr] + TRISK[traf]
    if dist>1200: dp+=0.16
    elif dist>800: dp+=0.10
    elif dist>400: dp+=0.05
    dp -= min(exp*0.008,0.12)
    if wt>15000: dp+=0.09
    if hour in [8,9,10,17,18,19,20]: dp+=0.06
    dp = max(0.02, min(0.97, dp + np.random.normal(0, 0.04)))
    delayed = int(np.random.random() < dp)
    rows.append({'shipment_id':f'SH-{i+10000:06d}','source_city':src,'destination_city':dst,
        'state':STATES.get(src,'Maharashtra'),'distance_km':dist,'vehicle_type':vtype,
        'package_weight_kg':wt,'goods_category':random.choice(GOODS),
        'weather_condition':wthr,'traffic_level':traf,'driver_experience_years':exp,
        'departure_hour':hour,'is_delayed':delayed,
        'delay_minutes':int(np.random.exponential(45)) if delayed else 0,
        'on_time_probability':round(1-dp,4),
        'freight_cost_inr':int(dist*random.uniform(18,32)),
        'fuel_used_litres':round(dist/100*{'Mini Truck':10,'Light Commercial':12,'Medium Truck':18,'Heavy Truck':28,'Container Truck':32,'Refrigerated':34}[vtype]*random.uniform(0.9,1.1),1),
        'date':(datetime(2022,1,1)+timedelta(days=i//140)).strftime('%Y-%m-%d')})
df1 = pd.DataFrame(rows)
df1.to_csv('/home/claude/PLOS/ml_training/data/delivery_performance.csv', index=False)
print(f"    ✅ {len(df1):,} rows | delay rate: {df1.is_delayed.mean()*100:.1f}% | avg dist: {df1.distance_km.mean():.0f}km")

# ── DATASET 2: FUEL CONSUMPTION (30,000) ─────────────────────────────────────
print("  → Dataset 2: Fuel Consumption (30,000 rows)...")
BR = {'Mini Truck':10,'Light Commercial':12,'Medium Truck':18,'Heavy Truck':28,'Container Truck':32,'Refrigerated':34}
RM = {'National Highway (NH)':1.0,'State Highway':1.08,'Mixed Urban-Highway':1.18,'City Roads':1.38,'Ghat/Mountain Road':1.32}
EW = {'Mini Truck':1200,'Light Commercial':2000,'Medium Truck':6000,'Heavy Truck':12000,'Container Truck':16000,'Refrigerated':14000}
rows2=[]
for i in range(30000):
    vt=random.choice(VEHICLE_TYPES); dist=int(np.random.uniform(100,2000))
    spd=int(np.random.uniform(40,90)); tmp=int(np.random.uniform(18,46))
    ac=random.random()>0.4; rd=random.choice(list(RM.keys()))
    load=int(np.random.uniform(EW[vt]*0.3,EW[vt]*2.2))
    lf=1+max(0,(load-EW[vt])/EW[vt])*0.18
    sf=1+((spd-80)/80)**1.6*0.14 if spd>80 else 1+(80-spd)/80*0.04
    tf=1+(0.08 if tmp>38 and ac else 0)+(0.04 if tmp>42 else 0)
    er=BR[vt]*RM[rd]*lf*sf*tf; total=max(1.0,round((dist/100)*er*(1+np.random.normal(0,0.03)),1))
    dprice=round(np.random.uniform(88,97),2)
    rows2.append({'vehicle_type':vt,'distance_km':dist,'average_speed_kmh':spd,
        'temperature_celsius':tmp,'ac_usage':int(ac),'road_type':rd,'load_weight_kg':load,
        'total_fuel_litres':total,'fuel_per_100km':round(total/dist*100,2),
        'co2_kg':round(total*2.65,1),'diesel_price_inr':dprice,
        'total_cost_inr':round(total*dprice),
        'efficiency':('Excellent' if er<BR[vt]*0.92 else 'Good' if er<BR[vt] else 'Average' if er<BR[vt]*1.10 else 'Poor')})
df2=pd.DataFrame(rows2)
df2.to_csv('/home/claude/PLOS/ml_training/data/fuel_consumption.csv',index=False)
print(f"    ✅ {len(df2):,} rows | avg fuel/100km: {df2.fuel_per_100km.mean():.1f}L | avg cost: ₹{df2.total_cost_inr.mean():.0f}")

# ── DATASET 3: FLEET MAINTENANCE (20,000) ────────────────────────────────────
print("  → Dataset 3: Fleet Maintenance (20,000 rows)...")
rows3=[]
for i in range(20000):
    age=int(np.random.uniform(0,12)); km=int(np.random.uniform(5000,350000))
    dsvc=int(np.random.uniform(0,120)); et=float(np.clip(np.random.normal(90,12),75,135))
    tp=float(np.clip(np.random.normal(100,12),60,120)); bv=float(np.clip(np.random.normal(12.8,0.8),11.0,14.4))
    op=float(np.clip(np.random.normal(65,25),5,100)); bp=float(np.clip(np.random.normal(60,28),3,100))
    vt=random.choice(VEHICLE_TYPES)
    er=min(1.0,max(0,(et-90)/30)*0.6+(km/300000)*0.2+(age/12)*0.15)
    tr=min(1.0,max(0,(100-tp)/30)*0.5+(km/100000)*0.3)
    br_=min(1.0,max(0,(12.6-bv)/1.5)*0.6+(age/8)*0.25)
    bkr=min(1.0,max(0,(40-bp)/40)*0.7)
    or_=min(1.0,max(0,(30-op)/30)*0.4+(dsvc/90)*0.4)
    ov=er*0.35+tr*0.22+br_*0.16+bkr*0.20+or_*0.07
    rows3.append({'vehicle_id':f'VH-{i:05d}','vehicle_type':vt,'age_years':age,'mileage_km':km,
        'days_since_service':dsvc,'engine_temp_celsius':round(et,1),'tyre_pressure_psi':round(tp,1),
        'battery_voltage':round(bv,2),'oil_level_percent':round(op,1),'brake_pad_percent':round(bp,1),
        'engine_risk':round(er,4),'tyre_risk':round(tr,4),'battery_risk':round(br_,4),
        'brake_risk':round(bkr,4),'oil_risk':round(or_,4),
        'overall_risk':round(ov,4),'health_score':round((1-ov)*100,1),
        'risk_class':('Critical' if ov>=0.65 else 'High' if ov>=0.40 else 'Medium' if ov>=0.22 else 'Low'),
        'maintenance_required':int(ov>=0.40),'repair_cost_inr':int(ov*150000)})
df3=pd.DataFrame(rows3)
df3.to_csv('/home/claude/PLOS/ml_training/data/fleet_maintenance.csv',index=False)
print(f"    ✅ {len(df3):,} rows | critical rate: {(df3.risk_class=='Critical').mean()*100:.1f}% | avg health: {df3.health_score.mean():.1f}")

# ── DATASET 4: DEMAND FORECASTING (3 years daily) ────────────────────────────
print("  → Dataset 4: Demand Forecasting (1,095 days × 6 warehouses)...")
WH={'W-1':'Mumbai','W-2':'Delhi','W-3':'Bengaluru','W-4':'Chennai','W-5':'Kolkata','W-6':'Hyderabad'}
BO={'W-1':320,'W-2':280,'W-3':410,'W-4':350,'W-5':190,'W-6':230}
FESTS=[(datetime(2023,10,24),1.42),(datetime(2024,11,1),1.42),(datetime(2023,9,19),1.30),
       (datetime(2024,9,7),1.30),(datetime(2023,3,8),1.18),(datetime(2024,3,25),1.18),
       (datetime(2023,8,28),1.35),(datetime(2024,8,19),1.35),(datetime(2023,12,25),1.24),
       (datetime(2024,12,25),1.24)]
def fmult(dt):
    for fd,m in FESTS:
        diff=abs((dt-fd).days)
        if diff<=14: return 1+(m-1)*max(0,(14-diff)/14)
    return 1.0
WEEKLY=[0.85,1.05,1.02,1.08,1.20,1.15,0.75]
rows4=[]
start=datetime(2022,1,1)
for wid,wcity in WH.items():
    for di in range(1095):
        dt=start+timedelta(days=di)
        base=BO[wid]; trend=0.8*(di/365)
        seasonal=WEEKLY[dt.weekday()]*fmult(dt)
        mfactor=1.0+0.15*np.sin((dt.month-6)*np.pi/6)
        noise=np.random.normal(0,0.08)
        orders=max(20,int((base+trend)*seasonal*mfactor*(1+noise)))
        rows4.append({'date':dt.strftime('%Y-%m-%d'),'warehouse_id':wid,'city':wcity,
            'day_of_week':dt.weekday(),'month':dt.month,'quarter':(dt.month-1)//3+1,
            'is_weekend':int(dt.weekday()>=5),'festival_multiplier':round(fmult(dt),3),
            'orders':orders,'lower_bound':int(orders*0.88),'upper_bound':int(orders*1.12)})
df4=pd.DataFrame(rows4)
df4.to_csv('/home/claude/PLOS/ml_training/data/demand_forecasting.csv',index=False)
print(f"    ✅ {len(df4):,} rows | avg orders: {df4.orders.mean():.0f}/day | festival peaks: {(df4.festival_multiplier>1.1).mean()*100:.1f}%")

# ── DATASET 5: ROUTE EFFICIENCY (15,000) ─────────────────────────────────────
print("  → Dataset 5: Route Efficiency (15,000 rows)...")
rows5=[]
for i in range(15000):
    src=random.choice(CITIES); dst=random.choice([c for c in CITIES if c!=src])
    dist=get_dist(src,dst); vt=random.choice(VEHICLE_TYPES)
    load=int(np.random.uniform(500,20000)); algo=random.choice(['A*','Dijkstra','Genetic Algorithm','VRP Solver'])
    spd=int(np.random.uniform(50,80))
    fb={'Mini Truck':10,'Light Commercial':12,'Medium Truck':18,'Heavy Truck':28,'Container Truck':32,'Refrigerated':34}[vt]
    fo=round((dist/100)*fb*(0.88+np.random.uniform(0,0.10)),1)
    fu=round(fo*(1.10+np.random.uniform(0,0.10)),1)
    toll=round(dist*0.85*(1+np.random.uniform(-0.1,0.1)))
    rows5.append({'source':src,'destination':dst,'distance_km':dist,'vehicle_type':vt,
        'cargo_weight_kg':load,'algorithm':algo,'avg_speed_kmh':spd,
        'travel_time_hours':round(dist/spd+np.random.uniform(0,2),2),
        'fuel_optimized':fo,'fuel_unoptimized':fu,
        'fuel_saving_pct':round((fu-fo)/fu*100,2),'co2_saved_kg':round((fu-fo)*2.65,2),
        'toll_inr':toll,'total_cost_inr':int(fo*92.5+toll)})
df5=pd.DataFrame(rows5)
df5.to_csv('/home/claude/PLOS/ml_training/data/route_efficiency.csv',index=False)
print(f"    ✅ {len(df5):,} rows | avg fuel saving: {df5.fuel_saving_pct.mean():.1f}% | avg dist: {df5.distance_km.mean():.0f}km")

# Summary
total_rows = len(df1)+len(df2)+len(df3)+len(df4)+len(df5)
print(f"\n✅ Total: {total_rows:,} training samples across 5 datasets")
for f in sorted(os.listdir('/home/claude/PLOS/ml_training/data/')):
    sz=os.path.getsize(f'/home/claude/PLOS/ml_training/data/{f}')
    print(f"  📄 {f}: {sz/1024:.0f}KB")
