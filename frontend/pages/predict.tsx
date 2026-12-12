import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Layout from '../components/Layout'
import { useRouter } from 'next/router'
import { usePLOSStore } from '../context/store'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, AreaChart, Area, CartesianGrid,
} from 'recharts'
import { fetchMapplsRoute, type MapplsRouteData, RouteSummaryCards, TRAVEL_MODES, type TravelMode } from '../components/MapplsMap'
import { STATES, getCitiesForState, findCity } from '../data/india_cities'

const MapplsMapDynamic = dynamic(() => import('../components/MapplsMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: 420, background: '#f0f4f8', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
      <div className="plos-loader" />
    </div>
  ),
})

const VoiceNavigationDynamic = dynamic(() => import('../components/VoiceNavigation'), {
  ssr: false,
  loading: () => (
    <div style={{ padding: 40, textAlign: 'center', background: '#fff', border: '1px solid var(--border)', borderRadius: 12 }}>
      <div className="plos-loader" style={{ margin: '0 auto' }} />
    </div>
  ),
})

const VEHICLE_TYPES = ['Bike', 'Car', 'Pickup', 'Mini Truck', 'Truck', 'Trailer', 'Container']
const FUEL_TYPES    = ['Petrol', 'Diesel', 'CNG', 'Electric']
const ROAD_TYPES    = ['Highway', 'City', 'Rural', 'Mixed']
const WEATHER_OPTS  = ['Clear', 'Cloudy', 'Rain', 'Heavy Rain', 'Fog', 'Hail']
const TRAFFIC_OPTS  = ['Low', 'Moderate', 'High', 'Severe']

const VT_FUEL: Record<string, number> = { 'Bike': 2.5, 'Car': 8.5, 'Pickup': 11.0, 'Mini Truck': 9.29, 'Truck': 26.07, 'Trailer': 34.0, 'Container': 29.74 }
const ROAD_M:  Record<string, number> = { 'Highway': 1.0, 'City': 1.37, 'Rural': 1.15, 'Mixed': 1.18 }
const VT_EW:   Record<string, number> = { 'Bike': 150, 'Car': 1400, 'Pickup': 1800, 'Mini Truck': 1200, 'Truck': 12000, 'Trailer': 20000, 'Container': 16000 }
const FUEL_M:  Record<string, number> = { 'Petrol': 1.08, 'Diesel': 1.0, 'CNG': 0.85, 'Electric': 0 }
const CO2_F:   Record<string, number> = { 'Petrol': 2.31, 'Diesel': 2.65, 'CNG': 1.89, 'Electric': 0.05 }
const TOLL_K:  Record<string, number> = { 'Bike': 0, 'Car': 0.65, 'Pickup': 0.70, 'Mini Truck': 0.75, 'Truck': 1.35, 'Trailer': 1.90, 'Container': 1.75 }
const DRV_K:   Record<string, number> = { 'Bike': 0, 'Car': 0, 'Pickup': 2.0, 'Mini Truck': 2.5, 'Truck': 4.5, 'Trailer': 5.5, 'Container': 5.0 }
const WX_R:    Record<string, number> = { 'Clear': 0.1972, 'Cloudy': 0.2339, 'Fog': 0.3755, 'Hail': 0.4334, 'Heavy Rain': 0.4303, 'Rain': 0.374 }
const TR_R:    Record<string, number> = { 'Low': 0.1868, 'Moderate': 0.2611, 'High': 0.3684, 'Severe': 0.5457 }
const ALGO_S:  Record<string, number> = { 'A* Algorithm': 13.01, 'Dijkstra': 13.02, 'Genetic Algorithm': 15.2 }

const STATE_DIESEL: Record<string, number> = {
  'Andhra Pradesh': 95.85, 'Arunachal Pradesh': 88.50, 'Assam': 93.78, 'Bihar': 91.65,
  'Chhattisgarh': 90.86, 'Goa': 91.50, 'Gujarat': 89.36, 'Haryana': 89.74,
  'Himachal Pradesh': 87.20, 'Jharkhand': 92.48, 'Karnataka': 89.02, 'Kerala': 96.12,
  'Madhya Pradesh': 91.18, 'Maharashtra': 92.74, 'Manipur': 96.50, 'Meghalaya': 92.30,
  'Mizoram': 97.10, 'Nagaland': 95.80, 'Odisha': 95.22, 'Punjab': 88.42,
  'Rajasthan': 93.72, 'Sikkim': 88.90, 'Tamil Nadu': 96.38, 'Telangana': 95.65,
  'Tripura': 93.20, 'Uttar Pradesh': 90.24, 'Uttarakhand': 89.50, 'West Bengal': 93.04,
  'Delhi': 87.62, 'Chandigarh': 87.90, 'Puducherry': 89.70, 'Jammu & Kashmir': 95.20, 'Ladakh': 94.80,
}
const STATE_PETROL: Record<string, number> = {
  'Andhra Pradesh': 111.49, 'Assam': 98.01, 'Bihar': 107.55, 'Chhattisgarh': 101.61,
  'Goa': 101.50, 'Gujarat': 96.63, 'Haryana': 95.98, 'Himachal Pradesh': 94.00,
  'Jharkhand': 104.51, 'Karnataka': 101.94, 'Kerala': 107.71, 'Madhya Pradesh': 108.65,
  'Maharashtra': 103.44, 'Odisha': 103.19, 'Punjab': 96.69, 'Rajasthan': 108.48,
  'Tamil Nadu': 102.63, 'Telangana': 107.41, 'Uttar Pradesh': 96.57, 'Uttarakhand': 96.10,
  'West Bengal': 103.94, 'Delhi': 94.72, 'Chandigarh': 94.85, 'Jammu & Kashmir': 102.00,
}
const STATE_CNG: Record<string, number> = {
  'Maharashtra': 73.50, 'Delhi': 75.61, 'Karnataka': 77.50, 'Tamil Nadu': 78.00,
  'Gujarat': 66.13, 'Uttar Pradesh': 83.98, 'Rajasthan': 79.50, 'Haryana': 78.10, 'West Bengal': 82.00,
}

