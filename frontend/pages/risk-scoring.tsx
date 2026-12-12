import { useState } from 'react'
import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND, BRAND2, GREEN, AMBER, RED, PURPLE, inputStyle, focusBorder, blurBorder, primaryBtn } from '../styles/theme'

const ZONES = [
  { zone:'NH-44: Jalandhar–Jammu',        risk:88, reason:'Sharp mountain curves, landslides, extreme winter weather' },
  { zone:'NH-44: Nagpur–Hyderabad',       risk:82, reason:'High truck density, narrow lanes, cattle crossings' },
  { zone:'NH-19: Delhi–Kanpur',           risk:75, reason:'Heavy mixed traffic, trucks and cars, poor road quality' },
  { zone:'NH-16: Bhubaneswar–Vizag',      risk:71, reason:'Cyclone-prone coast, poor drainage, wildlife crossings' },
  { zone:'NH-48: Mumbai–Pune Expressway', risk:68, reason:'High speed, dense fog in winter, sudden lane changes' },
  { zone:'NH-48: Bengaluru–Chennai',      risk:58, reason:'High speed, rain-prone, frequent construction zones' },
]
const WX_R: Record<string,number> = { Clear:0,Cloudy:5,Rain:25,'Heavy Rain':45,Fog:40,Hail:55,Cyclone:90 }
const TR_R: Record<string,number> = { Low:5,Moderate:20,High:40,Severe:65 }
const VH_R: Record<string,number> = { 'Mini Truck':10,'Light Commercial':8,'Medium Truck':15,'Heavy Truck':20,'Container Truck':25,'Refrigerated':22 }

function calc(inp:{ hrs:number; hour:number; weather:string; traffic:string; veh:string; km:number; days:number }) {
  let fatigue = inp.hrs>=10?90:inp.hrs>=8?60:inp.hrs>=6?35:inp.hrs*4
  if(inp.hour<=4) fatigue+=35; else if(inp.hour>=22) fatigue+=25; else if(inp.hour>=14&&inp.hour<=16) fatigue+=10
  if(inp.days>=6) fatigue+=20; else if(inp.days>=4) fatigue+=10
  fatigue=Math.min(fatigue,100)
  const wx=WX_R[inp.weather]??10, tr=TR_R[inp.traffic]??20, vh=VH_R[inp.veh]??15
  const rt=inp.km>1200?35:inp.km>700?22:inp.km>300?12:5
  const total=Math.min(Math.round(fatigue*.35+wx*.22+tr*.20+rt*.13+vh*.10),100)
  const level=total>=80?'Critical':total>=60?'High':total>=40?'Medium':total>=20?'Low':'Safe'
  const color=total>=80?RED:total>=60?'#ef4444':total>=40?AMBER:total>=20?BRAND:GREEN
  const rec=total>=80?'STOP DRIVING. Rest minimum 8 hours. Contact fleet manager immediately.'
    :total>=60?'Mandatory rest of 2-3 hours required. Reduce speed by 20%. Alert fleet manager.'
    :total>=40?'Take 30-min rest at next stop. Stay hydrated. Avoid risky overtaking.'
    :total>=20?'Proceed with standard precautions. Rest 10 min every 2 hours.'
    :'All conditions optimal. Proceed normally. Stay alert.'
  const premium=Math.round(3.2*(1+(total/100)*1.8)*10)/10
  return { total,fatigue,wx,tr,rt,vh,level,color,rec,restReq:total>=60,premium }
}

function Fld({ label, warn, children }: { label:string; warn?:string; children:React.ReactNode }) {
  return (
    <div>
      <label className="form-label">{label}</label>
      {children}
      {warn && <div style={{ fontSize:10, color:AMBER, marginTop:3, fontWeight:600 }}>{warn}</div>}
    </div>
  )
}

function ScoreBar({ label, value, color }: { label:string; value:number; color:string }) {
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--text2)', marginBottom:4 }}>
        <span>{label}</span><span style={{ fontWeight:700, color }}>{value}</span>
      </div>
      <div style={{ height:6, background:'#e8f0f7', borderRadius:3, overflow:'hidden' }}>
        <motion.div initial={{ width:0 }} animate={{ width:`${value}%` }} transition={{ duration:.7, ease:'easeOut' }}
          style={{ height:'100%', background:color, borderRadius:3 }}/>
      </div>
    </div>
  )
}

