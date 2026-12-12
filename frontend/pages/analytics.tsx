import { useEffect, useRef, useState } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { usePLOSStore } from '../context/store'
import { formatINR } from '../services/mlEngine'
import { Chart, registerables } from 'chart.js'
import NewShipmentModal from '../components/NewShipmentModal'
import { motion } from 'framer-motion'
import { BRAND, BRAND2, GREEN, AMBER, RED } from '../styles/theme'
Chart.register(...registerables)

function KPI({ label, value, sub, color=BRAND, trend }: { label:string; value:string|number; sub?:string; color?:string; trend?:'up'|'down'|'neutral' }) {
  return (
    <div className="plos-card" style={{ padding:16, borderTop:`3px solid ${color}` }}>
      <div style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.6, marginBottom:6 }}>{label}</div>
      <div style={{ display:'flex', alignItems:'baseline', gap:6 }}>
        <div style={{ fontSize:24, fontWeight:800, color, lineHeight:1 }}>{value}</div>
        {trend && <span style={{ fontSize:11, fontWeight:600, color:trend==='up'?GREEN:trend==='down'?RED:AMBER }}>{trend==='up'?'▲':trend==='down'?'▼':'—'}</span>}
      </div>
      {sub && <div style={{ fontSize:10, color:'var(--text3)', marginTop:4 }}>{sub}</div>}
    </div>
  )
}

function EmptyChart({ label }: { label:string }) {
  return (
    <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text3)', fontSize:12, border:'1px dashed var(--border)', borderRadius:8, background:'#f7fafd' }}>
      {label}
    </div>
  )
}

