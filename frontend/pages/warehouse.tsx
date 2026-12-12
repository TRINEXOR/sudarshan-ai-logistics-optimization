import { useEffect, useRef, useState } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { forecastDemand } from '../services/mlEngine'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { Chart, registerables } from 'chart.js'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND, BRAND2, GREEN, AMBER, RED, inputStyle, focusBorder, blurBorder } from '../styles/theme'
Chart.register(...registerables)

const STATES = ['Maharashtra','Delhi NCR','Karnataka','Tamil Nadu','West Bengal','Telangana','Gujarat','Rajasthan','Uttar Pradesh','Kerala','Punjab','Bihar']
const WH_IDS = ['W-1','W-2','W-3','W-4','W-5','W-6']

function UtilBar({ pct }: { pct: number }) {
  const c = pct > 90 ? RED : pct > 70 ? AMBER : GREEN
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'var(--text3)', marginBottom:3 }}>
        <span>Utilization</span><span style={{ fontWeight:700, color:c }}>{pct}%</span>
      </div>
      <div style={{ height:5, background:'#e8f0f7', borderRadius:3, overflow:'hidden' }}>
        <motion.div initial={{ width:0 }} animate={{ width:`${pct}%` }} transition={{ duration:.7 }}
          style={{ height:'100%', background:c, borderRadius:3 }}/>
      </div>
    </div>
  )
}

