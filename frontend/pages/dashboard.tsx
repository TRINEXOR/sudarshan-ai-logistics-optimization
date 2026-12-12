import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND, BRAND2, GREEN, AMBER, RED } from '../styles/theme'

type StatusType = 'In Transit' | 'Delivered' | 'Delayed' | 'At Risk'
const STATUS_COLOR: Record<string, string> = {
  'In Transit': BRAND, 'Delivered': GREEN, 'Delayed': RED, 'At Risk': AMBER, 'Scheduled': '#8b5cf6', 'Pending': '#6b8ea6',
}
const STATUS_BG: Record<string, string> = {
  'In Transit': 'rgba(26,111,173,.1)', 'Delivered': 'rgba(15,154,110,.1)', 'Delayed': 'rgba(220,38,38,.1)', 'At Risk': 'rgba(217,119,6,.1)', 'Scheduled': 'rgba(139,92,246,.1)', 'Pending': 'rgba(107,142,166,.1)',
}

function StatusBadge({ status }: { status: string }) {
  const s = status as StatusType
  return (
    <span style={{ fontSize:10, fontWeight:700, color:STATUS_COLOR[s]||BRAND, background:STATUS_BG[s]||'#f0f4f8', padding:'2px 8px', borderRadius:10 }}>
      {status}
    </span>
  )
}