export default function AnalyticsPage() {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const { shipments, vehicles, alerts, predictionHistory, clearPredictions } = usePLOSStore()

  const pieRef   = useRef<HTMLCanvasElement>(null)
  const lineRef  = useRef<HTMLCanvasElement>(null)
  const barRef   = useRef<HTMLCanvasElement>(null)
  const pieI     = useRef<any>(null)
  const lineI    = useRef<any>(null)
  const barI     = useRef<any>(null)

  const total      = shipments.length
  const delivered  = shipments.filter(s => s.status === 'Delivered').length
  const delayed    = shipments.filter(s => s.status === 'Delayed' || s.status === 'At Risk').length
  const inTransit  = shipments.filter(s => s.status === 'In Transit').length
  const onTimeRate = total > 0 ? Math.round(((total - delayed) / total) * 100) : 0
  const totalDist  = shipments.reduce((a,s) => a+(s.distance_km||0), 0)
  const totalWT    = shipments.reduce((a,s) => a+(s.weight_kg||0), 0)
  const unread     = alerts.filter(a => !a.read).length

  // Status pie
  useEffect(() => {
    if (!pieRef.current || total === 0) return
    pieI.current?.destroy()
    pieI.current = new Chart(pieRef.current, {
      type:'doughnut',
      data:{ labels:['Delivered','In Transit','Delayed','Other'], datasets:[{ data:[delivered,inTransit,delayed,Math.max(0,total-delivered-inTransit-delayed)], backgroundColor:[GREEN,BRAND,RED,'#90a4ae'], borderWidth:0, hoverOffset:4 }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{ position:'right', labels:{ color:'#3a5a72', font:{ size:11 }, boxWidth:12, padding:12 } } } }
    })
    return () => pieI.current?.destroy()
  }, [total, delivered, delayed, inTransit])

  // 7-day trend
  useEffect(() => {
    if (!lineRef.current || total === 0) return
    lineI.current?.destroy()
    const now = Date.now()
    const labels = Array.from({length:7},(_,i)=>{ const d=new Date(now-(6-i)*86400000); return d.toLocaleDateString('en-IN',{month:'short',day:'numeric'}) })
    const onT  = Array.from({length:7},(_,i)=>{ const ds=new Date(now-(6-i)*86400000).toDateString(); return shipments.filter(s=>new Date(new Date(s.createdAt||now).getTime()).toDateString()===ds&&s.status==='Delivered').length })
    const del  = Array.from({length:7},(_,i)=>{ const ds=new Date(now-(6-i)*86400000).toDateString(); return shipments.filter(s=>new Date(new Date(s.createdAt||now).getTime()).toDateString()===ds&&s.status==='Delayed').length })
    lineI.current = new Chart(lineRef.current, {
      type:'line',
      data:{ labels, datasets:[{ label:'Delivered', data:onT, borderColor:GREEN, backgroundColor:'rgba(15,154,110,.08)', fill:true, tension:.4, pointRadius:3, pointBackgroundColor:GREEN },{ label:'Delayed', data:del, borderColor:RED, backgroundColor:'rgba(220,38,38,.06)', fill:true, tension:.4, pointRadius:3, pointBackgroundColor:RED }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:'#3a5a72', font:{ size:11 }, boxWidth:12 } } }, scales:{ x:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } }, y:{ beginAtZero:true, grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 }, stepSize:1 } } } }
    })
    return () => lineI.current?.destroy()
  }, [total])

  // Prediction bar
  useEffect(() => {
    if (!barRef.current || predictionHistory.length === 0) return
    barI.current?.destroy()
    const counts: Record<string,number> = {}
    predictionHistory.forEach(p => { counts[p.type]=(counts[p.type]||0)+1 })
    barI.current = new Chart(barRef.current, {
      type:'bar',
      data:{ labels:Object.keys(counts), datasets:[{ label:'Predictions', data:Object.values(counts), backgroundColor:[BRAND,BRAND2,GREEN,AMBER,RED,BRAND], borderRadius:6 }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:{ grid:{ display:false }, ticks:{ color:'#6b8ea6', font:{ size:11 } } }, y:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 }, stepSize:1 } } } }
    })
    return () => barI.current?.destroy()
  }, [predictionHistory.length])

  return (
    <Layout activePage="analytics" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>
      <PageHeader badge="AN" title="Performance Analytics"
        subtitle="Shipments · Predictions · Fleet — computed from your live session data"
        right={predictionHistory.length > 0 ? (
          <button onClick={clearPredictions}
            style={{ padding:'7px 14px', background:'rgba(220,38,38,.08)', border:'1px solid rgba(220,38,38,.2)', borderRadius:8, color:RED, fontSize:12, fontWeight:600, cursor:'pointer', flexShrink:0 }}>
            Clear History
          </button>
        ) : undefined}/>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:14 }}>
        <KPI label="Total Shipments"  value={total}             color={BRAND}  trend={total>0?'up':'neutral'} sub="all time"/>
        <KPI label="Delivered"        value={delivered}         color={GREEN}  trend={delivered>0?'up':'neutral'} sub={`${total>0?Math.round(delivered/total*100):0}% of total`}/>
        <KPI label="On-Time Rate"     value={`${onTimeRate}%`}  color={onTimeRate>=85?GREEN:onTimeRate>=70?AMBER:RED} trend={onTimeRate>=85?'up':onTimeRate>=70?'neutral':'down'}/>
        <KPI label="Delayed"          value={delayed}           color={delayed>0?RED:GREEN} trend={delayed>0?'down':'neutral'} sub={`${unread} unread alerts`}/>
        <KPI label="AI Predictions"   value={predictionHistory.length} color={BRAND2} sub="this session"/>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
        <KPI label="Total Distance"   value={`${totalDist.toLocaleString('en-IN')} km`} color={BRAND}/>
        <KPI label="Total Cargo"      value={`${(totalWT/1000).toFixed(1)} MT`}         color={AMBER}/>
        <KPI label="Fleet Vehicles"   value={vehicles.length}                            color={BRAND2}/>
        <KPI label="In Transit"       value={inTransit}                                  color={AMBER}/>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>Shipment Status Breakdown</div>
          {total === 0 ? <EmptyChart label="Add shipments to see status breakdown"/> : <div style={{ height:200 }}><canvas ref={pieRef}/></div>}
        </div>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>7-Day Delivery Trend</div>
          {total === 0 ? <EmptyChart label="No shipments in the last 7 days"/> : <div style={{ height:200 }}><canvas ref={lineRef}/></div>}
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>AI Prediction Usage by Type</div>
          {predictionHistory.length === 0 ? <EmptyChart label="Run predictions to see usage stats"/> : <div style={{ height:160 }}><canvas ref={barRef}/></div>}
        </div>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:10, textTransform:'uppercase', letterSpacing:.6 }}>Recent Predictions</div>
          {predictionHistory.length === 0 ? <EmptyChart label="No predictions yet — try the Unified Predictor"/> : (
            <div style={{ display:'flex', flexDirection:'column', gap:6, maxHeight:200, overflowY:'auto' }}>
              {predictionHistory.slice(0,10).map((p,i)=>(
                <motion.div key={i} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*.03 }}
                  style={{ display:'flex', justifyContent:'space-between', padding:'8px 10px', background:'#f7fafd', borderRadius:7, border:'1px solid var(--border)', fontSize:11 }}>
                  <span style={{ color:BRAND, fontWeight:700, textTransform:'capitalize' }}>{p.type}</span>
                  <span style={{ color:'var(--text3)' }}>{new Date(p.timestamp).toLocaleString('en-IN',{ month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}</span>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
