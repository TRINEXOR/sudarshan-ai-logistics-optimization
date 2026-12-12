/**
 * Sudarshan AI — Layout v4.0
 * Light blue professional theme, no emojis, clean sidebar
 */
import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePLOSStore, reinitStoreForUser } from '../context/store'
import { AuthService } from '../services/authService'
import { useRouter } from 'next/router'

// Nav icons as SVG strings — no emojis
const ICONS: Record<string,string> = {
  predict:       'M9.5 3H14.5L16 7L12 9L8 7L9.5 3ZM12 9V21M6 17L12 21L18 17',
  dashboard:     'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 3a4 4 0 108 0 4 4 0 00-8 0',
  delivery:      'M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l4 4v3M16.5 21.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zm-9 0a2.5 2.5 0 100-5 2.5 2.5 0 000 5M10 17V9',
  route:         'M3 12l4-4 4 4 4-4 4 4M3 18l4-4 4 4 4-4 4 4',
  fuel:          'M4 21V7l8-4 8 4v14M12 3v18M8 7h8M8 11h8M8 15h8',
  warehouse:     'M2 22V7l10-5 10 5v15M2 13h20M12 7v15',
  analytics:     'M18 20V10M12 20V4M6 20v-6',
  chat:          'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  alerts:        'M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0',
  'risk-scoring':'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  settings:      'M12 15a3 3 0 100-6 3 3 0 000 6zm0 0v3m0-12V3M4.22 4.22l1.42 1.42M16.95 16.95l1.42 1.42M3 12H0m21 0h-3M4.22 19.78l1.42-1.42M16.95 7.05l1.42-1.42',
  logout:        'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
}

function NavIcon({ id, size=16 }: { id:string; size?:number }) {
  const d = ICONS[id] || ICONS.dashboard
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {d.split('M').filter(Boolean).map((seg,i)=><path key={i} d={'M'+seg}/>)}
    </svg>
  )
}

const NAV_ITEMS = [
  { id:'predict',       label:'Unified Predictor',  section:'Operations',   badge:'AI' },
  { id:'dashboard',     label:'Dashboard',           section:'Operations' },
  { id:'delivery',      label:'Delivery Predict',    section:'Operations' },
  { id:'route',         label:'Route Optimizer',     section:'Operations' },
  { id:'fuel',          label:'Fuel Prediction',     section:'Operations' },
  { id:'warehouse',     label:'WH Forecast',         section:'Warehouse' },
  { id:'analytics',     label:'Analytics',            section:'Intelligence' },
  { id:'chat',          label:'AI Assistant',         section:'Intelligence' },
  { id:'alerts',        label:'Alerts',               section:'Intelligence' },
  { id:'risk-scoring',  label:'Risk Scoring',         section:'Intelligence' },
]

const PAGE_TITLES: Record<string,string> = {
  predict:        'Unified AI Prediction Engine',
  dashboard:      'Operations Dashboard',
  delivery:       'Delivery Delay Prediction',
  route:          'Route Optimization',
  fuel:           'Fuel Consumption Prediction',
  warehouse:      'Warehouse Demand Forecasting',
  analytics:      'Performance Analytics',
  chat:           'AI Logistics Assistant',
  alerts:         'System Alerts',
  'risk-scoring': 'AI Risk Scoring',
}

interface LayoutProps {
  children: React.ReactNode
  activePage: string
  onNavigate: (page: string) => void
  onNewShipment?: () => void
}