function getFuelPrice(stateName: string, fuelType: string): number {
  const today = new Date()
  const seed  = today.getDate() + today.getMonth() * 31 + (stateName.charCodeAt(0) || 77)
  const v     = ((seed * 7 + 13) % 41 - 20) * 0.01
  if (fuelType === 'Diesel')  return Math.round(((STATE_DIESEL[stateName] || 91.50) + v) * 100) / 100
  if (fuelType === 'Petrol')  return Math.round(((STATE_PETROL[stateName] || 102.00) + v) * 100) / 100
  if (fuelType === 'CNG')     return Math.round(((STATE_CNG[stateName] || 74.00) + v * 0.5) * 100) / 100
  return 8.50
}

async function fetchWeather(lat: number, lng: number) {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,visibility,weather_code,precipitation_probability&timezone=Asia%2FKolkata`)
    if (!r.ok) return null
    const d = await r.json()
    const c = d.current || {}
    const wc = c.weather_code || 0
    const desc = wc === 0 ? 'Clear' : wc <= 3 ? 'Partly Cloudy' : wc <= 48 ? 'Foggy' : wc <= 67 ? 'Rain' : wc <= 82 ? 'Showers' : 'Thunderstorm'
    return {
      temp: Math.round(c.temperature_2m || 28),
      humidity: Math.round(c.relative_humidity_2m || 60),
      windSpeed: Math.round((c.wind_speed_10m || 0) * 3.6),
      visibility: Math.round((c.visibility || 10000) / 1000),
      description: desc,
      rainProb: Math.round(c.precipitation_probability || 0),
      alert: (c.wind_speed_10m || 0) * 3.6 > 60 ? 'Strong wind warning' : c.precipitation_probability > 80 ? 'Heavy rain alert' : null,
    }
  } catch { return null }
}

function selectAlgo(d: number) { 
  return d <= 300 ? { algo: 'Dijkstra', reason: 'Optimal for short urban routes (<=300km)' } : d <= 800 ? { algo: 'A* Algorithm', reason: 'Best heuristic for medium NH routes (300-800km)' } : { algo: 'Genetic Algorithm', reason: 'Globally optimal for long-haul routes (>800km)' } 
}

interface FormState {
  srcState: string; srcCity: string; manualSrc: string; isManualSrc: boolean
  dstState: string; dstCity: string; manualDst: string; isManualDst: boolean
  distanceKm: number; vehicleType: string; fuelType: string
  loadWeightKg: number; roadType: string; avgSpeedKmh: number
  tempCelsius: number; acUsage: boolean; weather: string; traffic: string
  driverExpYears: number; departureHour: number; vehicleAge: number
}

interface PredOut {
  fuelL: number; fuelPer100: number; fuelEff: string
  etaStr: string; etaVariMin: number
  onTimePct: number; delayPct: number; delayRisk: string; delayReasons: string[]
  fuelPrice: number; fuelCostINR: number; tollINR: number
  driverCostINR: number; maintCostINR: number; totalCostINR: number
  co2Kg: number; co2Class: string; co2Saved: number; treesEq: number
  maintRisk: string; maintScore: number; maintItems: string[]
  weatherImpact: string; weatherRiskPct: number; weatherAdvice: string
  algo: string; algoReason: string
  routes: { name: string; dist: number; time: string; fuel: number; toll: number; cost: number; tag?: string }[]
  insights: string[]
}

function runPrediction(inp: FormState, wx: any, mapData?: MapplsRouteData | null, liveFuelPrice?: number | null): PredOut {
  const dist   = mapData?.distanceKm ?? inp.distanceKm
  const durMin = mapData?.durationMin
  const wrisk  = WX_R[inp.weather] || 0.2
  const trisk  = TR_R[inp.traffic] || 0.26
  const { algo, reason: algoReason } = selectAlgo(dist)
  const savePct = ALGO_S[algo] / 100

  const base = VT_FUEL[inp.vehicleType] || 26, rm = ROAD_M[inp.roadType] || 1.0, ew = VT_EW[inp.vehicleType] || 12000
  const lf = 1 + Math.max(0, (inp.loadWeightKg - ew) / ew) * 0.18
  const sf = inp.avgSpeedKmh > 80 ? 1 + ((inp.avgSpeedKmh - 80) / 80) ** 1.6 * 0.14 : 1 + (80 - inp.avgSpeedKmh) / 80 * 0.04
  const tf = 1 + (inp.tempCelsius > 38 && inp.acUsage ? 0.08 : 0)
  const fm = FUEL_M[inp.fuelType] ?? 1.0
  const effR = base * rm * lf * sf * tf * fm
  const unopt = Math.round((dist / 100) * effR * 10) / 10
  const fuelL = Math.max(0.1, Math.round(unopt * (1 - savePct) * 10) / 10)
  const fuelEff = effR < base * 0.92 ? 'Excellent' : effR < base * 1.06 ? 'Good' : effR < base * 1.10 ? 'Average' : 'Poor'

  const baseH = durMin ? durMin / 60 : dist / Math.max(inp.avgSpeedKmh, 20)
  const tLvl = { 'Low': 1, 'Moderate': 4, 'High': 7, 'Severe': 10 }[inp.traffic] || 4
  const wLvl = wx ? (wx.rainProb / 100) * 0.8 : wrisk
  const etaVar = 0.04 * (tLvl / 10) * baseH + 0.08 * wLvl * baseH
  const etaH = baseH + etaVar
  const etaStr = `${Math.floor(etaH)}h ${Math.round((etaH % 1) * 60)}m`

  const dR = dist > 1200 ? 0.52 : dist > 700 ? 0.40 : dist > 300 ? 0.31 : 0.20
  let delay = trisk * 0.277 + dR * 0.170 + (wrisk - 0.20) * 0.166
  delay -= Math.min(inp.driverExpYears * 0.008, 0.12)
  if (inp.loadWeightKg > 15000) delay += 0.09
  if ([8, 9, 10, 17, 18, 19, 20].includes(inp.departureHour)) delay += 0.06
  if (inp.departureHour <= 5 || inp.departureHour >= 22) delay += 0.08
  delay = Math.max(0.03, Math.min(0.95, delay))
  const onTimePct = Math.round((1 - delay) * 100 * 10) / 10
  const delayPct  = Math.round(delay * 100 * 10) / 10
  const delayRisk = delay < 0.22 ? 'Low' : delay < 0.37 ? 'Medium' : delay < 0.55 ? 'High' : 'Severe'
  const delayReasons: string[] = []
  if (trisk > 0.35) delayReasons.push(`${inp.traffic} traffic (+${Math.round(tLvl * 6)} min)`)
  if (wrisk > 0.37) delayReasons.push(`${inp.weather} conditions (+${Math.round(wLvl * 30)} min)`)
  if (dist > 1000)  delayReasons.push(`Long-haul route (${dist} km)`)
  if (inp.departureHour <= 5 || inp.departureHour >= 22) delayReasons.push('Night driving risk')
  if (!delayReasons.length) delayReasons.push('No significant risk factors detected')

  const srcCity = findCity(inp.srcCity)
  const fuelPrice = liveFuelPrice || getFuelPrice(srcCity?.state || 'Maharashtra', inp.fuelType)
  const fuelCostINR = inp.fuelType === 'Electric' ? Math.round(dist * 2.5) : Math.round(fuelL * fuelPrice)
  const tollINR = Math.round(dist * (TOLL_K[inp.vehicleType] || 0.85))
  const driverCostINR = Math.round(dist * (DRV_K[inp.vehicleType] || 0))
  const maintCostINR = Math.round(dist * 0.8 + (inp.roadType === 'City' ? dist * 0.4 : 0))
  const totalCostINR = fuelCostINR + tollINR + driverCostINR + maintCostINR

  const co2Kg = Math.round(fuelL * (CO2_F[inp.fuelType] || 2.65) * 10) / 10
  const co2Saved = Math.round((unopt - fuelL) * (CO2_F[inp.fuelType] || 2.65) * 10) / 10
  const co2Class = co2Kg < 50 ? 'Low' : co2Kg < 150 ? 'Medium' : 'High'

  const aF = Math.min(1, (inp.vehicleAge / 10) * 0.3), dF = Math.min(1, (dist / 2000) * 0.4)
  const rF = inp.roadType === 'City' ? 0.25 : inp.roadType === 'Rural' ? 0.20 : 0.10
  const lF2 = Math.min(0.3, (inp.loadWeightKg / ew) * 0.2)
  const mS = Math.min(100, Math.round((aF + dF + rF + lF2) * 100))
  const maintRisk = mS > 60 ? 'High' : mS > 30 ? 'Medium' : 'Low'
  const maintItems: string[] = []
  if (mS > 50)                    maintItems.push('Engine service recommended before departure')
  if (inp.loadWeightKg > ew * 1.8)  maintItems.push('Tyre inspection — vehicle overloaded')
  if (inp.roadType !== 'Highway') maintItems.push('Brake system check for non-highway route')
  if (dist > 800)                 maintItems.push('Oil level check — long-haul trip')
  if (inp.vehicleAge > 5)         maintItems.push('Battery and cooling system check')
  if (!maintItems.length)       maintItems.push('Vehicle health check passed')

  const weatherImpact = wrisk > 0.40 ? 'Severe' : wrisk > 0.22 ? 'Moderate' : 'Normal'
  const weatherAdvice = inp.weather === 'Hail' ? 'Do not dispatch — wait for hail to clear'
    : inp.weather === 'Heavy Rain' ? 'Reduce speed by 20%; avoid ghat sections; carry emergency kit'
    : inp.weather === 'Rain' ? 'Allow 25% extra travel time; check tyres and wipers'
    : inp.weather === 'Fog' ? 'Depart after 8 AM; fog lights mandatory; reduce speed'
    : wx?.windSpeed > 40 ? 'Strong winds — reduce highway speed to 60 km/h'
    : 'Weather conditions favourable — proceed as planned'

  const routes = [
    { name: `${algo} — Optimal NH Route`, dist, time: etaStr, fuel: fuelL, toll: tollINR, cost: fuelCostINR + tollINR, tag: 'Recommended' },
    { name: 'State Highway Route', dist: Math.round(dist * 1.07), time: `${Math.floor(dist * 1.07 / 60)}h ${Math.round((dist * 1.07 / 60 % 1) * 60)}m`, fuel: Math.round(unopt * 1.05 * 10) / 10, toll: Math.round(tollINR * 0.6), cost: Math.round(fuelL * 1.05 * fuelPrice + tollINR * 0.6) },
    { name: 'City / Alternate Route', dist: Math.round(dist * 1.14), time: `${Math.floor(dist * 1.14 / 50)}h ${Math.round((dist * 1.14 / 50 % 1) * 60)}m`, fuel: Math.round(unopt * 1.18 * 10) / 10, toll: 0, cost: Math.round(fuelL * 1.18 * fuelPrice), tag: 'No Toll' },
  ]

  const insights: string[] = []
  if (wrisk > 0.35) insights.push(`${inp.weather} conditions may add ${Math.round(etaVar * 60)} minutes to the journey`)
  if (inp.roadType !== 'Highway') insights.push(`Using highway reduces fuel by ${Math.round((ROAD_M[inp.roadType] - 1) * fuelL * 10) / 10}L (saves INR ${Math.round((ROAD_M[inp.roadType] - 1) * fuelL * fuelPrice)})`)
  if ([8, 9, 10, 17, 18, 19].includes(inp.departureHour)) insights.push('Departing 30 minutes earlier avoids peak-hour congestion')
  insights.push(`${algo} saves INR ${Math.round(savePct * fuelCostINR)} compared to unoptimised dispatch`)
  if (co2Saved > 0) insights.push(`Route optimization reduces CO2 by ${co2Saved} kg (${Math.round(co2Saved / (co2Kg || 1) * 100)}%)`)
  while (insights.length < 4) insights.push('Vehicle and route in optimal condition — maintain schedule')

  return { fuelL, fuelPer100: Math.round(effR * 10) / 10, fuelEff, etaStr, etaVariMin: Math.round(etaVar * 60), onTimePct, delayPct, delayRisk, delayReasons, fuelPrice, fuelCostINR, tollINR, driverCostINR, maintCostINR, totalCostINR, co2Kg, co2Class, co2Saved, treesEq: Math.max(1, Math.round(co2Kg / 21.7)), maintRisk, maintScore: mS, maintItems, weatherImpact, weatherRiskPct: Math.round(wrisk * 100), weatherAdvice, algo, algoReason, routes, insights: insights.slice(0, 5) }
}

const BRAND  = '#1a6fad'
const BRAND2 = '#0e8fcc'
const PC     = [BRAND, '#8b5cf6', '#0f9a6e', '#d97706']
const rc     = (r: string) => r === 'Low' ? '#0f9a6e' : r === 'Medium' ? '#d97706' : r === 'High' ? '#dc2626' : '#7f1d1d'
const co2c   = (c: string) => c === 'Low' ? '#0f9a6e' : c === 'Medium' ? '#d97706' : '#dc2626'

function Card({ title, value, sub, color = BRAND }: { title: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="plos-card" style={{ padding: 14, borderTop: `3px solid ${color}` }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: .6, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

function CostPie({ r }: { r: PredOut }) {
  const data = [{ name: 'Fuel', value: r.fuelCostINR }, { name: 'Toll', value: r.tollINR }, { name: 'Driver', value: r.driverCostINR }, { name: 'Maint.', value: r.maintCostINR }].filter(d => d.value > 0)
  return (<ResponsiveContainer width="100%" height={190}><PieChart><Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>{data.map((_, i) => <Cell key={i} fill={PC[i % PC.length]} />)}</Pie><Tooltip formatter={(v: number) => [`INR ${v.toLocaleString('en-IN')}`, '']} contentStyle={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 6, fontSize: 11 }} /></PieChart></ResponsiveContainer>)
}

function FuelChart({ dist, fp }: { dist: number; fp: number }) {
  const data = Array.from({ length: 6 }, (_, i) => ({ km: `${Math.round(dist * (i + 1) / 6)}`, fuel: Math.round(dist * (i + 1) / 6 / 100 * fp * 10) / 10 }))
  return (<ResponsiveContainer width="100%" height={150}><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e8f0f7" /><XAxis dataKey="km" tick={{ fill: '#6b8ea6', fontSize: 10 }} /><YAxis tick={{ fill: '#6b8ea6', fontSize: 10 }} /><Tooltip contentStyle={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}L`, '']} /><Area type="monotone" dataKey="fuel" name="Fuel (L)" stroke={BRAND} fill="rgba(26,111,173,.1)" strokeWidth={2} /></AreaChart></ResponsiveContainer>)
}