export default function DashboardPage() {
  const router  = useRouter()
  const [modal, setModal] = useState(false)
  const [time,  setTime]  = useState('')
  const [filter, setFilter] = useState<'all'|'active'|'delayed'>('all')

  const { shipments, vehicles, alerts, updateShipmentStatus, resetStore } = usePLOSStore()

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit', second:'2-digit' }))
    tick(); const id = setInterval(tick,1000); return () => clearInterval(id)
  }, [])

  const total      = shipments.length
  const inTransit  = shipments.filter(s=>s.status==='In Transit').length
  const delayed    = shipments.filter(s=>s.status==='Delayed'||s.status==='At Risk').length
  const delivered  = shipments.filter(s=>s.status==='Delivered').length
  const unread     = alerts.filter(a=>!a.read).length

  const filtered = shipments.filter(s => {
    if (filter==='active')  return s.status==='In Transit'
    if (filter==='delayed') return s.status==='Delayed'||s.status==='At Risk'
    return true
  })

  const onTimeRate = total > 0 ? Math.round(((total-delayed)/total)*100) : 0
  const rateColor  = onTimeRate >= 90 ? GREEN : onTimeRate >= 75 ? AMBER : RED

  return (
    <Layout activePage="dashboard" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>
      <PageHeader badge="DB" title="Operations Dashboard"
        subtitle="Live shipment tracking · Fleet status · AI alerts"
        />

      {/* KPI strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:14 }}>
        {[
          { l:'Total Shipments', v:total,            c:BRAND,  sub:'all time' },
          { l:'In Transit',      v:inTransit,         c:BRAND2, sub:'currently moving' },
          { l:'Delivered',       v:delivered,         c:GREEN,  sub:`${total>0?Math.round(delivered/total*100):0}% of total` },
          { l:'Delayed / At Risk',v:delayed,           c:delayed>0?RED:GREEN, sub:`${unread} unread alerts` },
          { l:'On-Time Rate',    v:`${onTimeRate}%`,  c:rateColor, sub:'last 30 days' },
        ].map(({ l,v,c,sub })=>(
          <div key={l} className="plos-card" style={{ padding:16, borderTop:`3px solid ${c}` }}>
            <div style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.6, marginBottom:6 }}>{l}</div>
            <div style={{ fontSize:24, fontWeight:800, color:c, lineHeight:1 }}>{v}</div>
            <div style={{ fontSize:10, color:'var(--text3)', marginTop:4 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Shipments table */}
      <div className="plos-card" style={{ marginBottom:14, overflow:'hidden' }}>
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, textTransform:'uppercase', letterSpacing:.6 }}>Shipments</div>
          <div style={{ display:'flex', gap:6 }}>
            {[['all','All'],['active','Active'],['delayed','Delayed']].map(([id,label])=>(
              <button key={id} onClick={()=>setFilter(id as any)}
                style={{ padding:'5px 12px', borderRadius:7, border:'1px solid', fontSize:11, fontWeight:600, cursor:'pointer', transition:'all .15s', background:filter===id?BRAND:'transparent', borderColor:filter===id?BRAND:'var(--border)', color:filter===id?'#fff':'var(--text2)' }}>
                {label}
              </button>
            ))}
            <button onClick={()=>setModal(true)}
              style={{ padding:'5px 14px', borderRadius:7, border:'none', background:`linear-gradient(135deg,${BRAND},${BRAND2})`, color:'#fff', fontSize:11, fontWeight:700, cursor:'pointer' }}>
              + New Shipment
            </button>
          </div>
        </div>
        {filtered.length === 0 ? (
          <div style={{ padding:40, textAlign:'center' }}>
            <div style={{ width:48, height:48, borderRadius:12, background:'#f0f4f8', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#90a4ae" strokeWidth="1.5"><path d="M20 12V8H4v4M2 8l10-5 10 5M4 8v11a1 1 0 001 1h14a1 1 0 001-1V8"/></svg>
            </div>
            <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600, marginBottom:6 }}>
              {filter==='all' ? 'No shipments yet' : `No ${filter} shipments`}
            </div>
            {filter==='all' && <button onClick={()=>setModal(true)} style={{ padding:'8px 16px', background:`linear-gradient(135deg,${BRAND},${BRAND2})`, border:'none', borderRadius:8, color:'#fff', fontSize:12, fontWeight:600, cursor:'pointer' }}>Create First Shipment</button>}
          </div>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table>
              <thead>
                <tr>
                  {['Shipment ID','Origin','Destination','Status','Weight','Distance','Created','Actions'].map(h=><th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s,i)=>(
                  <motion.tr key={s.id} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*.03 }}>
                    <td><span style={{ fontWeight:700, color:BRAND, fontSize:12 }}>{s.id}</span></td>
                    <td style={{ fontSize:12 }}>{s.source||'—'}</td>
                    <td style={{ fontSize:12 }}>{s.destination||'—'}</td>
                    <td><StatusBadge status={s.status}/></td>
                    <td style={{ fontSize:12 }}>{s.weight_kg?`${s.weight_kg.toLocaleString('en-IN')} kg`:'—'}</td>
                    <td style={{ fontSize:12 }}>{s.distance_km?`${s.distance_km.toLocaleString('en-IN')} km`:'—'}</td>
                    <td style={{ fontSize:11, color:'var(--text3)' }}>{s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    <td>
                      <select style={{ fontSize:11, background:'#f0f4f8', border:'1px solid var(--border)', borderRadius:6, padding:'3px 7px', color:'var(--text2)', cursor:'pointer' }}
                        value={s.status} onChange={e=>updateShipmentStatus(s.id, e.target.value as any)}>
                        {['In Transit','Delivered','Delayed','At Risk'].map(st=><option key={st}>{st}</option>)}
                      </select>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fleet + Alerts row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        {/* Fleet */}
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:12, textTransform:'uppercase', letterSpacing:.6 }}>Fleet Status</div>
          {vehicles.length === 0 ? (
            <div style={{ padding:24, textAlign:'center', color:'var(--text3)', fontSize:12, border:'1px dashed var(--border)', borderRadius:8 }}>No vehicles registered</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {vehicles.slice(0,6).map((v,i)=>(
                <motion.div key={v.id} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*.04 }}
                  style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 12px', background:'#f7fafd', borderRadius:8, border:'1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontSize:12, fontWeight:700, color:'var(--text)' }}>{v.vehicleId || v.id}</div>
                    <div style={{ fontSize:10, color:'var(--text3)', marginTop:1 }}>{v.type} · {v.driverName || 'No driver'}</div>
                  </div>
                  <span style={{ fontSize:10, fontWeight:700, color:v.status==='Active'?GREEN:AMBER, background:v.status==='Active'?'rgba(15,154,110,.1)':'rgba(217,119,6,.1)', padding:'2px 8px', borderRadius:10 }}>
                    {v.status}
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Alerts */}
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div style={{ fontSize:12, fontWeight:700, color:BRAND, textTransform:'uppercase', letterSpacing:.6 }}>Recent Alerts</div>
            {unread > 0 && <span style={{ fontSize:10, fontWeight:700, color:'#fff', background:RED, padding:'2px 8px', borderRadius:10 }}>{unread} unread</span>}
          </div>
          {alerts.length === 0 ? (
            <div style={{ padding:24, textAlign:'center', color:'var(--text3)', fontSize:12, border:'1px dashed var(--border)', borderRadius:8 }}>No alerts</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8, maxHeight:260, overflowY:'auto' }}>
              {alerts.slice(0,8).map((a,i)=>{
                const c = a.type==='critical'?RED:a.type==='warning'?AMBER:BRAND
                return (
                  <motion.div key={a.id} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*.04 }}
                    style={{ padding:'10px 12px', background:a.read?'#f7fafd':'rgba(26,111,173,.04)', borderRadius:8, border:`1px solid ${a.read?'var(--border)':`${c}25`}`, borderLeft:`3px solid ${c}` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                      <span style={{ fontSize:10, fontWeight:700, color:c, textTransform:'capitalize' }}>{a.type}</span>
                      <span style={{ fontSize:10, color:'var(--text3)' }}>{new Date(a.createdAt||Date.now()).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })}</span>
                    </div>
                    <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.4 }}>{a.message}</div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes dbPulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </Layout>
  )
}
