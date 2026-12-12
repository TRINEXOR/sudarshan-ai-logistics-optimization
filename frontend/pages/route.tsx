import { useState, useRef } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { optimizeRoute, formatINR, INDIAN_CITIES, type RouteInput } from '../services/mlEngine'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND, BRAND2, GREEN, inputStyle, focusBorder, blurBorder, primaryBtn } from '../styles/theme'

const ALGO = ['A* Algorithm','Dijkstra','Genetic Algorithm','VRP Solver']
const VEH  = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']
const PRIO = ['Fuel Efficient','Fastest','Lowest Cost','Balanced']

function Fld({ label, err, children }: { label:string; err?:string; children:React.ReactNode }) {
  return (
    <div>
      <label className="form-label">{label}</label>
      {children}
      {err && <div style={{ fontSize:11, color:'var(--red)', marginTop:3 }}>{err}</div>}
    </div>
  )
}

function drawCanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')!
  canvas.width = canvas.offsetWidth*2; canvas.height = canvas.offsetHeight*2; ctx.scale(2,2)
  const W=canvas.offsetWidth/2, H=canvas.offsetHeight/2
  ctx.fillStyle='#f7fafd'; ctx.fillRect(0,0,W,H)
  ctx.strokeStyle='rgba(200,218,234,.5)'; ctx.lineWidth=.5
  for(let x=0;x<W;x+=22){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  for(let y=0;y<H;y+=22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  [[H/2-18,'#1a6fad',false],[H/2+20,'#8b5cf6',true],[H/2+40,'#90a4ae',true]].forEach(([y,col,dash]:any)=>{
    ctx.beginPath();ctx.setLineDash(dash?[5,4]:[]);ctx.strokeStyle=col;ctx.lineWidth=dash?1.4:3
    ctx.moveTo(W*.1,H/2);ctx.bezierCurveTo(W*.35,y,W*.65,y,W*.9,H/2);ctx.stroke();ctx.setLineDash([])
  })
  ;[[W*.1,H/2,'#0f9a6e','Origin'],[W*.9,H/2,'#dc2626','Destination']].forEach(([x,y,c,lbl]:any)=>{
    ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
    ctx.fillStyle='#0f2233';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(lbl,x,y-12)
  })
}

export default function RoutePage() {
  const router  = useRouter()
  const [modal, setModal] = useState(false)
  const addPrediction = usePLOSStore(s => s.addPrediction)
  const mapRef  = useRef<HTMLCanvasElement>(null)
  const [form, setForm] = useState<Partial<RouteInput>>({ source:'', destination:'', algorithm:'A* Algorithm', vehicle_type:'Heavy Truck', cargo_weight_kg:undefined, priority:'Fuel Efficient' })
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string,string>>({})

  const validate = () => {
    const e: Record<string,string> = {}
    if (!form.source) e.source='Select source city'
    if (!form.destination) e.destination='Select destination'
    if (form.source===form.destination&&form.source) e.destination='Must differ from source'
    if (!form.cargo_weight_kg||form.cargo_weight_kg<=0) e.cargo_weight_kg='Enter cargo weight'
    setErrors(e); return Object.keys(e).length===0
  }

  const run = () => {
    if (!validate()) return
    setLoading(true); setResult(null)
    setTimeout(() => {
      const inp: RouteInput = { source:form.source!, destination:form.destination!, algorithm:form.algorithm!, vehicle_type:form.vehicle_type!, cargo_weight_kg:form.cargo_weight_kg!, priority:form.priority! }
      const res = optimizeRoute(inp)
      setResult(res); addPrediction('route', inp, res)
      setTimeout(() => drawCanvas(mapRef.current), 100)
      setLoading(false)
    }, 800)
  }

  const set = (k:keyof RouteInput, v:any) => setForm(f => ({...f,[k]:v}))

  return (
    <Layout activePage="route" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>
      <PageHeader badge="RO" title="Route Optimization Engine" subtitle="Optimizes route for fuel efficiency, time, and cost" />

      <div style={{ display:'grid', gridTemplateColumns:'360px 1fr', gap:14, alignItems:'start' }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>Route Parameters</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Fld label="Source City *" err={errors.source}>
              <select style={{ ...inputStyle, appearance:'none' as any, borderColor:errors.source?'var(--red)':'var(--border)' }} value={form.source} onChange={e=>set('source',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                <option value="">Select source</option>
                {INDIAN_CITIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </Fld>
            <Fld label="Destination City *" err={errors.destination}>
              <select style={{ ...inputStyle, appearance:'none' as any, borderColor:errors.destination?'var(--red)':'var(--border)' }} value={form.destination} onChange={e=>set('destination',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                <option value="">Select destination</option>
                {INDIAN_CITIES.filter(c=>c!==form.source).map(c=><option key={c}>{c}</option>)}
              </select>
            </Fld>
            <Fld label="Algorithm">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.algorithm} onChange={e=>set('algorithm',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {ALGO.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Priority">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.priority} onChange={e=>set('priority',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {PRIO.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Vehicle Type">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.vehicle_type} onChange={e=>set('vehicle_type',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {VEH.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Cargo Weight (kg) *" err={errors.cargo_weight_kg}>
              <input style={{ ...inputStyle, borderColor:errors.cargo_weight_kg?'var(--red)':'var(--border)' }} type="number" value={form.cargo_weight_kg??''} onChange={e=>set('cargo_weight_kg',e.target.value?+e.target.value:undefined)} placeholder="e.g. 8000" onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
          </div>
          <motion.button whileHover={{ scale:1.01 }} whileTap={{ scale:.98 }} style={{ ...primaryBtn, marginTop:16, opacity:loading?.7:1 }} onClick={run} disabled={loading}>
            {loading ? `Running ${form.algorithm}...` : 'Optimize Route'}
          </motion.button>
        </div>

        <div>
          {!result && !loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c8daea" strokeWidth="1.5"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Select cities and run route optimization</div>
            </div>
          )}
          {loading && (
            <div className="plos-card" style={{ minHeight:300, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <div className="plos-loader"/>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Running {form.algorithm} on NH network...</div>
            </div>
          )}
          {result && (
            <AnimatePresence>
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="plos-card" style={{ padding:18 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
                  <div style={{ width:20, height:20, borderRadius:6, background:'rgba(15,154,110,.12)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0f9a6e" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                  </div>
                  <div style={{ fontSize:12, fontWeight:700, color:GREEN, textTransform:'uppercase', letterSpacing:.5 }}>Optimal Route — {result.algorithmUsed}</div>
                </div>
                <div style={{ background:'#f7fafd', border:'1px solid var(--border)', borderTop:`3px solid ${GREEN}`, borderRadius:10, padding:16, marginBottom:14 }}>
                  <div style={{ fontWeight:700, color:'var(--text)', fontSize:13, marginBottom:12 }}>{result.bestRoute.name}</div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:8 }}>
                    {[['Distance',`${result.bestRoute.distance.toLocaleString('en-IN')} km`],['Travel Time',result.bestRoute.time],['Fuel Required',`${result.bestRoute.fuelLitres} L`],['Total Cost',formatINR(result.bestRoute.costINR)]].map(([l,v])=>(
                      <div key={l} style={{ textAlign:'center', background:'#fff', border:'1px solid var(--border)', borderRadius:7, padding:10 }}>
                        <div style={{ fontSize:15, fontWeight:800, color:BRAND }}>{v}</div>
                        <div style={{ fontSize:10, color:'var(--text3)', marginTop:3, fontWeight:600 }}>{l}</div>
                      </div>
                    ))}
                  </div>
                  {result.bestRoute.waypoints?.length > 0 && (
                    <div style={{ fontSize:11, color:'var(--text2)', marginTop:10 }}>
                      <strong style={{ color:'var(--text)' }}>Via: </strong>{result.bestRoute.waypoints.join(' — ')}
                    </div>
                  )}
                </div>
                {result.alternativeRoutes?.length > 0 && (
                  <div style={{ marginBottom:12 }}>
                    <div style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:6 }}>Alternate Routes</div>
                    {result.alternativeRoutes.map((r:any,i:number)=>(
                      <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'8px 12px', background:'#fff', border:'1px solid var(--border)', borderRadius:8, marginBottom:6, fontSize:11 }}>
                        <span style={{ color:'var(--text2)' }}>{r.name}</span>
                        <span style={{ color:'var(--text3)' }}>{r.distance}km · {r.time} · {formatINR(r.costINR)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ padding:'10px 14px', background:'rgba(26,111,173,.05)', border:'1px solid rgba(26,111,173,.15)', borderRadius:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:BRAND, marginBottom:3 }}>Recommendation</div>
                  <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.5 }}>{result.recommendation}</div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

    
    </Layout>
  )
}
