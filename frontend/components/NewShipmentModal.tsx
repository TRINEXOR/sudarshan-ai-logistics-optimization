import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePLOSStore } from '../context/store'
import { INDIAN_CITIES } from '../services/mlEngine'

const VEHICLE_TYPES = ['Mini Truck','Light Commercial','Medium Truck','Heavy Truck','Container Truck','Refrigerated']
const STATUS_OPTS   = ['Pending','In Transit','Delivered','Delayed','At Risk'] as const

const DIST_MAP: Record<string,number> = {
  'Mumbai-Delhi':1415,'Delhi-Mumbai':1415,'Mumbai-Bengaluru':980,'Bengaluru-Mumbai':980,
  'Delhi-Kolkata':1472,'Kolkata-Delhi':1472,'Chennai-Hyderabad':627,'Hyderabad-Chennai':627,
  'Mumbai-Pune':148,'Pune-Mumbai':148,'Delhi-Jaipur':268,'Jaipur-Delhi':268,
  'Bengaluru-Chennai':346,'Chennai-Bengaluru':346,'Kolkata-Patna':572,'Patna-Kolkata':572,
  'Ahmedabad-Surat':265,'Surat-Ahmedabad':265,'Delhi-Lucknow':549,'Lucknow-Delhi':549,
  'Mumbai-Nagpur':835,'Nagpur-Mumbai':835,'Hyderabad-Bengaluru':574,'Bengaluru-Hyderabad':574,
}

interface Props { open: boolean; onClose: () => void }

