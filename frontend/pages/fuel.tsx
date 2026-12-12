import { useState, useRef, useEffect } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { predictFuel, formatINR, type FuelInput, getLiveDieselPrice, getAllCityPrices } from '../services/mlEngine'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { Chart, registerables } from 'chart.js'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND, BRAND2, GREEN, AMBER, RED, inputStyle, focusBorder, blurBorder, primaryBtn } from '../styles/theme'
Chart.register(...registerables)

const VEH  = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']
const ROAD = ['National Highway (NH)','State Highway','Mixed Urban-Highway','City Roads','Ghat/Mountain Road']
const CITIES = ['Mumbai','Delhi','Bengaluru','Chennai','Kolkata','Hyderabad','Pune','Ahmedabad','Jaipur','Lucknow','Surat','Nagpur','Kochi','Chandigarh','Patna']

function Fld({ label, err, children }: { label:string; err?:string; children:React.ReactNode }) {
  return (
    <div>
      <label className="form-label">{label}</label>
      {children}
      {err && <div style={{ fontSize:11, color:RED, marginTop:3 }}>{err}</div>}
    </div>
  )
}

export default function FuelPage() {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const addPrediction = usePLOSStore(s => s.addPrediction)
  const hist = usePLOSStore(s => s.predictionHistory.filter(p => p.type === 'fuel'))
  const chartRef = useRef<HTMLCanvasElement>(null)
  const ci = useRef<any>(null)

  const [city, setCity] = useState('Mumbai')
  const livePrice = getLiveDieselPrice(city)
  const allPrices = getAllCityPrices().slice(0,10)

  const [form, setForm] = useState<Partial<FuelInput>>({ distance_km:undefined, vehicle_type:'Heavy Truck', load_weight_kg:undefined, road_type:'National Highway (NH)', average_speed_kmh:undefined, temperature_celsius:undefined, ac_usage:false })
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string,string>>({})

  useEffect(() => {
    if (!chartRef.current || hist.length === 0) return
    ci.current?.destroy()
    const r = hist.slice(0,8).reverse()
    ci.current = new Chart(chartRef.current, {
      type:'bar',
      data:{ labels:r.map((_,i)=>`Trip ${i+1}`), datasets:[{ label:'Fuel (L)', data:r.map(p=>p.result?.totalFuel||0), backgroundColor:'rgba(26,111,173,.75)', borderRadius:4 }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } }, y:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } } } }
    })
    return () => ci.current?.destroy()
  }, [hist.length])

  const validate = () => {
    const e: Record<string,string> = {}
    if (!form.distance_km||form.distance_km<=0) e.distance_km='Enter valid distance'
    if (!form.load_weight_kg||form.load_weight_kg<=0) e.load_weight_kg='Enter cargo weight'
    if (!form.average_speed_kmh||form.average_speed_kmh<=0) e.average_speed_kmh='Enter average speed'
    if (form.temperature_celsius===undefined) e.temperature_celsius='Enter temperature'
    setErrors(e); return Object.keys(e).length===0
  }

  const run = () => {
    if (!validate()) return
    setLoading(true); setResult(null)
    setTimeout(() => {
      const inp: FuelInput = { distance_km:form.distance_km!, vehicle_type:form.vehicle_type!, load_weight_kg:form.load_weight_kg!, road_type:form.road_type!, average_speed_kmh:form.average_speed_kmh!, temperature_celsius:form.temperature_celsius!, ac_usage:form.ac_usage??false }
      const res = predictFuel(inp)
      const costINR = Math.round(res.totalFuel * livePrice.price)
      setResult({ ...res, estimatedCostINR:costINR, usedPrice:livePrice.price })
      addPrediction('fuel', inp, { ...res, estimatedCostINR:costINR })
      setLoading(false)
    }, 700)
  }

  const set = (k:keyof FuelInput, v:any) => setForm(f => ({...f,[k]:v}))
  const effColor = (e:string) => e==='Excellent'||e==='Good' ? GREEN : AMBER

  return (
    <Layout activePage="fuel" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>
      <PageHeader badge="FL" title="Fuel Consumption Predictor" subtitle="Predicts fuel consumption for a given trip and vehicle"
        right={
          <div style={{ background:'#f0f4f8', border:'1px solid var(--border)', borderRadius:10, padding:'8px 14px', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
            <div>
              <div style={{ fontSize:9, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.5 }}>Live Diesel — {livePrice.date}</div>
              <div style={{ fontSize:18, fontWeight:800, color:BRAND }}>INR {livePrice.price.toFixed(2)}<span style={{ fontSize:11, color:'var(--text3)', fontWeight:400 }}>/L · {livePrice.state}</span></div>
            </div>
            <select style={{ ...inputStyle, width:'auto', minWidth:130, padding:'6px 10px', fontSize:12 }} value={city} onChange={e=>setCity(e.target.value)}>
              {CITIES.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        }/>

      <div style={{ display:'grid', gridTemplateColumns:'360px 1fr', gap:14, alignItems:'start', marginBottom:14 }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>Trip Parameters</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Fld label="Distance (km) *" err={errors.distance_km}>
              <input style={{ ...inputStyle, borderColor:errors.distance_km?RED:'var(--border)' }} type="number" value={form.distance_km??''} onChange={e=>set('distance_km',e.target.value?+e.target.value:undefined)} placeholder="e.g. 1415" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Load Weight (kg) *" err={errors.load_weight_kg}>
              <input style={{ ...inputStyle, borderColor:errors.load_weight_kg?RED:'var(--border)' }} type="number" value={form.load_weight_kg??''} onChange={e=>set('load_weight_kg',e.target.value?+e.target.value:undefined)} placeholder="e.g. 8000" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Avg Speed (km/h) *" err={errors.average_speed_kmh}>
              <input style={{ ...inputStyle, borderColor:errors.average_speed_kmh?RED:'var(--border)' }} type="number" value={form.average_speed_kmh??''} onChange={e=>set('average_speed_kmh',e.target.value?+e.target.value:undefined)} placeholder="e.g. 65" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Temperature (°C) *" err={errors.temperature_celsius}>
              <input style={{ ...inputStyle, borderColor:errors.temperature_celsius?RED:'var(--border)' }} type="number" value={form.temperature_celsius??''} onChange={e=>set('temperature_celsius',e.target.value?+e.target.value:undefined)} placeholder="e.g. 35" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Vehicle Type">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.vehicle_type} onChange={e=>set('vehicle_type',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {VEH.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Road Type">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.road_type} onChange={e=>set('road_type',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {ROAD.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <div style={{ gridColumn:'1/-1', display:'flex', alignItems:'center', gap:10, background:'#f7fafd', border:'1px solid var(--border)', borderRadius:8, padding:'10px 12px', cursor:'pointer' }} onClick={()=>set('ac_usage',!form.ac_usage)}>
              <div style={{ width:16, height:16, border:`2px solid ${BRAND}`, borderRadius:4, background:form.ac_usage?BRAND:'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                {form.ac_usage && <div style={{ width:8, height:8, background:'#fff', borderRadius:1 }}/>}
              </div>
              <span style={{ fontSize:12.5, color:'var(--text2)' }}>AC Usage — adds 6-8% consumption in hot weather</span>
            </div>
          </div>
          <motion.button whileHover={{ scale:1.01 }} whileTap={{ scale:.98 }} onClick={run} disabled={loading}
            style={{ ...primaryBtn, marginTop:16, opacity:loading?.7:1 }}>
            {loading ? 'Computing prediction...' : 'Predict Fuel Consumption'}
          </motion.button>
        </div>

        <div>
          {!result && !loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c8daea" strokeWidth="1.5"><path d="M4 21V7l8-4 8 4v14M12 3v18M8 7h8M8 11h8M8 15h8"/></svg>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Enter trip parameters to predict fuel use</div>
              <div style={{ fontSize:11, color:'var(--text3)' }}>Today's diesel in {city}: INR {livePrice.price.toFixed(2)}/L</div>
            </div>
          )}
          {loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <div className="plos-loader"/>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Computing fuel prediction...</div>
            </div>
          )}
          {result && (
            <AnimatePresence>
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="plos-card" style={{ padding:18, textAlign:'center' }}>
                <div style={{ fontSize:52, fontWeight:900, color:AMBER, lineHeight:1 }}>{result.totalFuel}<span style={{ fontSize:22 }}>L</span></div>
                <div style={{ color:'var(--text2)', fontSize:12, marginTop:4, fontWeight:600 }}>Predicted Fuel Consumption</div>
                <div style={{ fontSize:30, fontWeight:900, color:GREEN, marginTop:12 }}>{formatINR(result.estimatedCostINR)}</div>
                <div style={{ fontSize:11, color:'var(--text3)', marginBottom:16 }}>INR {result.usedPrice?.toFixed(2)}/L in {city} today</div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:14 }}>
                  {[{l:'Per 100 km',v:`${result.fuelPer100km}L`,c:BRAND},{l:'CO2 Emitted',v:`${result.co2Emissions}kg`,c:RED},{l:'Efficiency',v:result.efficiency,c:effColor(result.efficiency)}].map(({l,v,c})=>(
                    <div key={l} style={{ background:'#f7fafd', border:`1px solid ${c}30`, borderTop:`3px solid ${c}`, borderRadius:8, padding:'12px 8px' }}>
                      <div style={{ fontSize:15, fontWeight:800, color:c }}>{v}</div>
                      <div style={{ fontSize:10, color:'var(--text3)', marginTop:3, fontWeight:600 }}>{l}</div>
                    </div>
                  ))}
                </div>
                <div style={{ textAlign:'left', padding:'10px 14px', background:'rgba(217,119,6,.06)', border:'1px solid rgba(217,119,6,.2)', borderRadius:8, marginBottom:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:AMBER, marginBottom:3 }}>Saving Tip</div>
                  <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.5 }}>{result.savingsTip}</div>
                </div>
                <div style={{ fontSize:11, color:'var(--text3)' }}>{result.comparisonVsFleetAvg}</div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:6, textTransform:'uppercase', letterSpacing:.6 }}>Today's Diesel Prices — Pan India</div>
          <div style={{ fontSize:10, color:'var(--text3)', marginBottom:10 }}>{livePrice.date} · IOCL / HPCL / BPCL · Revised daily at 6 AM IST</div>
          <table>
            <thead><tr><th>City</th><th>State</th><th>Price (INR/L)</th></tr></thead>
            <tbody>
              {allPrices.map((p:any)=>(
                <tr key={p.city} style={{ background:p.city===city?'rgba(26,111,173,.05)':undefined }}>
                  <td style={{ fontWeight:p.city===city?700:400, color:p.city===city?BRAND:'var(--text2)' }}>{p.city}</td>
                  <td style={{ fontSize:11, color:'var(--text3)' }}>{p.state}</td>
                  <td style={{ fontWeight:700, color:BRAND }}>{p.price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>Your Fuel Prediction History</div>
          {hist.length===0
            ? <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text3)', fontSize:12, border:'1px dashed var(--border)', borderRadius:8 }}>Run predictions to build history</div>
            : <div style={{ height:200 }}><canvas ref={chartRef}/></div>}
          {hist.length>0&&(
            <div style={{ marginTop:12 }}>
              {hist.slice(0,4).map((p,i)=>(
                <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:11, padding:'6px 0', borderBottom:'1px solid var(--border)', color:'var(--text2)' }}>
                  <span>{(p.result as any)?.totalFuel}L · {formatINR((p.result as any)?.estimatedCostINR||0)}</span>
                  <span style={{ color:'var(--text3)' }}>{new Date(p.timestamp).toLocaleDateString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