const WX = ['Clear','Cloudy','Rain','Heavy Rain','Fog','Hail','Cyclone']
const TR = ['Low','Moderate','High','Severe']
const VH = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']

export default function RiskPage() {
  const router = useRouter()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ hrs:0, hour:9, weather:'Clear', traffic:'Moderate', veh:'Heavy Truck', km:800, days:2 })
  const [result, setResult] = useState<ReturnType<typeof calc>|null>(null)
  const [loading, setLoading] = useState(false)

  const run = () => { setLoading(true); setResult(null); setTimeout(()=>{ setResult(calc(form)); setLoading(false) },700) }
  const set = (k:string, v:any) => setForm(f=>({...f,[k]:v}))

  return (
    <Layout activePage="risk-scoring" onNavigate={p=>router.push(`/${p}`)} onNewShipment={()=>setModal(true)}>
      <NewShipmentModal open={modal} onClose={()=>setModal(false)}/>

      <PageHeader badge="RS" title="AI Risk Scoring Engine" subtitle="Fatigue · Weather · Traffic · Route danger — composite safety score for every trip"
        right={
          <div style={{ display:'flex', gap:10 }}>
            {[['4.5L','Accidents/yr',RED],['1.5L','Deaths/yr',RED],['40%','Commercial',AMBER]].map(([v,l,c])=>(
              <div key={l} style={{ textAlign:'center', background:`${c}12`, border:`1px solid ${c}35`, borderRadius:8, padding:'6px 12px' }}>
                <div style={{ fontSize:15, fontWeight:800, color:c }}>{v}</div>
                <div style={{ fontSize:9, color:'var(--text3)', marginTop:1 }}>{l}</div>
              </div>
            ))}
          </div>
        }/>

      <div style={{ display:'grid', gridTemplateColumns:'360px 1fr', gap:14, alignItems:'start', marginBottom:14 }}>
        <div className="plos-card" style={{ padding:18 }}>
          <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>Driver & Route Data</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Fld label="Hours Driven Today" warn={form.hrs>=8?'Approaching 10h legal limit':undefined}>
              <input style={inputStyle} type="number" min="0" max="24" value={form.hrs} onChange={e=>set('hrs',+e.target.value)} onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Departure Hour (0-23)" warn={(form.hour<=4||form.hour>=22)?'Late-night — higher risk':undefined}>
              <input style={inputStyle} type="number" min="0" max="23" value={form.hour} onChange={e=>set('hour',+e.target.value)} onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Weather Condition">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.weather} onChange={e=>set('weather',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {WX.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Traffic Level">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.traffic} onChange={e=>set('traffic',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {TR.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Vehicle Type">
              <select style={{ ...inputStyle, appearance:'none' as any }} value={form.veh} onChange={e=>set('veh',e.target.value)} onFocus={focusBorder} onBlur={blurBorder}>
                {VH.map(o=><option key={o}>{o}</option>)}
              </select>
            </Fld>
            <Fld label="Route Distance (km)">
              <input style={inputStyle} type="number" value={form.km} onChange={e=>set('km',+e.target.value)} onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
            <Fld label="Consecutive Days" warn={form.days>=6?'Mandatory rest day required':undefined}>
              <input style={inputStyle} type="number" min="0" max="7" value={form.days} onChange={e=>set('days',+e.target.value)} onFocus={focusBorder} onBlur={blurBorder}/>
            </Fld>
          </div>
          <motion.button whileHover={{ scale:1.01 }} whileTap={{ scale:.98 }} onClick={run} disabled={loading}
            style={{ ...primaryBtn, marginTop:16, opacity:loading?.7:1 }}>
            {loading ? 'Calculating risk score...' : 'Calculate Risk Score'}
          </motion.button>
        </div>

        <div>
          {!result && !loading && (
            <div className="plos-card" style={{ minHeight:360, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c8daea" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Enter driver and route details to calculate risk</div>
            </div>
          )}
          {loading && (
            <div className="plos-card" style={{ minHeight:360, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12 }}>
              <div className="plos-loader"/>
              <div style={{ fontSize:13, color:'var(--text2)', fontWeight:600 }}>Calculating AI Risk Score...</div>
            </div>
          )}
          {result && (
            <AnimatePresence>
              <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="plos-card" style={{ padding:18 }}>
                <div style={{ textAlign:'center', padding:'16px', background:`${result.color}08`, border:`1px solid ${result.color}30`, borderRadius:12, marginBottom:14 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:result.color, textTransform:'uppercase', letterSpacing:1, marginBottom:4 }}>{result.level} Risk</div>
                  <div style={{ fontSize:56, fontWeight:900, color:result.color, lineHeight:1 }}>{result.total}</div>
                  <div style={{ fontSize:12, color:'var(--text3)' }}>out of 100</div>
                  <div style={{ height:8, background:'linear-gradient(90deg,#0f9a6e 0%,#1a6fad 25%,#d97706 50%,#ef4444 75%,#dc2626 100%)', borderRadius:4, margin:'14px 0 4px', position:'relative' }}>
                    <motion.div initial={{ left:'0%' }} animate={{ left:`${Math.min(result.total,96)}%` }} transition={{ duration:.8 }}
                      style={{ position:'absolute', top:-4, width:16, height:16, borderRadius:'50%', background:result.color, border:'2px solid #fff', transform:'translateX(-50%)', boxShadow:`0 0 8px ${result.color}` }}/>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:9, color:'var(--text3)' }}>
                    <span>Safe</span><span>Low</span><span>Medium</span><span>High</span><span>Critical</span>
                  </div>
                </div>

                <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14 }}>
                  {[['Fatigue',result.fatigue,'#ef4444'],['Weather',result.wx,'#1a6fad'],['Traffic',result.tr,'#d97706'],['Route',result.rt,'#8b5cf6'],['Vehicle',result.vh,'#0e8fcc']].map(([l,v,c])=>(
                    <ScoreBar key={String(l)} label={String(l)} value={+v} color={String(c)}/>
                  ))}
                </div>

                <div style={{ padding:'12px 14px', background:result.restReq?`${RED}08`:`${AMBER}08`, border:`1px solid ${result.restReq?RED:AMBER}25`, borderRadius:8, marginBottom:10 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:result.restReq?RED:AMBER, marginBottom:4 }}>{result.restReq?'Action Required':'Advisory'}</div>
                  <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>{result.rec}</div>
                </div>

                <div style={{ padding:'10px 14px', background:'rgba(139,92,246,.06)', border:'1px solid rgba(139,92,246,.2)', borderRadius:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:PURPLE, marginBottom:3 }}>Insurance Premium Estimate</div>
                  <div style={{ fontSize:12, color:'var(--text2)' }}>Risk-adjusted rate: <strong style={{ color:PURPLE }}>{result.premium}% of freight value</strong></div>
                  <div style={{ fontSize:10, color:'var(--text3)', marginTop:2 }}>On INR 1,00,000 freight — approx. INR {Math.round(result.premium*1000).toLocaleString('en-IN')}</div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <div className="plos-card" style={{ padding:18 }}>
        <div style={{ fontSize:12, fontWeight:700, color:BRAND, marginBottom:14, textTransform:'uppercase', letterSpacing:.6 }}>High-Risk NH Zones — NHAI Accident Data</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:10 }}>
          {ZONES.map((z,i)=>{
            const c=z.risk>=80?RED:z.risk>=65?AMBER:BRAND
            return (
              <motion.div key={i} initial={{ opacity:0,y:6 }} animate={{ opacity:1,y:0 }} transition={{ delay:i*.06 }}
                style={{ padding:14, background:'#f7fafd', border:`1px solid ${c}30`, borderLeft:`3px solid ${c}`, borderRadius:10 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--text)', flex:1, paddingRight:8 }}>{z.zone}</div>
                  <div style={{ fontSize:14, fontWeight:800, color:c, background:`${c}12`, border:`1px solid ${c}30`, borderRadius:7, padding:'3px 10px', flexShrink:0 }}>{z.risk}</div>
                </div>
                <div style={{ height:5, background:'#e8f0f7', borderRadius:3, marginBottom:7, overflow:'hidden' }}>
                  <motion.div initial={{ width:0 }} animate={{ width:`${z.risk}%` }} transition={{ delay:.3+i*.06, duration:.8 }}
                    style={{ height:'100%', background:c, borderRadius:3 }}/>
                </div>
                <div style={{ fontSize:11, color:'var(--text3)', lineHeight:1.5 }}>{z.reason}</div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </Layout>
  )
}