export default function NewShipmentModal({ open, onClose }: Props) {
  const { addShipment, addAlert } = usePLOSStore()

  const [form, setForm] = useState({
    shipmentId: `SH-${Date.now().toString().slice(-6)}`,
    source:'', destination:'', distance_km:'',
    vehicleType:'Heavy Truck', weight_kg:'',
    driverName:'', driverPhone:'', vehicleId:'',
    ewayBill:'', status:'Pending' as const, notes:'',
  })
  const [errors, setErrors] = useState<Record<string,string>>({})
  const [saving, setSaving] = useState(false)

  const set = (k: string, v: string) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
  }

  const autoFillDist = (src: string, dst: string) => {
    const s = src.split(',')[0].trim()
    const d = dst.split(',')[0].trim()
    const dist = DIST_MAP[`${s}-${d}`]
    if (dist) setForm(f => ({ ...f, distance_km: String(dist) }))
  }

  const validate = () => {
    const e: Record<string,string> = {}
    if (!form.shipmentId)     e.shipmentId   = 'Required'
    if (!form.source)         e.source       = 'Select source city'
    if (!form.destination)    e.destination  = 'Select destination city'
    if (!form.distance_km || +form.distance_km <= 0) e.distance_km = 'Enter distance'
    if (!form.vehicleId)      e.vehicleId    = 'Enter vehicle registration'
    if (!form.driverName)     e.driverName   = 'Enter driver name'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    await new Promise(r => setTimeout(r, 500))

    addShipment({
      shipmentId:  form.shipmentId,
      source:      form.source,
      destination: form.destination,
      distance_km: +form.distance_km,
      vehicleType: form.vehicleType,
      weight_kg:   +form.weight_kg || 0,
      status:      form.status,
      driverName:  form.driverName,
      driverPhone: form.driverPhone,
      vehicleId:   form.vehicleId,
      ewayBill:    form.ewayBill,
      notes:       form.notes,
      eta:         '',
    })

    // Auto-alert for high-weight or long-distance shipments
    if (+form.distance_km > 1000 || +form.weight_kg > 15000) {
      addAlert({
        type: 'info',
        title: `Shipment ${form.shipmentId} Created`,
        message: `${form.source.split(',')[0]} → ${form.destination.split(',')[0]} · ${form.distance_km}km · Driver: ${form.driverName}`,
      })
    }

    setSaving(false)
    onClose()
    setForm({ shipmentId:`SH-${Date.now().toString().slice(-6)}`, source:'', destination:'', distance_km:'', vehicleType:'Heavy Truck', weight_kg:'', driverName:'', driverPhone:'', vehicleId:'', ewayBill:'', status:'Pending', notes:'' })
    setErrors({})
  }

  const inp: React.CSSProperties = {
    background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:8,
    padding:'9px 12px', color:'var(--text)', fontSize:13, outline:'none',
    width:'100%', fontFamily:'inherit', transition:'border-color .2s',
  }
  const lbl: React.CSSProperties = { fontSize:11, fontWeight:600, color:'var(--text2)', textTransform:'uppercase' as const, letterSpacing:.6, marginBottom:5, display:'block' }

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={e => { if (e.target === e.currentTarget) onClose() }}>

          <motion.div initial={{ scale:.93, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:.93, opacity:0 }}
            style={{ background:'var(--card)', border:'1px solid var(--border)', borderRadius:14, width:'100%', maxWidth:620, maxHeight:'88vh', overflow:'hidden', display:'flex', flexDirection:'column' }}>

            {/* Header */}
            <div style={{ padding:'16px 22px', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <div style={{ fontSize:15, fontWeight:700 }}>📦 New Shipment</div>
                <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>All fields marked * are required</div>
              </div>
              <button onClick={onClose} style={{ background:'transparent', border:'none', color:'var(--text3)', fontSize:20, cursor:'pointer', lineHeight:1 }}>✕</button>
            </div>

            {/* Form */}
            <div style={{ overflowY:'auto', flex:1, padding:22 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>

                <div>
                  <label style={lbl}>Shipment ID *</label>
                  <input style={{ ...inp, borderColor:errors.shipmentId?'var(--red)':'var(--border)' }}
                    value={form.shipmentId} onChange={e => set('shipmentId', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor=errors.shipmentId?'var(--red)':'var(--border)'}/>
                  {errors.shipmentId && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.shipmentId}</div>}
                </div>

                <div>
                  <label style={lbl}>Status</label>
                  <select style={{ ...inp, appearance:'none' as const }} value={form.status} onChange={e => set('status', e.target.value)}>
                    {STATUS_OPTS.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>

                <div>
                  <label style={lbl}>Source City *</label>
                  <select style={{ ...inp, appearance:'none' as const, borderColor:errors.source?'var(--red)':'var(--border)' }}
                    value={form.source}
                    onChange={e => { set('source', e.target.value); autoFillDist(e.target.value, form.destination) }}>
                    <option value="">— Select —</option>
                    {INDIAN_CITIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  {errors.source && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.source}</div>}
                </div>

                <div>
                  <label style={lbl}>Destination City *</label>
                  <select style={{ ...inp, appearance:'none' as const, borderColor:errors.destination?'var(--red)':'var(--border)' }}
                    value={form.destination}
                    onChange={e => { set('destination', e.target.value); autoFillDist(form.source, e.target.value) }}>
                    <option value="">— Select —</option>
                    {INDIAN_CITIES.filter(c => c !== form.source).map(c => <option key={c}>{c}</option>)}
                  </select>
                  {errors.destination && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.destination}</div>}
                </div>

                <div>
                  <label style={lbl}>Distance (km) *</label>
                  <input type="number" style={{ ...inp, borderColor:errors.distance_km?'var(--red)':'var(--border)' }}
                    value={form.distance_km} placeholder="Auto-fills for known routes"
                    onChange={e => set('distance_km', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor=errors.distance_km?'var(--red)':'var(--border)'}/>
                  {errors.distance_km && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.distance_km}</div>}
                </div>

                <div>
                  <label style={lbl}>Cargo Weight (kg)</label>
                  <input type="number" style={inp} value={form.weight_kg} placeholder="e.g. 5000"
                    onChange={e => set('weight_kg', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor='var(--border)'}/>
                </div>

                <div>
                  <label style={lbl}>Vehicle Type</label>
                  <select style={{ ...inp, appearance:'none' as const }} value={form.vehicleType} onChange={e => set('vehicleType', e.target.value)}>
                    {VEHICLE_TYPES.map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>

                <div>
                  <label style={lbl}>Vehicle Reg. No. *</label>
                  <input style={{ ...inp, borderColor:errors.vehicleId?'var(--red)':'var(--border)' }}
                    value={form.vehicleId} placeholder="MH-01-AB-1234"
                    onChange={e => set('vehicleId', e.target.value.toUpperCase())}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor=errors.vehicleId?'var(--red)':'var(--border)'}/>
                  {errors.vehicleId && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.vehicleId}</div>}
                </div>

                <div>
                  <label style={lbl}>Driver Name *</label>
                  <input style={{ ...inp, borderColor:errors.driverName?'var(--red)':'var(--border)' }}
                    value={form.driverName} placeholder="Full name"
                    onChange={e => set('driverName', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor=errors.driverName?'var(--red)':'var(--border)'}/>
                  {errors.driverName && <div style={{ fontSize:10,color:'var(--red)',marginTop:3 }}>{errors.driverName}</div>}
                </div>

                <div>
                  <label style={lbl}>Driver Phone</label>
                  <input style={inp} value={form.driverPhone} placeholder="+91 98765 43210"
                    onChange={e => set('driverPhone', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor='var(--border)'}/>
                </div>

                <div style={{ gridColumn:'1/-1' }}>
                  <label style={lbl}>GST E-Way Bill No.</label>
                  <input style={inp} value={form.ewayBill} placeholder="12-digit e-way bill number"
                    onChange={e => set('ewayBill', e.target.value)}
                    onFocus={e=>e.currentTarget.style.borderColor='#f97316'} onBlur={e=>e.currentTarget.style.borderColor='var(--border)'}/>
                </div>

                <div style={{ gridColumn:'1/-1' }}>
                  <label style={lbl}>Notes</label>
                  <textarea style={{ ...inp, minHeight:60, resize:'vertical' as const }}
                    value={form.notes} placeholder="Special handling, fragile goods, temperature requirements…"
                    onChange={e => set('notes', e.target.value)}/>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div style={{ padding:'14px 22px', borderTop:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center', background:'var(--bg2)' }}>
              <button onClick={onClose}
                style={{ padding:'9px 20px', background:'transparent', border:'1px solid var(--border)', borderRadius:7, color:'var(--text2)', fontSize:13, cursor:'pointer' }}>
                Cancel
              </button>
              <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:.96 }}
                onClick={handleSave} disabled={saving}
                style={{ padding:'9px 28px', background:'linear-gradient(135deg,#f97316,#ea580c)', border:'none', borderRadius:8, color:'#fff', fontSize:14, fontWeight:700, cursor:saving?'default':'pointer', opacity:saving?.6:1 }}>
                {saving ? '💾 Saving…' : '✅ Save Shipment'}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
