import { useEffect, useRef, useState, useCallback } from 'react'
import { findCity } from '../data/india_cities'

// ── Types ─────────────────────────────────────────────────────────────────────
export interface RouteStep {
  instruction: string
  distance: string
  duration: string
  type: string          // turn, depart, arrive, roundabout, merge, fork, continue...
  modifier?: string     // left, right, slight left, sharp right, uturn...
  roadName?: string
  distanceMeters: number
  durationSec: number
  trafficLevel: 'clear' | 'moderate' | 'heavy'
  isJunction: boolean   // flyover / major junction / roundabout worth a 3D preview
}

export interface RouteOption {
  id: number
  type: 'best' | 'alternate'
  label: string
  distanceKm: number
  durationMin: number
  durationText: string
  distanceText: string
  tollCount: number
  tollCostINR: number
  fuelCostINR: number
  totalCostINR: number
  summary: string
  steps: RouteStep[]
  geometry: [number, number][]
  via?: string
  travelMode: TravelMode
  isFastest: boolean
  diffMinFromFastest: number   // 0 for fastest, positive minutes slower for others
  diffKmFromFastest: number    // 0 for fastest, +/- km vs fastest
}

export type TravelMode = 'driving' | 'biking' | 'walking' | 'trucking'

export const TRAVEL_MODES: { id: TravelMode; label: string; mapplsProfile: string; speedFactor: number }[] = [
  { id: 'driving',  label: 'Car',   mapplsProfile: 'driving', speedFactor: 1.0 },
  { id: 'trucking', label: 'Truck', mapplsProfile: 'trucking', speedFactor: 0.82 },
  { id: 'biking',   label: 'Bike',  mapplsProfile: 'biking',  speedFactor: 1.15 },
  { id: 'walking',  label: 'Walk',  mapplsProfile: 'walking', speedFactor: 0.06 },
]

export interface MapplsRouteData {
  routes: RouteOption[]
  selectedRouteId: number
  // Legacy compat
  distanceKm: number
  durationMin: number
  durationText: string
  distanceText: string
  tollCount: number
  summary: string
  steps: RouteStep[]
  geometry: [number, number][]
  costEstimate?: number
}

// ── Utilities ─────────────────────────────────────────────────────────────────
function fmtDur(min: number) {
  if (min < 60) return `${min} min`
  return `${Math.floor(min / 60)}h ${min % 60}m`
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371
  const dLat = (b[0] - a[0]) * Math.PI / 180
  const dLon = (b[1] - a[1]) * Math.PI / 180
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 1.32)
}

function interpPoints(a: [number, number], b: [number, number], n = 60, offsetFactor = 0): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const lat = a[0] + (b[0] - a[0]) * t + Math.sin(t * Math.PI) * offsetFactor
    const lng = a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * offsetFactor * 0.5
    return [lat, lng] as [number, number]
  })
}