export default function WarehousePage() {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const { warehouses, addWarehouse, deleteWarehouse, resetStore } = usePLOSStore()
  const [addOpen, setAddOpen] = useState(false)
  const [whForm, setWhForm] = useState({ whId:'', name:'', city:'', state:'Maharashtra', capMT:0, currMT:0 })
  const [errors, setErrors] = useState<Record<string,string>>({})
  const [selId, setSelId] = useState<string|null>(null)
  const [days, setDays] = useState(14)
  const chartRef = useRef<HTMLCanvasElement>(null)
  const ci = useRef<any>(null)

  const selWH = warehouses.find(w => w.id === selId)

  const runForecast = (whId:string, d:number, warehouseId:string) => {
    setSelId(whId)
    if (!chartRef.current) return
    ci.current?.destroy()
    const res = forecastDemand(warehouseId, d)
    if (!res || res.length === 0) return
    ci.current = new Chart(chartRef.current, {
      type:'line',
      data:{ labels:res.map((_:any,i:number)=>`Day ${i+1}`), datasets:[{ label:'Forecasted Demand (Orders)', data:res.map((x:any)=>x.orders), borderColor:BRAND, backgroundColor:'rgba(26,111,173,.08)', fill:true, tension:.4, pointRadius:3, pointBackgroundColor:BRAND }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:'#3a5a72', font:{ size:11 } } } }, scales:{ x:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } }, y:{ grid:{ color:'#e8f0f7' }, ticks:{ color:'#6b8ea6', font:{ size:10 } } } } }
    })
  }

  const validate = () => {
    const e: Record<string,string> = {}
    if (!whForm.whId) e.whId='Required'
    if (!whForm.name.trim()) e.name='Required'
    if (!whForm.city.trim()) e.city='Required'
    if (whForm.capMT <= 0) e.capMT='Must be > 0'
    setErrors(e); return Object.keys(e).length === 0
  }

  const submitWH = () => {
    if (!validate()) return
    addWarehouse({ warehouseId:whForm.whId, name:whForm.name, city:whForm.city, state:whForm.state, capacityMT:whForm.capMT, currentMT:whForm.currMT })
    setWhForm({ whId:'', name:'', city:'', state:'Maharashtra', capMT:0, currMT:0 })
    setAddOpen(false)
  }

  return (
    <Layout activePage="warehouse" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>
      <PageHeader badge="WH" title="Warehouse Demand Forecasting"
        subtitle="Prophet-style time series forecasting — add warehouses and generate demand projections"
        right={
          <div style={{ display:'flex', gap:8, flexShrink:0 }}>
            
            <button onClick={()=>setAddOpen(true)}
              style={{ padding:'8px 16px', background:`linear-gradient(135deg,${BRAND},${BRAND2})`, border:'none', borderRadius:8, color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' }}>
              + Add Warehouse
            </button>
          </div>
        }/>

      <AnimatePresence>
        {addOpen && (
          <div style={{ position:'fixed', inset:0, background:'rgba(15,34,51,.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }} onClick={()=>setAddOpen(false)}>
            <motion.div initial={{ scale:.95,opacity:0 }} animate={{ scale:1,opacity:1 }} exit={{ scale:.95,opacity:0 }}
              style={{ background:'#fff', borderRadius:14, padding:24, width:'100%', maxWidth:500, boxShadow:'0 16px 48px rgba(0,0,0,.18)' }} onClick={e=>e.stopPropagation()}>
              <div style={{ fontSize:14, fontWeight:800, color:'var(--text)', marginBottom:16 }}>Add Warehouse</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {[['Warehouse ID','select',whForm.whId,(v:string)=>setWhForm({...whForm,whId:v}),errors.whId,WH_IDS],
                  ['Name','text',whForm.name,(v:string)=>setWhForm({...whForm,name:v}),errors.name],
                  ['City','text',whForm.city,(v:string)=>setWhForm({...whForm,city:v}),errors.city],
                  ['State','select',whForm.state,(v:string)=>setWhForm({...whForm,state:v}),'',STATES]].map(([lbl,type,val,onChange,err,opts]:any)=>(
                  <div key={lbl}>
                    <label className="form-label">{lbl}</label>
                    {type==='select'
                      ? <select style={{ ...inputStyle, appearance:'none' as any, borderColor:err?RED:'var(--border)' }} value={val} onChange={e=>onChange(e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                          {!opts?.includes(val) && <option value="">Select</option>}
                          {opts.map((o:string)=><option key={o}>{o}</option>)}
                        </select>
                      : <input style={{ ...inputStyle, borderColor:err?RED:'var(--border)' }} value={val} onChange={e=>onChange(e.target.value)} onFocus={focusBorder} onBlur={blurBorder}/>}
                    {err && <div style={{ fontSize:11, color:RED, marginTop:3 }}>{err}</div>}
                  </div>
                ))}
                <div>
                  <label className="form-label">Capacity (MT)</label>
                  <input style={{ ...inputStyle, borderColor:errors.capMT?RED:'var(--border)' }} type="number" value={whForm.capMT||''} onChange={e=>setWhForm({...whForm,capMT:+e.target.value})} placeholder="1000" onFocus={focusBorder} onBlur={blurBorder}/>
                  {errors.capMT && <div style={{ fontSize:11, color:RED, marginTop:3 }}>{errors.capMT}</div>}
                </div>
                <div>
                  <label className="form-label">Current Stock (MT)</label>
                  <input style={inputStyle} type="number" value={whForm.currMT||''} onChange={e=>setWhForm({...whForm,currMT:+e.target.value})} placeholder="650" onFocus={focusBorder} onBlur={blurBorder}/>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, marginTop:18 }}>
                <button onClick={()=>setAddOpen(false)} style={{ flex:1, padding:10, background:'#f0f4f8', border:'1px solid var(--border)', borderRadius:8, fontSize:13, cursor:'pointer', fontWeight:600, color:'var(--text2)' }}>Cancel</button>
                <button onClick={submitWH} style={{ flex:1, padding:10, background:`linear-gradient(135deg,${BRAND},${BRAND2})`, border:'none', borderRadius:8, color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer' }}>Add Warehouse</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div style={{ display:'grid', gridTemplateColumns:'280px 1fr', gap:14, alignItems:'start' }}>
        <div>
          {warehouses.length === 0 ? (
            <div className="plos-card" style={{ padding:24, textAlign:'center' }}>
              <div style={{ width:44, height:44, borderRadius:12, background:'#f0f4f8', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 10px' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#90a4ae" strokeWidth="1.7"><path d="M2 22V7l10-5 10 5v15M2 13h20M12 7v15"/></svg>
              </div>
              <div style={{ fontSize:12, color:'var(--text2)', marginBottom:10 }}>No warehouses yet</div>
              <button onClick={()=>setAddOpen(true)} style={{ padding:'8px 16px', background:`linear-gradient(135deg,${BRAND},${BRAND2})`, border:'none', borderRadius:8, color:'#fff', fontSize:12, fontWeight:600, cursor:'pointer' }}>Add First Warehouse</button>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {warehouses.map(wh => {
                const pct = wh.capacityMT > 0 ? Math.round((wh.currentMT/wh.capacityMT)*100) : 0
                const sel = selId === wh.id
                return (
                  <motion.div key={wh.id} whileHover={{ scale:1.01 }}
                    className="plos-card" style={{ padding:14, cursor:'pointer', border:`2px solid ${sel?BRAND:'var(--border)'}`, background:sel?'rgba(26,111,173,.04)':'#fff' }}
                    onClick={()=>runForecast(wh.id, days, wh.warehouseId)}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                      <div>
                        <div style={{ fontSize:13, fontWeight:700, color:sel?BRAND:'var(--text)' }}>{wh.name}</div>
                        <div style={{ fontSize:11, color:'var(--text3)', marginTop:1 }}>{wh.city}, {wh.state}</div>
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
                        <span style={{ fontSize:9, fontWeight:700, color:'#fff', background:GREEN, padding:'2px 7px', borderRadius:8 }}>Active</span>
                        <button onClick={e=>{e.stopPropagation();deleteWarehouse(wh.id)}}
                          style={{ fontSize:10, color:RED, background:'transparent', border:'none', cursor:'pointer', padding:0 }}>Remove</button>
                      </div>
                    </div>
                    <div style={{ fontSize:11, color:'var(--text2)', marginBottom:6 }}>{wh.currentMT} / {wh.capacityMT} MT</div>
                    <UtilBar pct={pct}/>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>

        <div>
          {!selWH ? (
            <div className="plos-card" style={{ minHeight:360, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c8daea" strokeWidth="1.5"><path d="M3 3v18h18M7 16l4-4 4 4 4-4"/></svg>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Select a warehouse to view demand forecast</div>
              {warehouses.length === 0 && <div style={{ fontSize:11, color:'var(--text3)' }}>Add a warehouse first</div>}
            </div>
          ) : (
            <div className="plos-card" style={{ padding:18 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:'var(--text)' }}>{selWH.name} — Demand Forecast</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:1 }}>{selWH.city} · {selWH.capacityMT} MT capacity</div>
                </div>
                <div style={{ display:'flex', gap:6 }}>
                  {[7,14,30].map(d=>(
                    <button key={d} onClick={()=>{ setDays(d); runForecast(selWH.id, d, selWH.warehouseId) }}
                      style={{ padding:'5px 12px', borderRadius:7, border:'1px solid', fontSize:11, fontWeight:600, cursor:'pointer', transition:'all .15s', background:days===d?BRAND:'transparent', borderColor:days===d?BRAND:'var(--border)', color:days===d?'#fff':'var(--text2)' }}>
                      {d}d
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ height:240 }}><canvas ref={chartRef}/></div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginTop:14 }}>
                {[['Capacity',`${selWH.capacityMT} MT`,BRAND],['Current Stock',`${selWH.currentMT} MT`,AMBER],['Utilization',`${selWH.capacityMT>0?Math.round((selWH.currentMT/selWH.capacityMT)*100):0}%`,GREEN]].map(([l,v,c])=>(
                  <div key={l} style={{ textAlign:'center', background:'#f7fafd', border:`1px solid ${c as string}30`, borderTop:`3px solid ${c as string}`, borderRadius:8, padding:12 }}>
                    <div style={{ fontSize:18, fontWeight:800, color:c as string }}>{v}</div>
                    <div style={{ fontSize:10, color:'var(--text3)', marginTop:3, fontWeight:600 }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
