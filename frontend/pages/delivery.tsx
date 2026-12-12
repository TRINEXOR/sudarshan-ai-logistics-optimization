import { useState, useRef, useEffect } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { predictDelivery, type DeliveryInput } from '../services/mlEngine'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { motion, AnimatePresence } from 'framer-motion'
import { Chart, registerables } from 'chart.js'
import { BRAND, BRAND2, GREEN, AMBER, RED, riskColor, inputStyle, focusBorder, blurBorder, primaryBtn } from '../styles/theme'
Chart.register(...registerables)

const WEATHER = ['Clear','Cloudy','Rain','Heavy Rain','Fog','Hail','Cyclone']
const TRAFFIC = ['Low','Moderate','High','Severe']
const VEHICLE = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']

function Fld({ label, err, children }: { label:string; err?:string; children:React.ReactNode }) {
  return (
    <div>
      <label className="form-label">{label}</label>
      {children}
      {err && <div style={{ fontSize:11, color:RED, marginTop:3 }}>{err}</div>}
    </div>
  )
}

export default function DeliveryPage() {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const addPrediction = usePLOSStore(s => s.addPrediction)
  const hist = usePLOSStore(s => s.predictionHistory.filter(p => p.type === 'delivery'))
  const chartRef = useRef<HTMLCanvasElement>(null)
  const ci = useRef<any>(null)

  const [form, setForm] = useState<Partial<DeliveryInput>>({
    distance_km:undefined, weather:'Clear', traffic:'Moderate',
    vehicle_type:'Heavy Truck', driver_experience_years:undefined,
    package_weight_kg:undefined, departure_hour:undefined,
  })
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string,string>>({})

  useEffect(() => {
    if (!chartRef.current || hist.length === 0) return
    ci.current?.destroy()
    const recent = hist.slice(0,10).reverse()
    ci.current = new Chart(chartRef.current, {
      type:'line',
      data:{ labels:recent.map((_,i) => `#${i+1}`), datasets:[{ label:'Confidence %', data:recent.map(p => p.result?.confidence || 0), borderColor:BRAND, backgroundColor:'rgba(26,111,173,.08)', fill:true, tension:.4, pointRadius:4, pointBackgroundColor:BRAND }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } }, y:{ min:70, max:100, grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 }, callback:(v:any)=>v+'%' } } } }
    })
    return () => { ci.current?.destroy() }
  }, [hist.length])

  const validate = () => {
    const e: Record<string,string> = {}
    if (!form.distance_km || form.distance_km <= 0) e.distance_km = 'Enter valid distance'
    if (form.driver_experience_years === undefined || form.driver_experience_years < 0) e.driver_experience_years = 'Enter driver experience'
    if (!form.package_weight_kg || form.package_weight_kg <= 0) e.package_weight_kg = 'Enter cargo weight'
    setErrors(e); return Object.keys(e).length === 0
  }

  const run = () => {
    if (!validate()) return
    setLoading(true); setResult(null)
    setTimeout(() => {
      const inp: DeliveryInput = {
        distance_km:form.distance_km!, weather:form.weather!, traffic:form.traffic!,
        vehicle_type:form.vehicle_type!, driver_experience_years:form.driver_experience_years!,
        package_weight_kg:form.package_weight_kg!, departure_hour:form.departure_hour ?? 9,
      }
      const res = predictDelivery(inp)
      setResult(res); addPrediction('delivery', inp, res); setLoading(false)
    }, 900)
  }

  const set = (k:keyof DeliveryInput, v:any) => setForm(f => ({...f,[k]:v}))

  return (
    <Layout activePage="delivery" onNavigate={p => router.push(`/${p}`)} onNewShipment={() => setModal(true)}>
      <NewShipmentModal open={modal} onClose={() => setModal(false)} />
      <PageHeader badge="DP" title="Delivery Delay Predictor" subtitle="Predicts on-time delivery probability" />

      <div style={{ display:'grid', gridTemplateColumns:'360px 1fr', gap:14, alignItems:'start' }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>Shipment Details</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Fld label="Distance (km) *" err={errors.distance_km}>
              <input style={{ ...inputStyle, borderColor:errors.distance_km?RED:'var(--border)' }} type="number" value={form.distance_km??''} onChange={e=>set('distance_km',e.target.value?+e.target.value:undefined)} placeholder="e.g. 1415" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Package Weight (kg) *" err={errors.package_weight_kg}>
              <input style={{ ...inputStyle, borderColor:errors.package_weight_kg?RED:'var(--border)' }} type="number" value={form.package_weight_kg??''} onChange={e=>set('package_weight_kg',e.target.value?+e.target.value:undefined)} placeholder="e.g. 3500" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Driver Exp. (yrs) *" err={errors.driver_experience_years}>
              <input style={{ ...inputStyle, borderColor:errors.driver_experience_years?RED:'var(--border)' }} type="number" value={form.driver_experience_years??''} onChange={e=>set('driver_experience_years',e.target.value?+e.target.value:undefined)} placeholder="e.g. 5" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Departure Hour (0-23)">
              <input style={inputStyle} type="number" min="0" max="23" value={form.departure_hour??''} onChange={e=>set('departure_hour',e.target.value?+e.target.value:undefined)} placeholder="e.g. 8" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Weather Condition">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.weather} onChange={e=>set('weather',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {WEATHER.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Traffic Level">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.traffic} onChange={e=>set('traffic',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {TRAFFIC.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <div style={{ gridColumn:'1/-1' }}>
              <Fld label="Vehicle Type">
                <select style={{ ...inputStyle, appearance:'none' as any }} value={form.vehicle_type} onChange={e=>set('vehicle_type',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                  {VEHICLE.map(o=><option key={o}>{o}</option>)}
                </select>
              </Fld>
            </div>
          </div>
          <motion.button whileHover={{ scale:1.01 }} whileTap={{ scale:.98 }} style={{ ...primaryBtn, marginTop:16, opacity:loading?.7:1 }} onClick={run} disabled={loading}>
            {loading ? 'Running model...' : 'Predict Delivery Delay'}
          </motion.button>
        </div>

        <div>
          {!result && !loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c8daea" strokeWidth="1.5"><path d="M20 12V8H4v4M2 8l10-5 10 5M4 8v11a1 1 0 001 1h14a1 1 0 001-1V8"/></svg>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Fill details and run prediction</div>
            </div>
          )}
          {loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <div className="plos-loader"/>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Running Gradient Boosting model...</div>
            </div>
          )}
          {result && (
            <AnimatePresence>
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="plos-card" style={{ padding:18 }}>
                <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>Prediction Result</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:14 }}>
                  {[{l:'On-Time Probability',v:`${result.onTimeProbability}%`,c:GREEN},{l:'Delay Risk',v:`${result.delayProbability}%`,c:RED},{l:'Risk Level',v:result.riskLevel,c:riskColor(result.riskLevel)}].map(({l,v,c})=>(
                    <div key={l} style={{ background:'#f7fafd', border:`1px solid ${c}30`, borderTop:`3px solid ${c}`, borderRadius:8, padding:'14px 8px', textAlign:'center' }}>
                      <div style={{ fontSize:22, fontWeight:800, color:c }}>{v}</div>
                      <div style={{ fontSize:10, color:'var(--text3)', marginTop:4, fontWeight:600 }}>{l}</div>
                    </div>
                  ))}
                </div>
                <div style={{ padding:'10px 14px', background:'rgba(217,119,6,.06)', border:'1px solid rgba(217,119,6,.2)', borderRadius:8, marginBottom:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:AMBER, marginBottom:3 }}>Primary Risk Factor</div>
                  <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.5 }}>{result.primaryRisk}</div>
                </div>
                <div style={{ padding:'10px 14px', background:'rgba(26,111,173,.05)', border:'1px solid rgba(26,111,173,.15)', borderRadius:8, marginBottom:10 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:BRAND, marginBottom:3 }}>Recommendation</div>
                  <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.5 }}>{result.recommendation}</div>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', paddingTop:10, borderTop:'1px solid var(--border)', fontSize:11, color:'var(--text3)' }}>
                  <span>ETA: <strong style={{ color:'var(--text)' }}>{result.eta}</strong></span>
                  <span>Confidence: <strong style={{ color:'var(--text)' }}>{result.confidence}%</strong></span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <div className="plos-card" style={{ padding:18, marginTop:14 }}>
        <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>Confidence History</div>
        {hist.length === 0
          ? <div style={{ height:100, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text3)', fontSize:12, border:'1px dashed var(--border)', borderRadius:8 }}>Run predictions to build history</div>
          : <div style={{ height:150 }}><canvas ref={chartRef}/></div>}
      </div>
    </Layout>
  )
}