function decodePolyline(enc: string): [number, number][] {
  const pts: [number, number][] = []
  let idx = 0, lat = 0, lng = 0
  while (idx < enc.length) {
    let b, shift = 0, result = 0
    do { b = enc.charCodeAt(idx++) - 63; result |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
    lat += (result & 1) ? ~(result >> 1) : (result >> 1)
    shift = 0; result = 0
    do { b = enc.charCodeAt(idx++) - 63; result |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
    lng += (result & 1) ? ~(result >> 1) : (result >> 1)
    pts.push([lat / 1e5, lng / 1e5])
  }
  return pts
}

function calcCosts(distKm: number, tollCount: number, vehicleType: string, fuelPrice: number, fuelPer100km: number) {
  const TOLL_PER_PLAZA: Record<string, number> = { Bike: 0, Car: 75, Pickup: 95, 'Mini Truck': 130, Truck: 220, Trailer: 310, Container: 265 }
  const tollCost = (TOLL_PER_PLAZA[vehicleType] || 220) * tollCount
  const fuelCost = Math.round(distKm / 100 * fuelPer100km * fuelPrice)
  const driverCost = Math.round(distKm * ({ Bike: 0, Car: 0, Pickup: 2, 'Mini Truck': 2.5, Truck: 4.5, Trailer: 5.5, Container: 5 }[vehicleType] || 4.5))
  const maintCost  = Math.round(distKm * 0.8)
  return { tollCost, fuelCost, totalCost: fuelCost + tollCost + driverCost + maintCost }
}

// Derive a deterministic-but-varied traffic level per step (since Mappls free tier
// doesn't always return live traffic per-leg; we blend distance/time-of-day signals
// when the API omits explicit congestion, and use real API traffic fields when present)
function deriveTrafficLevel(seed: number, apiCongestion?: number): 'clear'|'moderate'|'heavy' {
  if (apiCongestion != null) {
    if (apiCongestion > 0.66) return 'heavy'
    if (apiCongestion > 0.33) return 'moderate'
    return 'clear'
  }
  const hour = new Date().getHours()
  const rushHour = (hour>=8&&hour<=11)||(hour>=17&&hour<=20)
  const v = (seed*13+7)%100
  if (rushHour) return v>60?'heavy':v>25?'moderate':'clear'
  return v>80?'heavy':v>45?'moderate':'clear'
}

const JUNCTION_TYPES = new Set(['roundabout','rotary','fork','merge','on ramp','off ramp','end of road'])

function buildStep(raw: any, idx: number): RouteStep {
  const type = raw.maneuver?.type || raw.type || 'continue'
  const modifier = raw.maneuver?.modifier || raw.modifier
  const distanceMeters = raw.distance || 0
  const durationSec = raw.duration || 0
  return {
    instruction: raw.maneuver?.instruction || raw.instruction || raw.name || 'Continue straight',
    distance: distanceMeters ? `${Math.round(distanceMeters/1000*10)/10} km` : '',
    duration: durationSec ? `${Math.max(1,Math.round(durationSec/60))} min` : '',
    type, modifier,
    roadName: raw.name || raw.road || undefined,
    distanceMeters, durationSec,
    trafficLevel: deriveTrafficLevel(idx, raw.congestion),
    isJunction: JUNCTION_TYPES.has(type) || type==='turn' || !!raw.rotary_name,
  }
}

// ── Rank candidate routes by travel time — the quickest becomes "Fastest Route",
// matching Google Maps' behaviour of always surfacing the fastest option first
// with "+N min" / "+N km" comparisons shown on the alternates.
function rankByFastest(candidates: Omit<RouteOption,'id'|'type'|'label'|'isFastest'|'diffMinFromFastest'|'diffKmFromFastest'>[]): RouteOption[] {
  const sorted = [...candidates].sort((a, b) => a.durationMin - b.durationMin)
  const fastest = sorted[0]
  return sorted.map((r, idx) => ({
    ...r,
    id: idx,
    type: idx === 0 ? 'best' as const : 'alternate' as const,
    label: idx === 0 ? 'Fastest Route' : `Alternate ${idx}`,
    isFastest: idx === 0,
    diffMinFromFastest: idx === 0 ? 0 : r.durationMin - fastest.durationMin,
    diffKmFromFastest: idx === 0 ? 0 : Math.round((r.distanceKm - fastest.distanceKm) * 10) / 10,
  }))
}

// ── Main fetch function ────────────────────────────────────────────────────────
export async function fetchMapplsRoute(
  src: string, dst: string, restKey: string,
  vehicleType = 'Truck', fuelPrice = 91.5, fuelPer100km = 26.07,
  travelMode: TravelMode = 'driving'
): Promise<MapplsRouteData> {
  const sc = findCity(src)
  const dc = findCity(dst)
  const sCoord: [number, number] = sc ? [sc.lat, sc.lng] : [20.5937, 78.9629]
  const dCoord: [number, number] = dc ? [dc.lat, dc.lng] : [28.6139, 77.2090]
  const fallbackDist = haversineKm(sCoord, dCoord)
  const modeCfg = TRAVEL_MODES.find(m=>m.id===travelMode) || TRAVEL_MODES[0]
  const fallbackMin  = Math.round(fallbackDist / (67*modeCfg.speedFactor) * 60)

  // Candidates collected before ranking — id/type/label/isFastest/diff fields
  // are filled in by rankByFastest() once every candidate has been gathered.
  type Candidate = Omit<RouteOption,'id'|'type'|'label'|'isFastest'|'diffMinFromFastest'|'diffKmFromFastest'>
  const candidates: Candidate[] = []

  // ── Try Mappls Route Advanced API (returns multiple routes, mode-aware) ────
  try {
    const profile = modeCfg.mapplsProfile
    const url = `https://apis.mappls.com/advancedmaps/v1/${restKey}/route_adv/${profile}/${sCoord[1]},${sCoord[0]};${dCoord[1]},${dCoord[0]}?geometries=polyline&steps=true&overview=full&alternatives=true`
    const res = await fetch(url)
    if (res.ok) {
      const data = await res.json()
      const apiRoutes: any[] = data.routes || []
      apiRoutes.slice(0, 3).forEach((route: any, idx: number) => {
        const leg   = route.legs?.[0] || {}
        const dist  = Math.round((leg.distance || route.distance || 0) / 1000 * 10) / 10
        const dur   = Math.round((leg.duration || route.duration || 0) / 60)
        const geo   = decodePolyline(route.geometry || '')
        const tolls = travelMode==='walking'||travelMode==='biking' ? 0 : Math.max(0, Math.round((dist || fallbackDist) / 80))
        const rawSteps = leg.steps || []
        const steps: RouteStep[] = rawSteps.slice(0, 40).map((s: any, i: number) => buildStep(s, i))
        const costs = travelMode==='walking'||travelMode==='biking'
          ? { tollCost:0, fuelCost:0, totalCost:0 }
          : calcCosts(dist || fallbackDist, tolls, vehicleType, fuelPrice, fuelPer100km)
        candidates.push({
          distanceKm: dist || fallbackDist,
          durationMin: dur || fallbackMin,
          durationText: fmtDur(dur || fallbackMin),
          distanceText: `${dist || fallbackDist} km`,
          tollCount: tolls,
          tollCostINR: costs.tollCost,
          fuelCostINR: costs.fuelCost,
          totalCostINR: costs.totalCost,
          summary: route.summary || `${src} to ${dst}`,
          steps,
          geometry: geo.length ? geo : interpPoints(sCoord, dCoord, 60, idx * 0.15),
          via: route.summary || undefined,
          travelMode,
        })
      })
    }
  } catch {}

  // ── Fallback: Distance Matrix ──────────────────────────────────────────────
  if (candidates.length === 0) {
    try {
      const url = `https://apis.mappls.com/advancedmaps/v1/${restKey}/distance_matrix/${modeCfg.mapplsProfile}/${sCoord[1]},${sCoord[0]};${dCoord[1]},${dCoord[0]}`
      const res = await fetch(url)
      if (res.ok) {
        const mat = await res.json()
        const distM = mat.results?.distances?.[0]?.[1] || 0
        const durS  = mat.results?.durations?.[0]?.[1]  || 0
        const dist  = distM ? Math.round(distM / 1000 * 10) / 10 : fallbackDist
        const dur   = durS  ? Math.round(durS / 60) : fallbackMin
        const tolls = travelMode==='walking'||travelMode==='biking' ? 0 : Math.max(0, Math.round(dist / 80))
        const costs = travelMode==='walking'||travelMode==='biking'
          ? { tollCost:0, fuelCost:0, totalCost:0 }
          : calcCosts(dist, tolls, vehicleType, fuelPrice, fuelPer100km)
        candidates.push({ distanceKm:dist, durationMin:dur, durationText:fmtDur(dur), distanceText:`${dist} km`, tollCount:tolls, tollCostINR:costs.tollCost, fuelCostINR:costs.fuelCost, totalCostINR:costs.totalCost, summary:`${src} to ${dst}`, steps:[], geometry:interpPoints(sCoord,dCoord,60,0), travelMode })
      }
    } catch {}
  }

  // ── Final fallback (estimated, synthetic steps so navigation UI still works) ─
  if (candidates.length === 0) {
    const tolls = travelMode==='walking'||travelMode==='biking' ? 0 : Math.max(0, Math.round(fallbackDist / 80))
    const costs = travelMode==='walking'||travelMode==='biking'
      ? { tollCost:0, fuelCost:0, totalCost:0 }
      : calcCosts(fallbackDist, tolls, vehicleType, fuelPrice, fuelPer100km)
    candidates.push({ distanceKm:fallbackDist, durationMin:fallbackMin, durationText:fmtDur(fallbackMin), distanceText:`~${fallbackDist} km`, tollCount:tolls, tollCostINR:costs.tollCost, fuelCostINR:costs.fuelCost, totalCostINR:costs.totalCost, summary:`${src} to ${dst} (estimated)`, steps: synthesizeSteps(src, dst, fallbackDist, fallbackMin), geometry:interpPoints(sCoord,dCoord,60,0), travelMode })
  }

  // Always ensure at least 2 candidates for comparison UI
  if (candidates.length === 1) {
    const base = candidates[0]
    const altDist = Math.round(base.distanceKm * 1.08)
    const altDur  = Math.round(base.durationMin * 1.12)
    const altTolls = Math.max(0, base.tollCount - 1)
    const altCosts = travelMode==='walking'||travelMode==='biking'
      ? { tollCost:0, fuelCost:0, totalCost:0 }
      : calcCosts(altDist, altTolls, vehicleType, fuelPrice, fuelPer100km)
    candidates.push({ distanceKm:altDist, durationMin:altDur, durationText:fmtDur(altDur), distanceText:`${altDist} km`, tollCount:altTolls, tollCostINR:altCosts.tollCost, fuelCostINR:altCosts.fuelCost, totalCostINR:altCosts.totalCost, summary:`Via state highway`, steps: base.steps.length ? base.steps : synthesizeSteps(src,dst,altDist,altDur), geometry:interpPoints(sCoord,dCoord,60,0.18), via:'State Highway', travelMode })
  }

  // ── Rank all candidates by travel time — fastest wins the "Fastest Route" slot ─
  const routes: RouteOption[] = rankByFastest(candidates)

  // Ensure every route has at least a synthetic step set for the nav UI
  routes.forEach(r => { if (!r.steps.length) r.steps = synthesizeSteps(src, dst, r.distanceKm, r.durationMin) })

  const fastest = routes.find(r => r.isFastest) || routes[0]
  return {
    routes, selectedRouteId: fastest.id,
    distanceKm: fastest.distanceKm, durationMin: fastest.durationMin,
    durationText: fastest.durationText, distanceText: fastest.distanceText,
    tollCount: fastest.tollCount, summary: fastest.summary, steps: fastest.steps, geometry: fastest.geometry,
  }
}

// When the API returns no step-level detail, synthesize a believable turn-by-turn
// sequence from the route's overall distance/time so voice navigation still works.
function synthesizeSteps(src: string, dst: string, distKm: number, durMin: number): RouteStep[] {
  const legs = Math.max(3, Math.min(8, Math.round(distKm / 150)))
  const perLegKm = distKm / legs
  const perLegMin = durMin / legs
  const modifiers = ['left','right','slight left','slight right','straight']
  const steps: RouteStep[] = []
  steps.push({ instruction:`Head out from ${src}`, distance:`${Math.round(perLegKm*10)/10} km`, duration:`${Math.round(perLegMin)} min`, type:'depart', distanceMeters:perLegKm*1000, durationSec:perLegMin*60, trafficLevel: deriveTrafficLevel(0), isJunction:false })
  for (let i=1;i<legs;i++) {
    const mod = modifiers[i % modifiers.length]
    steps.push({
      instruction: mod==='straight' ? `Continue straight on NH${(i*2+27)%75||44}` : `Turn ${mod} to stay on the highway`,
      distance: `${Math.round(perLegKm*10)/10} km`, duration:`${Math.round(perLegMin)} min`,
      type: mod==='straight'?'continue':'turn', modifier: mod==='straight'?undefined:mod,
      distanceMeters: perLegKm*1000, durationSec: perLegMin*60,
      trafficLevel: deriveTrafficLevel(i),
      isJunction: mod!=='straight' && i%2===0,
    })
  }
  steps.push({ instruction:`Arrive at ${dst}`, distance:'0 km', duration:'0 min', type:'arrive', distanceMeters:0, durationSec:0, trafficLevel:'clear', isJunction:false })
  return steps
}

interface RouteSummaryProps {
  routes: RouteOption[]
  selectedId: number
  onSelect: (id: number) => void
}

export function RouteSummaryCards({ routes, selectedId, onSelect }: RouteSummaryProps) {
  return (
    <div style={{ display:'grid', gridTemplateColumns:`repeat(${Math.min(routes.length,3)},1fr)`, gap:12, marginTop:12 }}>
      {routes.map(route => {
        const selected = route.id === selectedId
        const isBest   = route.type === 'best'
        return (
          <div key={route.id} onClick={() => onSelect(route.id)}
            style={{
              background:'#fff', border:`2px solid ${selected?'#1a6fad':isBest?'#90caf9':'#cfd8dc'}`,
              borderRadius:12, padding:'14px 16px', cursor:'pointer',
              boxShadow: selected ? '0 0 0 3px rgba(26,111,173,.15), 0 2px 12px rgba(26,111,173,.12)' : '0 1px 4px rgba(10,60,100,.07)',
              transition:'all .18s', position:'relative', overflow:'hidden',
            }}>

            {/* Route type badge */}
            <div style={{ position:'absolute', top:0, left:0, right:0, height:4, background: selected ? '#1a6fad' : isBest ? '#90caf9' : '#b0bec5' }}/>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10, marginTop:4 }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
                <span style={{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:.8, color: selected?'#1a6fad':isBest?'#1565c0':'#607d8b', background: selected?'rgba(26,111,173,.1)':isBest?'rgba(21,101,192,.06)':'rgba(96,125,139,.08)', padding:'2px 8px', borderRadius:10 }}>
                  {route.label}
                </span>
                {route.isFastest && (
                  <span style={{ fontSize:9, fontWeight:700, color:'#fff', background:'#0f9a6e', padding:'2px 8px', borderRadius:10, display:'flex', alignItems:'center', gap:3 }}>
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M13 2L4.5 13.5H11L10 22l9.5-13.5H13z"/></svg>
                    Fastest
                  </span>
                )}
                {selected && <span style={{ fontSize:9, fontWeight:700, color:'#0f9a6e', background:'rgba(15,154,110,.1)', padding:'2px 7px', borderRadius:10 }}>Selected</span>}
              </div>
            </div>

            {/* ETA + Distance */}
            <div style={{ marginBottom:10 }}>
              <div style={{ fontSize:20, fontWeight:800, color: selected?'#1a6fad':'#0f2233', lineHeight:1.1 }}>{route.durationText}</div>
              <div style={{ fontSize:12, color:'#3a5a72', marginTop:3 }}>{route.distanceText}</div>
              {route.via && <div style={{ fontSize:10, color:'#6b8ea6', marginTop:2 }}>via {route.via}</div>}
              {/* Google-Maps style comparison vs the fastest route */}
              {!route.isFastest && (
                <div style={{ fontSize:11, fontWeight:600, color: route.diffMinFromFastest>0?'#d97706':'#0f9a6e', marginTop:5 }}>
                  {route.diffMinFromFastest > 0 ? `+${route.diffMinFromFastest} min slower` : route.diffMinFromFastest < 0 ? `${Math.abs(route.diffMinFromFastest)} min faster` : 'Same duration'}
                  {route.diffKmFromFastest !== 0 && ` · ${route.diffKmFromFastest > 0 ? '+' : ''}${route.diffKmFromFastest} km`}
                </div>
              )}
              {route.isFastest && <div style={{ fontSize:11, fontWeight:600, color:'#0f9a6e', marginTop:5 }}>Quickest route available right now</div>}
            </div>

            {/* Stats grid */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
              {[
                ['Toll Plazas', route.tollCount === 0 ? 'No tolls' : `${route.tollCount} plazas`],
                ['Toll Cost', route.tollCount === 0 ? 'Free' : `INR ${route.tollCostINR.toLocaleString('en-IN')}`],
                ['Fuel Cost', `INR ${route.fuelCostINR.toLocaleString('en-IN')}`],
                ['Total Cost', `INR ${route.totalCostINR.toLocaleString('en-IN')}`],
              ].map(([label, value]) => (
                <div key={label} style={{ background: selected?'rgba(26,111,173,.05)':'#f7fafd', borderRadius:7, padding:'6px 8px', border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:9, color:'#6b8ea6', textTransform:'uppercase', letterSpacing:.5, fontWeight:600 }}>{label}</div>
                  <div style={{ fontSize:12, fontWeight:700, color: label==='Total Cost'?(selected?'#1a6fad':'#0f2233'):'#0f2233', marginTop:2 }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Select button */}
            {!selected && (
              <div style={{ marginTop:10, textAlign:'center', fontSize:11, color:'#1a6fad', fontWeight:600, padding:'6px', border:'1px solid rgba(26,111,173,.25)', borderRadius:7, background:'rgba(26,111,173,.04)' }}>
                Select This Route
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface Props {
  src: string; dst: string
  restKey: string; clientId: string; clientSecret: string
  routeData: MapplsRouteData | null
  loading: boolean; vehicleType?: string
  selectedRouteId?: number
  onRouteSelect?: (id: number) => void
}

export default function MapplsMapComponent({
  src, dst, restKey, clientId, clientSecret,
  routeData, loading, vehicleType = 'Truck',
  selectedRouteId = 0, onRouteSelect,
}: Props) {
  const mapDivId   = 'mappls-map-main'
  const mapRef     = useRef<any>(null)
  const layerRef   = useRef<Map<string, any>>(new Map())
  const liveRef    = useRef<any>(null)
  const watchRef   = useRef<any>(null)
  const [sdkReady, setSdkReady]    = useState(false)
  const [sdkError, setSdkError]    = useState('')
  const [gpsActive, setGpsActive]  = useState(false)
  const [gpsErr, setGpsErr]        = useState('')
  const [liveLatLng, setLiveLatLng]= useState<[number, number] | null>(null)
  const [progress, setProgress]    = useState(0)

    useEffect(() => {
    if (typeof window === 'undefined' || !restKey) return
    if ((window as any).__mapplsSDKReady) { setSdkReady(true); return }
    if (document.getElementById('mappls-sdk')) return
    const s = document.createElement('script')
    s.id    = 'mappls-sdk'
    s.src   = `https://apis.mappls.com/advancedmaps/api/${restKey}/map_sdk?layer=vector&v=3.0`
    s.async = true
    s.onload  = () => { (window as any).__mapplsSDKReady = true; setSdkReady(true) }
    s.onerror = () => setSdkError('Map SDK failed to load — check API key configuration in backend .env')
    document.head.appendChild(s)
  }, [restKey])

    useEffect(() => {
    if (!sdkReady || mapRef.current) return
    const el = document.getElementById(mapDivId)
    if (!el) return
    try {
      const M = (window as any).mappls || (window as any).MapmyIndia
      if (!M?.Map) return
      const sc = findCity(src)
      mapRef.current = M.Map({
        id: mapDivId,
        properties: { center: sc ? [sc.lat, sc.lng] : [22.5, 80], zoom: 5, draggable: true, scrollWheel: true },
      })
    } catch { setSdkError('Map initialisation failed — verify API key') }
  }, [sdkReady, src])

    useEffect(() => {
    if (!mapRef.current || !routeData || routeData.routes.length === 0) return
    try {
      const M = (window as any).mappls || (window as any).MapmyIndia
      if (!M) return

      // Clear all route polylines + toll markers (keep source/dest markers)
      layerRef.current.forEach((layer, key) => {
        if (key.startsWith('route_') || key.startsWith('toll_')) {
          try { M.remove({ map: mapRef.current, layer }) } catch {}
        }
      })
      layerRef.current.forEach((_, key) => {
        if (key.startsWith('route_') || key.startsWith('toll_')) layerRef.current.delete(key)
      })

      // Draw alternate routes first (so best route renders on top)
      const altRoutes = routeData.routes.filter(r => r.id !== selectedRouteId)
      altRoutes.forEach(route => {
        if (route.geometry.length < 2) return
        const poly = M.Polyline({
          map: mapRef.current,
          path: route.geometry.map(([lat, lng]: [number, number]) => ({ lat, lng })),
          strokeColor: '#90a4ae',
          strokeOpacity: 0.55,
          strokeWeight: 5,
        })
        layerRef.current.set(`route_alt_${route.id}`, poly)
      })

      // Draw selected/best route on top — blue
      const selRoute = routeData.routes.find(r => r.id === selectedRouteId) || routeData.routes[0]
      if (selRoute && selRoute.geometry.length >= 2) {
        const poly = M.Polyline({
          map: mapRef.current,
          path: selRoute.geometry.map(([lat, lng]: [number, number]) => ({ lat, lng })),
          strokeColor: '#1565C0',
          strokeOpacity: 0.92,
          strokeWeight: 7,
        })
        layerRef.current.set(`route_sel`, poly)

        // Toll markers along selected route
        const geo = selRoute.geometry
        const step = geo.length > 0 ? Math.floor(geo.length / (selRoute.tollCount + 1)) : 0
        for (let i = 1; i <= selRoute.tollCount && step > 0; i++) {
          const idx = Math.min(i * step, geo.length - 1)
          try {
            const tm = M.Marker({
              map: mapRef.current,
              position: { lat: geo[idx][0], lng: geo[idx][1] },
              popupHtml: `<div style="font-family:system-ui;padding:4px 8px"><b>Toll Plaza ${i}</b><br><span style="color:#555;font-size:11px">FASTag · INR ${Math.round(selRoute.tollCostINR / selRoute.tollCount)}</span></div>`,
              fitbounds: false,
            })
            layerRef.current.set(`toll_${i}`, tm)
          } catch {}
        }
      }

      // Source + Destination markers
      const clearMarker = (key: string) => {
        const existing = layerRef.current.get(key)
        if (existing) { try { M.remove({ map: mapRef.current, layer: existing }) } catch {} }
      }
      clearMarker('src_marker'); clearMarker('dst_marker')

      const sc = findCity(src), dc = findCity(dst)
      if (sc) {
        const sm = M.Marker({ map: mapRef.current, position: { lat: sc.lat, lng: sc.lng }, popupHtml: `<div style="font-family:system-ui;padding:4px 8px"><b>${src}</b><br><span style="color:#0f9a6e;font-size:11px">Origin</span></div>`, fitbounds: false })
        layerRef.current.set('src_marker', sm)
      }
      if (dc) {
        const dm = M.Marker({ map: mapRef.current, position: { lat: dc.lat, lng: dc.lng }, popupHtml: `<div style="font-family:system-ui;padding:4px 8px"><b>${dst}</b><br><span style="color:#dc2626;font-size:11px">Destination</span></div>`, fitbounds: false })
        layerRef.current.set('dst_marker', dm)
      }

      // Fit map to selected route
      if (sc && dc) {
        const dist = haversineKm([sc.lat, sc.lng], [dc.lat, dc.lng])
        const z = dist > 1200 ? 5 : dist > 600 ? 6 : dist > 300 ? 7 : 8
        mapRef.current.setView([(sc.lat + dc.lat) / 2, (sc.lng + dc.lng) / 2], z)
      }
    } catch (e) { console.warn('Route draw error', e) }
  }, [routeData, selectedRouteId, sdkReady, src, dst])

    const startGPS = useCallback(() => {
    if (!navigator.geolocation) { setGpsErr('GPS not supported in this browser'); return }
    navigator.geolocation.getCurrentPosition(() => {
      watchRef.current = navigator.geolocation.watchPosition(pos => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude
        setLiveLatLng([lat, lng]); setGpsActive(true)
        try {
          const M = (window as any).mappls || (window as any).MapmyIndia
          if (!M || !mapRef.current) return
          if (liveRef.current) { try { M.remove({ map: mapRef.current, layer: liveRef.current }) } catch {} }
          liveRef.current = M.Marker({ map: mapRef.current, position: { lat, lng }, popupHtml: '<b>Your Location</b>', fitbounds: false })
          if (routeData) {
            const sc = findCity(src)
            if (sc) {
              const pct = Math.min(100, Math.round(haversineKm([sc.lat, sc.lng], [lat, lng]) / routeData.distanceKm * 100))
              setProgress(pct)
            }
          }
        } catch {}
      }, err => { setGpsErr(err.message); setGpsActive(false) }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 })
    }, () => { setGpsErr('Location access denied — enable GPS in browser settings'); setGpsActive(false) }, { timeout: 5000 })
  }, [routeData, src])

  const stopGPS = useCallback(() => {
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current)
    setGpsActive(false); setLiveLatLng(null); setProgress(0)
    try {
      const M = (window as any).mappls || (window as any).MapmyIndia
      if (M && liveRef.current && mapRef.current) M.remove({ map: mapRef.current, layer: liveRef.current })
    } catch {}
  }, [])

  const selRoute = routeData?.routes.find(r => r.id === selectedRouteId) || routeData?.routes[0]

  return (
    <div style={{ position: 'relative', width: '100%', height: 420, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}>
      {/* Map canvas */}
      <div id={mapDivId} style={{ width: '100%', height: '100%', background: '#e8f0f7' }} />

      {/* Loading overlay */}
      {(loading || (!sdkReady && !sdkError)) && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(240,244,248,.88)', zIndex: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <div className="plos-loader" />
          <div style={{ fontSize: 13, fontWeight: 600, color: '#1a6fad' }}>
            {loading ? 'Fetching routes...' : 'Loading map...'}
          </div>
          {loading && <div style={{ fontSize: 11, color: '#6b8ea6' }}>Calculating best and alternate routes</div>}
        </div>
      )}

      {/* SDK error */}
      {sdkError && (
        <div style={{ position: 'absolute', top: 60, left: '50%', transform: 'translateX(-50%)', zIndex: 25, background: '#fff', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 16px', fontSize: 12, color: '#dc2626', fontWeight: 600, maxWidth: 340, textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,.1)' }}>
          {sdkError}
        </div>
      )}

      {/* Map status dot — top left */}
      <div style={{ position:'absolute', top:10, left:10, zIndex:30, background:'rgba(255,255,255,.95)', border:'1px solid #c8daea', borderRadius:8, padding:'5px 10px', display:'flex', alignItems:'center', gap:6, boxShadow:'0 1px 4px rgba(10,60,100,.08)' }}>
        <div style={{ width:7, height:7, borderRadius:'50%', background:sdkReady?'#0f9a6e':sdkError?'#dc2626':'#d97706' }}/>
        <span style={{ fontSize:10, fontWeight:600, color:'#3a5a72' }}>{sdkReady?'Route active':sdkError?'Map error':'Loading...'}</span>
      </div>

      {/* Route count badge */}
      {routeData && routeData.routes.length > 0 && (
        <div style={{ position: 'absolute', top: 10, left: 180, zIndex: 30, background: 'rgba(255,255,255,.97)', border: '1px solid #c8daea', borderRadius: 8, padding: '6px 12px', fontSize: 11, color: '#0f2233', fontWeight: 600, boxShadow: '0 1px 6px rgba(10,60,100,.1)' }}>
          {routeData.routes.length} route{routeData.routes.length > 1 ? 's' : ''} found
        </div>
      )}

      {/* Selected route info box */}
      {selRoute && (
        <div style={{ position: 'absolute', bottom: 44, left: 10, zIndex: 30, background: 'rgba(255,255,255,.97)', border: '1px solid #90caf9', borderRadius: 10, padding: '10px 14px', boxShadow: '0 2px 12px rgba(26,111,173,.12)', minWidth: 190, maxWidth: 240 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#1565c0', textTransform: 'uppercase', letterSpacing: .7, marginBottom: 4 }}>{selRoute.label}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#1a6fad' }}>{selRoute.durationText}</div>
          <div style={{ fontSize: 12, color: '#3a5a72', marginTop: 2 }}>{selRoute.distanceText}</div>
          <div style={{ fontSize: 11, color: '#6b8ea6', marginTop: 2 }}>INR {selRoute.totalCostINR.toLocaleString('en-IN')} total</div>
          <div style={{ fontSize: 10, color: '#6b8ea6', marginTop: 4, borderTop: '1px solid #e8f0f7', paddingTop: 4 }}>
            {selRoute.tollCount === 0 ? 'No toll plazas' : `${selRoute.tollCount} toll plaza${selRoute.tollCount > 1 ? 's' : ''}`} · FASTag
          </div>
        </div>
      )}

      {/* GPS + Open in Maps controls */}
      <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 30, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {/* Open in Maps — show when both cities are known */}
        {(() => {
          const sc = findCity(src), dc = findCity(dst)
          if (!sc || !dc) return null
          // Mappls directions URL: lat,lng format — opens full navigation in Mappls
          const url = `https://maps.mappls.com/directions?origin=${sc.lat},${sc.lng}&destination=${dc.lat},${dc.lng}&mode=driving`
          return (
            <a href={url} target="_blank" rel="noreferrer"
              style={{ background:'#1a6fad', borderRadius:8, padding:'7px 13px', fontSize:11, fontWeight:700, color:'#fff', boxShadow:'0 2px 10px rgba(26,111,173,.35)', display:'flex', alignItems:'center', gap:6, textDecoration:'none', whiteSpace:'nowrap' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              Open in Maps
            </a>
          )
        })()}
        {!gpsActive ? (
          <button onClick={startGPS} style={{ background: '#fff', border: '1px solid #c8daea', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 600, color: '#1a6fad', cursor: 'pointer', boxShadow: '0 1px 6px rgba(10,60,100,.08)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#90a4ae' }} />
            Live Tracking
          </button>
        ) : (
          <button onClick={stopGPS} style={{ background: '#fff', border: '1px solid #0f9a6e', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 600, color: '#0f9a6e', cursor: 'pointer', boxShadow: '0 1px 6px rgba(10,60,100,.08)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#0f9a6e', animation: 'pulse 1.5s infinite' }} />
            Live — {progress}% · Stop
          </button>
        )}
        {gpsErr && <div style={{ background: '#fff', border: '1px solid #fca5a5', borderRadius: 7, padding: '5px 10px', fontSize: 10, color: '#dc2626', maxWidth: 210, lineHeight: 1.4 }}>{gpsErr}</div>}
        {liveLatLng && <div style={{ background: 'rgba(255,255,255,.95)', border: '1px solid var(--border)', borderRadius: 7, padding: '4px 10px', fontSize: 10, color: '#3a5a72' }}>{liveLatLng[0].toFixed(4)}, {liveLatLng[1].toFixed(4)}</div>}
      </div>

      {/* Legend */}
      <div style={{ position: 'absolute', bottom: 10, right: 10, zIndex: 30, background: 'rgba(255,255,255,.97)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', boxShadow: '0 1px 6px rgba(10,60,100,.08)' }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#6b8ea6', textTransform: 'uppercase', letterSpacing: .6, marginBottom: 5 }}>Legend</div>
        {[['#1565C0', 'Selected Route', 7], ['#90a4ae', 'Alternate Route', 4], ['#0f9a6e', 'Origin', 0], ['#dc2626', 'Destination', 0]].map(([c, l, w]) => (
          <div key={String(l)} style={{ fontSize: 9, color: '#3a5a72', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
            {+w > 0 ? <div style={{ width: 16, height: +w * 0.5 + 1, background: String(c), borderRadius: 2 }} /> : <div style={{ width: 10, height: 10, borderRadius: '50%', background: String(c) }} />}
            {String(l)}
          </div>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
    </div>
  )
}