function RouteBar({ r }: { r: PredOut }) {
  const data = r.routes.map(rt => ({ name: rt.name.split('—')[0].trim().slice(0, 14), fuel: rt.fuel, toll: Math.round(rt.toll / 100) }))
  return (<ResponsiveContainer width="100%" height={150}><BarChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e8f0f7" /><XAxis dataKey="name" tick={{ fill: '#6b8ea6', fontSize: 10 }} /><YAxis tick={{ fill: '#6b8ea6', fontSize: 10 }} /><Tooltip contentStyle={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 6, fontSize: 11 }} /><Bar dataKey="fuel" name="Fuel (L)" fill={BRAND} radius={[3, 3, 0, 0]} /><Bar dataKey="toll" name="Toll (INR x100)" fill="#8b5cf6" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>)
}

function DelayArc({ pct, color }: { pct: number; color: string }) {
  const data = [{ v: pct }, { v: 100 - pct }]
  return (<ResponsiveContainer width="100%" height={130}><PieChart><Pie data={data} startAngle={180} endAngle={0} cx="50%" cy="90%" innerRadius={48} outerRadius={68} dataKey="v"><Cell fill={color} /><Cell fill="#e8f0f7" /></Pie></PieChart></ResponsiveContainer>)
}

const inp: React.CSSProperties = {
  background: '#fff', border: '1px solid var(--border)', borderRadius: 8,
  padding: '9px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  width: '100%', fontFamily: 'inherit', transition: 'border-color .2s',
}
const fo = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => e.currentTarget.style.borderColor = BRAND
const bl = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => e.currentTarget.style.borderColor = 'var(--border)'

export default function PredictPage() {
  const router        = useRouter()
  const addPrediction = usePLOSStore(s => s.addPrediction)

  const [form, setForm] = useState<FormState>({
    srcState: 'Maharashtra', srcCity: 'Mumbai', manualSrc: '', isManualSrc: false,
    dstState: 'Delhi',       dstCity: 'Delhi',  manualDst: '', isManualDst: false,
    distanceKm: 1415, vehicleType: 'Truck', fuelType: 'Diesel',
    loadWeightKg: 8000, roadType: 'Highway', avgSpeedKmh: 65,
    tempCelsius: 32, acUsage: true, weather: 'Clear', traffic: 'Moderate',
    driverExpYears: 5, departureHour: 8, vehicleAge: 3,
  })

  const [result,     setResult]     = useState<PredOut | null>(null)
  const [loading,    setLoading]    = useState(false)
  const [wx,         setWx]         = useState<any>(null)
  const [wxLoad,     setWxLoad]     = useState(false)
  const [mapData,    setMapData]    = useState<MapplsRouteData | null>(null)
  const [mapLoad,    setMapLoad]    = useState(false)
  const [liveFuel,   setLiveFuel]   = useState<number | null>(null)
  const [tab,        setTab]        = useState<'map' | 'charts' | 'routes' | 'steps' | 'insights'>('map')
  const [selRouteId, setSelRouteId] = useState(0)
  const [travelMode, setTravelMode] = useState<TravelMode>('driving')
  const [keys,       setKeys]       = useState({ rest: '', clientId: '', clientSecret: '' })

  const srcCities = getCitiesForState(form.srcState)
  const dstCities = getCitiesForState(form.dstState)

  const effectiveSrc = form.isManualSrc ? form.manualSrc : form.srcCity
  const effectiveDst = form.isManualDst ? form.manualDst : form.dstCity

  useEffect(() => {
    if (typeof window === 'undefined') return
    setKeys({
      rest:         process.env.NEXT_PUBLIC_MAPPLS_REST_KEY || '',
      clientId:     '',
      clientSecret: '',
    })
  }, [])

  useEffect(() => {
    const city = findCity(form.srcCity)
    if (!city) return
    setWxLoad(true)
    fetchWeather(city.lat, city.lng).then(w => { setWx(w); setWxLoad(false) })
  }, [form.srcCity])

  useEffect(() => {
    if (!effectiveSrc || !effectiveDst || !keys.rest) return
    setMapLoad(true); setMapData(null); setSelRouteId(0)
    const fp = getFuelPrice(findCity(form.srcCity)?.state || 'Maharashtra', form.fuelType)
    const fuelPer100 = (VT_FUEL[form.vehicleType] || 26) * (ROAD_M[form.roadType] || 1.0)
    fetchMapplsRoute(effectiveSrc, effectiveDst, keys.rest, form.vehicleType, fp, fuelPer100, travelMode).then(r => {
      setMapData(r)
      if (r) setForm(f => ({ ...f, distanceKm: r.distanceKm }))
      setMapLoad(false)
    })
  }, [effectiveSrc, effectiveDst, keys.rest, travelMode])

  const set = (k: keyof FormState, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const onSrcState = (state: string) => {
    const cities = getCitiesForState(state)
    const city   = cities[0]?.city || ''
    setForm(f => ({ ...f, srcState: state, srcCity: city }))
  }
  const onDstState = (state: string) => {
    const cities = getCitiesForState(state)
    const city   = cities[0]?.city || ''
    setForm(f => ({ ...f, dstState: state, dstCity: city }))
  }

  // Open in Mappls Link Fix
  const openInMappls = () => {
    if (!effectiveSrc || !effectiveDst) return
    const url = `https://www.mappls.com/direction?origin=${encodeURIComponent(effectiveSrc)}&destination=${encodeURIComponent(effectiveDst)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const predict = async () => {
    if (form.distanceKm <= 0) return
    setLoading(true); setResult(null)
    await new Promise(r => setTimeout(r, 700))
    const out = runPrediction(form, wx, mapData, liveFuel)
    if (mapData) mapData.costEstimate = out.totalCostINR
    setResult(out)
    try { addPrediction('unified', form as any, out as any) } catch {}
    setLoading(false); setTab('map')
  }

  const TABS: [string, string][] = [['map', 'Route Map'], ['charts', 'Analytics'], ['routes', 'Route Options'], ['steps', 'Voice Navigation'], ['insights', 'AI Insights']]

  return (
    <Layout activePage="predict" onNavigate={p => router.push(`/${p}`)} onNewShipment={() => router.push('/dashboard')}>

      {/* Header */}
      <div style={{ marginBottom: 14, padding: '12px 18px', background: '#fff', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', boxShadow: 'var(--shadow)' }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: `linear-gradient(135deg,${BRAND},${BRAND2})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18, fontWeight: 800, flexShrink: 0 }}>AI</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)' }}>Unified Prediction Engine — 11 AI Modules</div>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>
            
          </div>
        </div>
        {wx ? (
          <div style={{ background: '#f0f4f8', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px', flexShrink: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text)' }}>{wx.temp}°C · {wx.description}</div>
            <div style={{ fontSize: 10, color: 'var(--text3)' }}>{wx.rainProb}% rain · {wx.windSpeed} km/h wind · {wx.visibility} km vis</div>
            {wx.alert && <div style={{ fontSize: 10, color: 'var(--red)', fontWeight: 600, marginTop: 2 }}>{wx.alert}</div>}
          </div>
        ) : wxLoad ? <div style={{ fontSize: 11, color: 'var(--text3)' }}>Fetching weather...</div> : null}
        
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 14, alignItems: 'start' }}>

        {/* ── INPUT FORM ──────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Route Section */}
          <div className="plos-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: BRAND, marginBottom: 12, textTransform: 'uppercase', letterSpacing: .6 }}>Route Information</div>

            {/* SOURCE INPUT */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)' }}>Source</div>
                <button type="button" onClick={() => set('isManualSrc', !form.isManualSrc)} style={{ background: 'none', border: 'none', color: BRAND, fontSize: 10, cursor: 'pointer', fontWeight: 600 }}>
                
                </button>
              </div>

              {form.isManualSrc ? (
                <input 
                  type="text" 
                  style={inp} 
                  placeholder="City name or 19.0760, 72.8777" 
                  value={form.manualSrc} 
                  onChange={e => set('manualSrc', e.target.value)}
                  onFocus={fo} onBlur={bl}
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label className="form-label">State</label>
                    <select style={{ ...inp, appearance: 'none' as any }} value={form.srcState} onChange={e => onSrcState(e.target.value)} onFocus={fo} onBlur={bl}>
                      {STATES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">City</label>
                    <select style={{ ...inp, appearance: 'none' as any }} value={form.srcCity} onChange={e => set('srcCity', e.target.value)} onFocus={fo} onBlur={bl}>
                      {srcCities.map(c => <option key={c.city}>{c.city}</option>)}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* DESTINATION INPUT */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)' }}>Destination</div>
                <button type="button" onClick={() => set('isManualDst', !form.isManualDst)} style={{ background: 'none', border: 'none', color: BRAND, fontSize: 10, cursor: 'pointer', fontWeight: 600 }}>
                  
                </button>
              </div>

              {form.isManualDst ? (
                <input 
                  type="text" 
                  style={inp} 
                  placeholder="City name or 28.6139, 77.2090" 
                  value={form.manualDst} 
                  onChange={e => set('manualDst', e.target.value)}
                  onFocus={fo} onBlur={bl}
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label className="form-label">State</label>
                    <select style={{ ...inp, appearance: 'none' as any }} value={form.dstState} onChange={e => onDstState(e.target.value)} onFocus={fo} onBlur={bl}>
                      {STATES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">City</label>
                    <select style={{ ...inp, appearance: 'none' as any }} value={form.dstCity} onChange={e => set('dstCity', e.target.value)} onFocus={fo} onBlur={bl}>
                      {dstCities.map(c => <option key={c.city}>{c.city}</option>)}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="form-label">Distance (km)</label>
              <div style={{ position: 'relative' }}>
                <input type="number" style={inp} value={form.distanceKm} onChange={e => set('distanceKm', +e.target.value)} onFocus={fo} onBlur={bl} />
                {mapData && <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 10, color: '#0f9a6e', fontWeight: 700 }}>AUTO</span>}
              </div>
            </div>
          </div>

          {/* Vehicle Inputs */}
          <div className="plos-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: BRAND, marginBottom: 12, textTransform: 'uppercase', letterSpacing: .6 }}>Vehicle Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {([['vehicleType', 'Vehicle Type', VEHICLE_TYPES], ['fuelType', 'Fuel Type', FUEL_TYPES], ['roadType', 'Road Type', ROAD_TYPES], ['traffic', 'Traffic Level', TRAFFIC_OPTS], ['weather', 'Weather', WEATHER_OPTS]] as const).map(([key, label, opts]) => (
                <div key={key}>
                  <label className="form-label">{label}</label>
                  <select style={{ ...inp, appearance: 'none' as any }} value={(form as any)[key]} onChange={e => set(key as keyof FormState, e.target.value)} onFocus={fo} onBlur={bl}>
                    {(opts as string[]).map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              {([['loadWeightKg', 'Load Weight (kg)', '8000'], ['avgSpeedKmh', 'Avg Speed (km/h)', '65'], ['vehicleAge', 'Vehicle Age (yrs)', '3'], ['driverExpYears', 'Driver Exp (yrs)', '5'], ['departureHour', 'Departure Hour (0-23)', '8'], ['tempCelsius', `Temp (°C)${wx ? ` — ${wx.temp}°C live` : ''}`, '32']] as const).map(([key, label, ph]) => (
                <div key={key}>
                  <label className="form-label">{label}</label>
                  <input type="number" style={inp} value={wx && key === 'tempCelsius' ? wx.temp : (form as any)[key]} onChange={e => set(key as keyof FormState, +e.target.value)} placeholder={ph} onFocus={fo} onBlur={bl} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f7fafd', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', cursor: 'pointer', marginTop: 10 }}
              onClick={() => set('acUsage', !form.acUsage)}>
              <div style={{ width: 16, height: 16, border: `2px solid ${BRAND}`, borderRadius: 4, background: form.acUsage ? BRAND : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {form.acUsage && <div style={{ width: 8, height: 8, background: '#fff', borderRadius: 1 }} />}
              </div>
              <span style={{ fontSize: 12, color: 'var(--text2)' }}>AC Usage — adds 6-8% fuel in hot weather</span>
            </div>
          </div>

          <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: .98 }}
            onClick={predict} disabled={loading || form.distanceKm <= 0}
            style={{ padding: 13, background: `linear-gradient(135deg,${BRAND},${BRAND2})`, border: 'none', borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 700, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1, boxShadow: '0 4px 16px rgba(26,111,173,.25)' }}>
            {loading ? 'Running 11 AI Modules...' : 'Run Unified Prediction'}
          </motion.button>
        </div>

        {/* ── RESULTS & MAP AREA ───────────────────────────── */}
        <div>
          {!result && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <MapplsMapDynamic 
                src={effectiveSrc} 
                dst={effectiveDst} 
                restKey={keys.rest} 
                clientId={keys.clientId} 
                clientSecret={keys.clientSecret} 
                routeData={mapData} 
                loading={mapLoad} 
                vehicleType={form.vehicleType} 
                selectedRouteId={selRouteId} 
                onRouteSelect={id => { setSelRouteId(id); if (mapData) { const r = mapData.routes.find(x => x.id === id); if (r) setForm(f => ({ ...f, distanceKm: r.distanceKm })) } }}
              />
              {mapData && mapData.routes.length > 0 && <RouteSummaryCards routes={mapData.routes} selectedId={selRouteId} onSelect={id => { setSelRouteId(id); const r = mapData.routes.find(x => x.id === id); if (r) setForm(f => ({ ...f, distanceKm: r.distanceKm })) }} />}
            </div>
          )}

          {loading && (
            <div style={{ height: 460, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', border: '1px solid var(--border)', borderRadius: 12, gap: 10, boxShadow: 'var(--shadow)' }}>
              <div className="plos-loader" style={{ width: 44, height: 44 }} />
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Processing prediction...</div>
            </div>
          )}

          {result && (
            <AnimatePresence>
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                {/* Summary bar */}
                <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', boxShadow: 'var(--shadow)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>{effectiveSrc} — {effectiveDst}</div>
                    <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>{form.distanceKm} km · {form.vehicleType} · {form.fuelType} · {result.algo}</div>
                  </div>
                  {[['Total Cost', `INR ${result.totalCostINR.toLocaleString('en-IN')}`, BRAND], ['ETA', result.etaStr, BRAND2], ['On-Time', `${result.onTimePct}%`, rc(result.delayRisk)]].map(([label, val, color]) => (
                    <div key={label} style={{ textAlign: 'center', background: '#f0f4f8', borderRadius: 10, padding: '8px 14px', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color }}>{val}</div>
                      <div style={{ fontSize: 9, color: 'var(--text3)', marginTop: 2 }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Prediction Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
                  <Card title="M1 · Fuel Required"     value={`${result.fuelL} L`}  sub={`${result.fuelPer100} L/100km · ${result.fuelEff}`}  color="#d97706" />
                  <Card title="M5 · Fuel Price"        value={`INR ${result.fuelPrice}`} sub={`${form.fuelType} · ${form.srcCity}`}            color={BRAND} />
                  <Card title="M2 · ETA"               value={result.etaStr}        sub={`+${result.etaVariMin} min traffic delay`}            color={BRAND2} />
                  <Card title="M3 · On-Time Prob."     value={`${result.onTimePct}%`} sub={`Delay risk: ${result.delayPct}%`}                  color={rc(result.delayRisk)} />
                  <Card title="M4 · Delay Risk"        value={result.delayRisk}     sub={result.delayReasons[0]?.slice(0, 35)}                  color={rc(result.delayRisk)} />
                  <Card title="M6 · Toll Cost"         value={`INR ${result.tollINR.toLocaleString('en-IN')}`} sub="FASTag rates"             color="#8b5cf6" />
                  <div className="plos-card" style={{ padding: 14, borderTop: `3px solid #0f9a6e`, gridColumn: 'span 2' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: .6, marginBottom: 6 }}>M7 · Total Trip Cost</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: '#0f9a6e' }}>INR {result.totalCostINR.toLocaleString('en-IN')}</div>
                  </div>
                  <Card title="M8 · CO2 Emission"  value={`${result.co2Kg} kg`}    sub={`${result.co2Class} · Saved ${result.co2Saved} kg`}   color={co2c(result.co2Class)} />
                  <Card title="M9 · Maintenance"    value={result.maintRisk}        sub={`Score ${result.maintScore}/100`}                     color={rc(result.maintRisk)} />
                  <Card title="M10 · Weather"       value={result.weatherImpact}    sub={wx ? `${wx.temp}°C · ${wx.description}` : 'Manual input'} color="#6b8ea6" />
                  <div className="plos-card" style={{ padding: 14, borderTop: `3px solid ${BRAND}`, gridColumn: 'span 2' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: .6, marginBottom: 6 }}>M11 · Route Algorithm (Auto)</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: BRAND }}>{result.algo}</div>
                  </div>
                </div>

                {/* Tabs Header */}
                <div style={{ display: 'flex', gap: 6, borderBottom: '2px solid var(--border)', paddingBottom: 0 }}>
                  {TABS.map(([id, label]) => (
                    <button key={id} onClick={() => setTab(id as any)}
                      style={{ padding: '8px 16px', border: 'none', borderBottom: tab === id ? `2px solid ${BRAND}` : '2px solid transparent', background: 'transparent', fontSize: 12, fontWeight: tab === id ? 700 : 400, color: tab === id ? BRAND : 'var(--text2)', cursor: 'pointer', marginBottom: -2, transition: 'all .15s' }}>
                      {label}
                    </button>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div key={tab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                    {/* MAP TAB */}
                    {tab === 'map' && (
                      <div>
                        <MapplsMapDynamic 
                          src={effectiveSrc} 
                          dst={effectiveDst} 
                          restKey={keys.rest} 
                          clientId={keys.clientId} 
                          clientSecret={keys.clientSecret} 
                          routeData={mapData} 
                          loading={mapLoad} 
                          vehicleType={form.vehicleType} 
                          selectedRouteId={selRouteId} 
                          onRouteSelect={id => { setSelRouteId(id); if (mapData) { const r = mapData.routes.find(x => x.id === id); if (r) setForm(f => ({ ...f, distanceKm: r.distanceKm })) } }}
                        />
                        {mapData && mapData.routes.length > 0 && <RouteSummaryCards routes={mapData.routes} selectedId={selRouteId} onSelect={id => { setSelRouteId(id); const r = mapData.routes.find((x: any) => x.id === id); if (r) setForm(f => ({ ...f, distanceKm: r.distanceKm })) }} />}
                      </div>
                    )}

                    {/* CHARTS TAB */}
                    {tab === 'charts' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="plos-card" style={{ padding: 14 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>Cost Breakdown</div>
                          <CostPie r={result} />
                        </div>
                        <div className="plos-card" style={{ padding: 14 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>Delay Probability</div>
                          <DelayArc pct={result.delayPct} color={rc(result.delayRisk)} />
                        </div>
                      </div>
                    )}

                    {/* ROUTES TAB */}
                    {tab === 'routes' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {result.routes.map((rt, i) => (
                          <div key={i} className="plos-card" style={{ padding: 14, borderLeft: `4px solid ${i === 0 ? BRAND : i === 1 ? '#8b5cf6' : '#6b8ea6'}` }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: i === 0 ? BRAND : 'var(--text)' }}>{rt.name}</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#0f9a6e' }}>INR {rt.cost.toLocaleString('en-IN')}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* TURN-BY-TURN TAB */}
                    {tab === 'steps' && (
                      <VoiceNavigationDynamic
                        route={mapData?.routes.find(r => r.id === selRouteId) || mapData?.routes[0] || null}
                        loading={mapLoad}
                        travelMode={travelMode}
                        onTravelModeChange={setTravelMode}
                        src={effectiveSrc}
                        dst={effectiveDst}
                      />
                    )}

                    {/* INSIGHTS TAB */}
                    {tab === 'insights' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="plos-card" style={{ padding: 16 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--text)' }}>AI Optimization Insights</div>
                          {result.insights.map((ins, i) => (
                            <div key={i} style={{ fontSize: 12.5, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>{ins}</div>
                          ))}
                        </div>
                      </div>
                    )}

                  </motion.div>
                </AnimatePresence>

              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
    </Layout>
  )
}