export default function Layout({ children, activePage, onNavigate, onNewShipment }: LayoutProps) {
  const router = useRouter()
  const [time, setTime]         = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)

  const alerts = usePLOSStore(s => s.alerts)
  const unread = alerts.filter(a => !a.read).length
  const session = AuthService.getSession()
  const initials = session?.contactPerson?.split(' ').map((w:string)=>w[0]).join('').slice(0,2).toUpperCase() || 'U'
  const sections = Array.from(new Set(NAV_ITEMS.map(i => i.section)))

  useEffect(() => {
    const tick = () => {
      const n = new Date()
      setTime(`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}:${String(n.getSeconds()).padStart(2,'0')}`)
    }
    tick(); const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const handleLogout = () => {
    AuthService.logout(); reinitStoreForUser(); router.replace('/login')
  }

  const sideW = collapsed ? 60 : 220

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'var(--bg)', fontFamily:'Inter,system-ui,sans-serif' }}>

      {/* Sidebar */}
      <motion.aside animate={{ width:sideW }} transition={{ duration:.2, ease:'easeInOut' }}
        style={{ background:'#fff', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', height:'100vh', flexShrink:0, overflow:'hidden', boxShadow:'2px 0 12px rgba(10,60,100,.06)' }}>

        {/* Logo */}
        <div style={{ padding:'14px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10, cursor:'pointer', background:'#f7fafd' }}
          onClick={() => setCollapsed(c => !c)}>
          <div style={{ width:34, height:34, borderRadius:9, overflow:'hidden', flexShrink:0, background:'linear-gradient(135deg,#1a6fad,#0e8fcc)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <img src="/logo.png" alt="Sudarshan AI" style={{ width:'100%', height:'100%', objectFit:'contain' }}
              onError={e=>{(e.currentTarget as HTMLImageElement).style.display='none'}}/>
          </div>
          {!collapsed && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
              <div style={{ fontSize:12, fontWeight:800, color:'#1a6fad', letterSpacing:.4 }}>Sudarshan AI</div>
              <div style={{ fontSize:8, color:'var(--text3)', letterSpacing:.8, textTransform:'uppercase' }}>Logistics Platform</div>
            </motion.div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex:1, overflowY:'auto', padding:'8px 6px 0' }}>
          {sections.map(section => (
            <div key={section}>
              {!collapsed && (
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:'1.5px', color:'var(--text3)', textTransform:'uppercase', padding:'10px 8px 4px' }}>
                  {section}
                </div>
              )}
              {NAV_ITEMS.filter(i => i.section === section).map(item => {
                const active = activePage === item.id
                const badgeCount = item.id === 'alerts' ? unread : null
                return (
                  <div key={item.id}
                    onClick={() => onNavigate(item.id)}
                    title={collapsed ? item.label : undefined}
                    style={{
                      display:'flex', alignItems:'center', gap:9,
                      padding: collapsed ? '10px 18px' : '8px 10px',
                      borderRadius:8, cursor:'pointer', marginBottom:2,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      background: active ? 'linear-gradient(135deg,rgba(26,111,173,.12),rgba(14,143,204,.06))' : 'transparent',
                      borderLeft: active ? '3px solid #1a6fad' : '3px solid transparent',
                      color: active ? '#1a6fad' : 'var(--text2)',
                      transition:'all .15s',
                    }}
                    onMouseEnter={e => { if(!active)(e.currentTarget as HTMLElement).style.background='rgba(26,111,173,.06)' }}
                    onMouseLeave={e => { if(!active)(e.currentTarget as HTMLElement).style.background='transparent' }}>
                    <NavIcon id={item.id} size={15}/>
                    {!collapsed && (
                      <>
                        <span style={{ flex:1, fontWeight:active?600:400, fontSize:12.5, color:active?'#1a6fad':'var(--text2)' }}>{item.label}</span>
                        {item.badge && !badgeCount && (
                          <span style={{ background:item.badge==='HOT'?'#dc2626':'#1a6fad', color:'#fff', fontSize:8, padding:'1px 5px', borderRadius:8, fontWeight:700 }}>{item.badge}</span>
                        )}
                        {badgeCount && badgeCount > 0 && (
                          <span style={{ background:'#dc2626', color:'#fff', fontSize:9, padding:'1px 5px', borderRadius:8, fontWeight:700 }}>{badgeCount}</span>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </nav>

        {/* User card */}
        {!collapsed && session && (
          <div style={{ padding:'10px 10px 14px', borderTop:'1px solid var(--border)', background:'#f7fafd' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8, padding:'8px 10px', background:'rgba(26,111,173,.06)', border:'1px solid rgba(26,111,173,.15)', borderRadius:8, cursor:'pointer' }}
              onClick={() => setShowUserMenu(v => !v)}>
              <div style={{ width:28, height:28, borderRadius:'50%', background:'linear-gradient(135deg,#1a6fad,#0e8fcc)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800, color:'#fff', flexShrink:0 }}>
                {initials}
              </div>
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{session.contactPerson}</div>
                <div style={{ fontSize:9, color:'var(--text3)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{session.companyName}</div>
              </div>
            </div>
            <AnimatePresence>
              {showUserMenu && (
                <motion.div initial={{ opacity:0, y:-4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                  style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:8, marginBottom:8, overflow:'hidden', boxShadow:'var(--shadow)' }}>
                  <div style={{ padding:'8px 12px', fontSize:11, color:'var(--text3)', borderBottom:'1px solid var(--border)' }}>
                    +91 {session.mobile} · {session.city}
                  </div>
                  <button onClick={handleLogout}
                    style={{ width:'100%', padding:'9px 12px', background:'transparent', border:'none', color:'var(--red)', fontSize:12, fontWeight:600, cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:6 }}
                    onMouseEnter={e=>(e.currentTarget.style.background='rgba(220,38,38,.06)}')}
                    onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                    <NavIcon id="logout" size={14}/> Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:10, color:'var(--text3)' }}>
              <div style={{ width:6, height:6, borderRadius:'50%', background:'#0f9a6e', animation:'pulse 2s infinite' }}/>
              All systems operational
            </div>
            <div style={{ fontSize:9, color:'var(--text3)', marginTop:3 }}>{time} IST</div>
          </div>
        )}
      </motion.aside>

      {/* Main */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Topbar */}
        <header style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'0 16px', height:52, display:'flex', alignItems:'center', gap:10, flexShrink:0, boxShadow:'0 1px 4px rgba(10,60,100,.06)' }}>
          <div style={{ width:28, height:28, borderRadius:7, overflow:'hidden', flexShrink:0, background:'linear-gradient(135deg,#1a6fad,#0e8fcc)' }}>
            <img src="/logo.png" alt="" style={{ width:'100%', height:'100%', objectFit:'contain' }}
              onError={e=>{(e.currentTarget as HTMLImageElement).style.display='none'}}/>
          </div>
          <h1 style={{ fontSize:14, fontWeight:700, flex:1, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
            {PAGE_TITLES[activePage] || activePage}
          </h1>
          <div style={{ display:'flex', alignItems:'center', gap:5, background:'#f0f4f8', border:'1px solid var(--border)', borderRadius:6, padding:'4px 10px', fontSize:11, color:'var(--text2)', flexShrink:0 }}>
            <div style={{ width:5, height:5, borderRadius:'50%', background:'#0f9a6e' }}/>
            {time}
          </div>
          <div style={{ background:'rgba(26,111,173,.08)', border:'1px solid rgba(26,111,173,.2)', borderRadius:6, padding:'4px 10px', fontSize:11, color:'#1a6fad', fontWeight:700, flexShrink:0 }}>
            Sudarshan AI
          </div>
          <div onClick={() => onNavigate('alerts')}
            style={{ background:'#f0f4f8', border:'1px solid var(--border)', borderRadius:6, padding:'4px 10px', fontSize:11, color:'var(--text2)', cursor:'pointer', position:'relative', flexShrink:0 }}>
            <NavIcon id="alerts" size={14}/>
            {unread > 0 && (
              <span style={{ position:'absolute', top:-5, right:-5, background:'#dc2626', color:'#fff', fontSize:9, padding:'1px 4px', borderRadius:8, fontWeight:700 }}>{unread}</span>
            )}
          </div>
          <button onClick={handleLogout}
            style={{ padding:'6px 12px', background:'rgba(220,38,38,.08)', border:'1px solid rgba(220,38,38,.18)', borderRadius:7, color:'var(--red)', fontSize:11, fontWeight:600, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', gap:5 }}>
            <NavIcon id="logout" size={13}/> Logout
          </button>
          <button onClick={() => onNewShipment?.()}
            style={{ padding:'7px 14px', background:'linear-gradient(135deg,#1a6fad,#0e8fcc)', border:'none', borderRadius:7, color:'#fff', fontSize:12, fontWeight:600, cursor:'pointer', flexShrink:0 }}>
            + New Shipment
          </button>
        </header>

        {/* Content */}
        <main style={{ flex:1, overflowY:'auto', padding:16 }}>
          <AnimatePresence mode="wait">
            <motion.div key={activePage} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }} transition={{ duration:.16 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  )
}
