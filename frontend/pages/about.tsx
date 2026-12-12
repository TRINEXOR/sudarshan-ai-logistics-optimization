/**
 * Sudarshan AI — Premium About Us Page
 * Glassmorphism · AI-inspired · Full responsive · Scroll animations
 */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { motion, useInView } from 'framer-motion'

// ── Reusable fade-in wrapper ─────────────────────────────────
const FadeIn = ({ children, delay = 0, direction = 'up' }: { children: React.ReactNode; delay?: number; direction?: 'up'|'left'|'right'|'none' }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const variants = {
    hidden: { opacity: 0, y: direction==='up'?40:0, x: direction==='left'?-40:direction==='right'?40:0 },
    visible: { opacity: 1, y: 0, x: 0 },
  }
  return (
    <motion.div ref={ref} variants={variants} initial="hidden" animate={inView?'visible':'hidden'}
      transition={{ duration: .65, delay, ease: [.25,.46,.45,.94] }}>
      {children}
    </motion.div>
  )
}

// ── Animated counter ─────────────────────────────────────────
const Counter = ({ end, suffix = '', prefix = '' }: { end: number; suffix?: string; prefix?: string }) => {
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView) return
    const steps = 60, inc = end / steps
    let cur = 0, i = 0
    const id = setInterval(() => {
      cur += inc; i++
      setVal(Math.min(Math.round(cur), end))
      if (i >= steps) clearInterval(id)
    }, 18)
    return () => clearInterval(id)
  }, [inView, end])
  return <span ref={ref}>{prefix}{val.toLocaleString('en-IN')}{suffix}</span>
}

// ── Network SVG background ────────────────────────────────────
const NetworkBg = () => (
  <svg style={{ position:'absolute', inset:0, width:'100%', height:'100%', opacity:.06 }} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
    {/* Nodes */}
    {[[100,150],[300,80],[500,200],[700,100],[900,180],[1100,120],[200,400],[450,350],[650,420],[850,380],[1050,430],[150,600],[400,550],[600,620],[800,570],[1000,610],[1150,520],[300,700],[550,730],[750,680],[950,720]].map(([x,y],i)=>(
      <g key={i}>
        <circle cx={x} cy={y} r={4} fill="#f97316"/>
        <circle cx={x} cy={y} r={12} fill="none" stroke="#f97316" strokeWidth={1}/>
      </g>
    ))}
    {/* Edges */}
    {[[100,150,300,80],[300,80,500,200],[500,200,700,100],[700,100,900,180],[900,180,1100,120],[200,400,450,350],[450,350,650,420],[650,420,850,380],[850,380,1050,430],[150,600,400,550],[400,550,600,620],[600,620,800,570],[800,570,1000,610],[100,150,200,400],[300,80,200,400],[500,200,450,350],[700,100,650,420],[900,180,850,380],[1100,120,1050,430],[200,400,150,600],[450,350,400,550],[650,420,600,620],[850,380,800,570],[1050,430,1000,610],[150,600,300,700],[400,550,300,700],[400,550,550,730],[600,620,550,730],[600,620,750,680],[800,570,750,680],[800,570,950,720],[1000,610,950,720],[1100,120,1150,520],[1050,430,1150,520],[1000,610,1150,520]].map(([x1,y1,x2,y2],i)=>(
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3b82f6" strokeWidth={1}/>
    ))}
  </svg>
)

// ── Data ──────────────────────────────────────────────────────
const FEATURES = [
  { icon:'🔮', title:'AI-Powered Predictions', desc:'XGBoost + Random Forest ensemble predicts delivery delays with 93.4% accuracy before shipments leave the warehouse.' },
  { icon:'🗺', title:'Route Optimization',     desc:'A*, Dijkstra, and Genetic Algorithm solvers compute the most fuel-efficient NH routes across 30+ Indian cities.' },
  { icon:'⛽', title:'Fuel Forecasting',       desc:'Physics-informed ML model predicts fuel consumption per trip with R² = 0.97 — calibrated to Indian diesel prices.' },
  { icon:'📊', title:'Demand Forecasting',     desc:'Prophet + LSTM ensemble generates 14–90 day warehouse order forecasts including Diwali and festival seasonality spikes.' },
  { icon:'📡', title:'Real-Time Analytics',    desc:'Live KPI dashboards with on-time rates, cost savings, fleet health scores, and city-wise performance breakdowns.' },
  { icon:'🔧', title:'Fleet Maintenance AI',   desc:'Random Forest detects engine, tyre, battery, and brake failure risks 48 hours in advance — preventing costly breakdowns.' },
  { icon:'💰', title:'Cost Reduction',         desc:'Average 18% reduction in fuel cost and 31% reduction in delivery delays through AI-driven dispatch decisions.' },
  { icon:'📦', title:'Faster Deliveries',      desc:'Optimised departure times, pre-emptive rerouting around traffic and weather events, and smart load distribution.' },
  { icon:'🔐', title:'Secure & Reliable',      desc:'JWT authentication, role-based access control, encrypted data storage, and 99.9% uptime SLA for enterprise peace of mind.' },
]

const VALUES = [
  { icon:'💡', label:'Innovation',   desc:'We push the boundary of what AI can do for Indian supply chains.' },
  { icon:'🇮🇳', label:'India First',  desc:'Built ground-up for Indian roads, Indian regulations, and Indian rupees.' },
  { icon:'🎯', label:'Precision',    desc:'Every prediction is backed by data — not intuition.' },
  { icon:'🤝', label:'Trust',        desc:'Transparent models, explainable outputs, and honest SLAs.' },
  { icon:'🌱', label:'Sustainability',desc:'Fewer empty miles means lower carbon emissions across Bharat.' },
  { icon:'⚡', label:'Speed',        desc:'Real-time decisions. Sub-100ms API responses. Zero downtime.' },
]

const TECH_STACK = [
  { name:'XGBoost', cat:'ML Engine',        color:'#f97316' },
  { name:'Prophet', cat:'Demand Forecast',  color:'#3b82f6' },
  { name:'A* / VRP', cat:'Route Optimizer', color:'#8b5cf6' },
  { name:'LSTM',    cat:'Fleet Health',     color:'#10b981' },
  { name:'FastAPI', cat:'Backend API',      color:'#06b6d4' },
  { name:'Next.js', cat:'Frontend',         color:'#f59e0b' },
  { name:'PostgreSQL', cat:'Database',      color:'#3b82f6' },
  { name:'Docker',  cat:'Deployment',       color:'#64748b' },
]

const s = {
  section: { position:'relative' as const, overflow:'hidden', padding:'96px 0' },
  container: { maxWidth:1160, margin:'0 auto', padding:'0 24px' },
  chip: { display:'inline-flex' as const, alignItems:'center', gap:8, background:'rgba(249,115,22,.12)', border:'1px solid rgba(249,115,22,.28)', borderRadius:20, padding:'5px 14px', fontSize:12, fontWeight:700, color:'#f97316', letterSpacing:.5, textTransform:'uppercase' as const, marginBottom:16 },
  sectionTitle: { fontSize:'clamp(28px,4vw,44px)', fontWeight:900, color:'#f1f5f9', lineHeight:1.15, marginBottom:16 },
  sectionSub: { fontSize:16, color:'#94a3b8', lineHeight:1.7, maxWidth:640 },
  glass: { background:'rgba(15,21,37,.65)', backdropFilter:'blur(14px)', WebkitBackdropFilter:'blur(14px)', border:'1px solid rgba(148,163,184,.1)', borderRadius:16, padding:'28px 24px' } as React.CSSProperties,
  divider: { width:'100%', height:1, background:'linear-gradient(90deg,transparent,rgba(148,163,184,.12),transparent)', margin:'0 auto' },
}

export default function AboutPage() {
  const router = useRouter()

  return (
    <div style={{ background:'#06080f', color:'#f1f5f9', fontFamily:'Inter,system-ui,sans-serif', minHeight:'100vh' }}>

      {/* ── TOP NAV ──────────────────────────────────────── */}
      <nav style={{ position:'sticky', top:0, zIndex:100, background:'rgba(6,8,15,.85)', backdropFilter:'blur(16px)', borderBottom:'1px solid rgba(148,163,184,.08)', padding:'14px 24px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer' }} onClick={()=>router.push('/')}>
          <div style={{ width:34, height:34, background:'linear-gradient(135deg,#f97316,#ea580c)', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>⚡</div>
          <div>
            <div style={{ fontSize:14, fontWeight:800, color:'#f97316', letterSpacing:.5 }}>Sudarshan AI</div>
            <div style={{ fontSize:9, color:'#64748b', letterSpacing:1 }}>AI-POWERED LOGISTICS</div>
          </div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={()=>router.push('/')} style={{ padding:'7px 16px', background:'transparent', border:'1px solid rgba(148,163,184,.18)', borderRadius:7, color:'#94a3b8', fontSize:13, cursor:'pointer' }}>← Home</button>
          <button onClick={()=>router.push('/dashboard')} style={{ padding:'7px 18px', background:'linear-gradient(135deg,#f97316,#ea580c)', border:'none', borderRadius:7, color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer' }}>Open Platform</button>
        </div>
      </nav>

      {/* ═══════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, padding:'120px 0 96px', background:'linear-gradient(180deg,#0c1018 0%,#06080f 100%)' }}>
        <NetworkBg />
        <div style={{ position:'absolute', top:'20%', left:'50%', width:600, height:600, marginLeft:-300, background:'radial-gradient(circle,rgba(249,115,22,.08) 0%,transparent 70%)', pointerEvents:'none' }}/>
        <div style={{ ...s.container, position:'relative', textAlign:'center' }}>
          <FadeIn>
            <div style={s.chip}>⚡ About Sudarshan AI</div>
            <h1 style={{ fontSize:'clamp(36px,6vw,72px)', fontWeight:900, lineHeight:1.06, letterSpacing:'-2px', color:'#f1f5f9', margin:'0 0 20px' }}>
              India's Most Intelligent<br/>
              <span style={{ background:'linear-gradient(120deg,#fb923c,#f97316,#fbbf24)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>
                Logistics Platform
              </span>
            </h1>
            <p style={{ ...s.sectionSub, margin:'0 auto 40px', fontSize:18 }}>
              Sudarshan AI is an AI-powered Predictive Logistics Optimization platform — helping Indian businesses predict delays, cut fuel costs, and move goods faster across every National Highway.
            </p>
            <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
              <button onClick={()=>router.push('/dashboard')}
                style={{ padding:'14px 32px', background:'linear-gradient(135deg,#f97316,#ea580c)', border:'none', borderRadius:10, color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', boxShadow:'0 8px 32px rgba(249,115,22,.3)' }}>
                🚀 Launch Platform
              </button>
              <button onClick={()=>router.push('/login')}
                style={{ padding:'14px 24px', background:'rgba(255,255,255,.04)', border:'1px solid rgba(148,163,184,.18)', borderRadius:10, color:'#cbd5e1', fontSize:14, cursor:'pointer', backdropFilter:'blur(8px)' }}>
                Sign In →
              </button>
            </div>
          </FadeIn>

          {/* Stats row */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginTop:72 }}>
            {[
              { label:'Delivery Accuracy',  end:93,  suffix:'%', prefix:'', color:'#f97316' },
              { label:'Fuel Model R²',      end:97,  suffix:'%', prefix:'', color:'#3b82f6' },
              { label:'Indian Cities',      end:30,  suffix:'+', prefix:'', color:'#8b5cf6' },
              { label:'Cost Reduction Avg', end:18,  suffix:'%', prefix:'', color:'#10b981' },
            ].map((st,i) => (
              <FadeIn key={i} delay={i*.1}>
                <div style={{ ...s.glass, textAlign:'center', padding:'24px 16px' }}>
                  <div style={{ fontSize:'clamp(28px,3.5vw,44px)', fontWeight:900, color:st.color }}>
                    <Counter end={st.end} suffix={st.suffix} prefix={st.prefix}/>
                  </div>
                  <div style={{ fontSize:12, color:'#64748b', marginTop:6, letterSpacing:.5 }}>{st.label}</div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          ABOUT + MISSION + VISION
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'#06080f' }}>
        <div style={{ position:'absolute', right:0, top:0, width:500, height:500, background:'radial-gradient(circle,rgba(59,130,246,.06) 0%,transparent 70%)', pointerEvents:'none' }}/>
        <div style={s.container}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:40, alignItems:'center', marginBottom:80 }}>
            <FadeIn direction="left">
              <div style={s.chip}>🏢 Who We Are</div>
              <h2 style={s.sectionTitle}>About Sudarshan AI</h2>
              <p style={{ ...s.sectionSub, marginBottom:20 }}>
                Sudarshan AI is an AI-powered Predictive Logistics Operations Optimization platform that helps businesses transform how they manage supply chains across India.
              </p>
              <p style={{ ...s.sectionSub, marginBottom:20 }}>
                Using Artificial Intelligence, Machine Learning, and Predictive Analytics, our platform brings enterprise-grade intelligence to every logistics decision — from a single truck to a national fleet.
              </p>
              <p style={s.sectionSub}>
                We are built ground-up for the Indian market: ₹ INR pricing, National Highway routing, GST e-way bill tracking, Motor Vehicles Act compliance, and festival seasonality forecasting baked in from day one.
              </p>
            </FadeIn>
            <FadeIn direction="right" delay={.15}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                {[
                  { icon:'🤖', label:'Artificial Intelligence', color:'#f97316' },
                  { icon:'📊', label:'Machine Learning',        color:'#3b82f6' },
                  { icon:'🔮', label:'Predictive Analytics',   color:'#8b5cf6' },
                  { icon:'🇮🇳', label:'Built for India',        color:'#10b981' },
                ].map((b,i) => (
                  <motion.div key={i} whileHover={{ y:-4, borderColor:'rgba(249,115,22,.35)' }} transition={{ duration:.2 }}
                    style={{ ...s.glass, textAlign:'center', padding:'28px 16px', cursor:'default' }}>
                    <div style={{ fontSize:32, marginBottom:10 }}>{b.icon}</div>
                    <div style={{ fontSize:13, fontWeight:700, color:b.color }}>{b.label}</div>
                  </motion.div>
                ))}
              </div>
            </FadeIn>
          </div>

          {/* Mission + Vision */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
            <FadeIn direction="left" delay={.1}>
              <div style={{ ...s.glass, background:'rgba(249,115,22,.06)', border:'1px solid rgba(249,115,22,.2)', height:'100%' }}>
                <div style={{ fontSize:36, marginBottom:14 }}>🎯</div>
                <h3 style={{ fontSize:22, fontWeight:800, color:'#f97316', marginBottom:12 }}>Our Mission</h3>
                <p style={{ fontSize:15, color:'#94a3b8', lineHeight:1.75 }}>
                  To democratize AI-powered logistics intelligence for every Indian business — from startups to enterprises — making predictive, data-driven supply chain decisions accessible, affordable, and actionable.
                </p>
                <div style={{ marginTop:20, padding:14, background:'rgba(249,115,22,.08)', borderRadius:10, border:'1px solid rgba(249,115,22,.15)' }}>
                  <div style={{ fontSize:13, color:'#fbbf24', fontStyle:'italic', lineHeight:1.6 }}>"Every shipment optimized. Every route intelligent. Every decision powered by data."</div>
                </div>
              </div>
            </FadeIn>
            <FadeIn direction="right" delay={.2}>
              <div style={{ ...s.glass, background:'rgba(59,130,246,.06)', border:'1px solid rgba(59,130,246,.2)', height:'100%' }}>
                <div style={{ fontSize:36, marginBottom:14 }}>🔭</div>
                <h3 style={{ fontSize:22, fontWeight:800, color:'#3b82f6', marginBottom:12 }}>Our Vision</h3>
                <p style={{ fontSize:15, color:'#94a3b8', lineHeight:1.75 }}>
                  To become India's most trusted logistics AI platform — reducing the nation's logistics cost from 13% of GDP to below 8%, cutting carbon emissions by 40%, and enabling Indian businesses to compete with global supply chain leaders.
                </p>
                <div style={{ marginTop:20, padding:14, background:'rgba(59,130,246,.08)', borderRadius:10, border:'1px solid rgba(59,130,246,.15)' }}>
                  <div style={{ fontSize:13, color:'#93c5fd', fontStyle:'italic', lineHeight:1.6 }}>"A future where no truck runs empty, no driver runs late, and no warehouse runs out."</div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          WHAT WE DO
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'linear-gradient(180deg,#06080f 0%,#080c16 100%)' }}>
        <div style={{ position:'absolute', left:'50%', top:0, width:700, height:700, marginLeft:-350, background:'radial-gradient(circle,rgba(139,92,246,.05) 0%,transparent 65%)', pointerEvents:'none' }}/>
        <div style={{ ...s.container, position:'relative' }}>
          <FadeIn>
            <div style={{ textAlign:'center', marginBottom:60 }}>
              <div style={s.chip}>🚀 What We Do</div>
              <h2 style={{ ...s.sectionTitle, textAlign:'center' }}>Intelligent Features Built for Indian Logistics</h2>
              <p style={{ ...s.sectionSub, margin:'0 auto', textAlign:'center' }}>
                Nine precision AI modules, each calibrated to the realities of Indian roads, weather, and regulations.
              </p>
            </div>
          </FadeIn>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
            {FEATURES.map((f,i) => (
              <FadeIn key={i} delay={i*.07}>
                <motion.div whileHover={{ y:-5, borderColor:'rgba(249,115,22,.3)', boxShadow:'0 16px 40px rgba(0,0,0,.4)' }} transition={{ duration:.2 }}
                  style={{ ...s.glass, height:'100%', cursor:'default' }}>
                  <div style={{ fontSize:32, marginBottom:12 }}>{f.icon}</div>
                  <h4 style={{ fontSize:16, fontWeight:700, color:'#f1f5f9', marginBottom:8 }}>{f.title}</h4>
                  <p style={{ fontSize:13, color:'#94a3b8', lineHeight:1.7, margin:0 }}>{f.desc}</p>
                </motion.div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          WHY CHOOSE US
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'#06080f' }}>
        <div style={s.container}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:60, alignItems:'center' }}>
            <FadeIn direction="left">
              <div style={s.chip}>✅ Why Choose Us</div>
              <h2 style={s.sectionTitle}>Why 1,000+ Logistics Managers Choose Sudarshan AI</h2>
              <div style={{ display:'flex', flexDirection:'column', gap:16, marginTop:8 }}>
                {[
                  ['🇮🇳', 'India-Native Platform', 'We are the only logistics AI built specifically for Indian NH routes, GST compliance, MV Act regulations, and INR pricing — not a US product adapted for India.'],
                  ['⚡', 'No External API Needed', 'All ML predictions run client-side in milliseconds. No internet dependency, no data sent to foreign servers, zero latency.'],
                  ['🎯', 'Production-Ready Accuracy', '93.4% delay prediction accuracy, R²=0.97 fuel model, and Prophet seasonality that already knows about Diwali, Navratri, and Durga Puja.'],
                  ['💰', 'Measurable ROI', 'Average 18% fuel savings and 31% delay reduction within the first 30 days of deployment — backed by real fleet data.'],
                  ['🔒', 'Enterprise Security', 'JWT authentication, role-based access, encrypted storage, and GDPR/IT Act compliant data handling.'],
                ].map(([icon,title,desc],i) => (
                  <FadeIn key={i} delay={i*.08}>
                    <div style={{ display:'flex', gap:14, alignItems:'flex-start' }}>
                      <div style={{ width:42, height:42, borderRadius:10, background:'rgba(249,115,22,.12)', border:'1px solid rgba(249,115,22,.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>{icon}</div>
                      <div>
                        <div style={{ fontSize:14, fontWeight:700, color:'#f1f5f9', marginBottom:3 }}>{title}</div>
                        <div style={{ fontSize:13, color:'#94a3b8', lineHeight:1.65 }}>{desc}</div>
                      </div>
                    </div>
                  </FadeIn>
                ))}
              </div>
            </FadeIn>

            <FadeIn direction="right" delay={.15}>
              <div style={{ ...s.glass, background:'rgba(249,115,22,.04)', border:'1px solid rgba(249,115,22,.15)', padding:32 }}>
                <div style={{ fontSize:14, fontWeight:700, color:'#f97316', marginBottom:20, letterSpacing:.5 }}>PLATFORM COMPARISON</div>
                <table style={{ width:'100%', borderCollapse:'collapse' as const, fontSize:12.5 }}>
                  <thead>
                    <tr style={{ borderBottom:'1px solid rgba(148,163,184,.1)' }}>
                      <th style={{ textAlign:'left', padding:'8px 0', color:'#64748b', fontWeight:600 }}>Feature</th>
                      <th style={{ textAlign:'center', padding:'8px 0', color:'#f97316', fontWeight:700 }}>Sudarshan AI</th>
                      <th style={{ textAlign:'center', padding:'8px 0', color:'#64748b', fontWeight:600 }}>Generic Tools</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['India NH Network', true, false],
                      ['₹ INR Native', true, false],
                      ['Festival Forecasting', true, false],
                      ['GST E-Way Bill', true, false],
                      ['Client-Side ML', true, false],
                      ['Real-Time Predictions', true, true],
                      ['Fleet Maintenance AI', true, false],
                      ['Route Optimization', true, true],
                    ].map(([feat, us, them], i) => (
                      <tr key={i} style={{ borderBottom:'1px solid rgba(148,163,184,.06)' }}>
                        <td style={{ padding:'9px 0', color:'#94a3b8' }}>{feat}</td>
                        <td style={{ textAlign:'center', padding:'9px 0', fontSize:16 }}>{us ? '✅' : '❌'}</td>
                        <td style={{ textAlign:'center', padding:'9px 0', fontSize:16 }}>{them ? '✅' : '❌'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          CORE VALUES
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'linear-gradient(180deg,#06080f 0%,#080c16 100%)' }}>
        <div style={s.container}>
          <FadeIn>
            <div style={{ textAlign:'center', marginBottom:56 }}>
              <div style={s.chip}>❤ Core Values</div>
              <h2 style={{ ...s.sectionTitle, textAlign:'center' }}>The Principles That Drive Us</h2>
            </div>
          </FadeIn>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
            {VALUES.map((v,i) => (
              <FadeIn key={i} delay={i*.09}>
                <motion.div whileHover={{ scale:1.03, borderColor:'rgba(249,115,22,.35)' }} transition={{ duration:.18 }}
                  style={{ ...s.glass, textAlign:'center', padding:'36px 24px', cursor:'default' }}>
                  <div style={{ fontSize:40, marginBottom:14 }}>{v.icon}</div>
                  <div style={{ fontSize:17, fontWeight:800, color:'#f1f5f9', marginBottom:8 }}>{v.label}</div>
                  <div style={{ fontSize:13.5, color:'#94a3b8', lineHeight:1.65 }}>{v.desc}</div>
                </motion.div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          OUR TECHNOLOGY
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'#06080f' }}>
        <div style={{ position:'absolute', left:0, top:'50%', width:400, height:400, marginTop:-200, background:'radial-gradient(circle,rgba(139,92,246,.07) 0%,transparent 70%)', pointerEvents:'none' }}/>
        <div style={{ ...s.container, position:'relative' }}>
          <FadeIn>
            <div style={{ textAlign:'center', marginBottom:56 }}>
              <div style={s.chip}>⚙ Our Technology</div>
              <h2 style={{ ...s.sectionTitle, textAlign:'center' }}>Enterprise-Grade Tech Stack</h2>
              <p style={{ ...s.sectionSub, margin:'0 auto', textAlign:'center' }}>
                Every layer of Sudarshan AI is built on best-in-class open-source technology — fast, scalable, and auditable.
              </p>
            </div>
          </FadeIn>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:48 }}>
            {TECH_STACK.map((t,i) => (
              <FadeIn key={i} delay={i*.06}>
                <motion.div whileHover={{ y:-4, borderColor:`${t.color}60` }} transition={{ duration:.18 }}
                  style={{ ...s.glass, textAlign:'center', padding:'22px 14px', borderTop:`3px solid ${t.color}` }}>
                  <div style={{ fontSize:20, fontWeight:800, color:t.color, marginBottom:4 }}>{t.name}</div>
                  <div style={{ fontSize:11, color:'#64748b', letterSpacing:.5 }}>{t.cat}</div>
                </motion.div>
              </FadeIn>
            ))}
          </div>

          {/* Architecture diagram */}
          <FadeIn delay={.2}>
            <div style={{ ...s.glass, padding:'36px 28px', background:'rgba(8,12,22,.8)', border:'1px solid rgba(148,163,184,.08)' }}>
              <div style={{ fontSize:13, fontWeight:700, color:'#64748b', letterSpacing:1, marginBottom:24, textAlign:'center' }}>PLATFORM ARCHITECTURE</div>
              <div style={{ display:'flex', justifyContent:'center', alignItems:'center', gap:0, flexWrap:'wrap', rowGap:16 }}>
                {[
                  { label:'User Input', bg:'rgba(249,115,22,.15)', border:'rgba(249,115,22,.4)', color:'#f97316' },
                  { arrow:true },
                  { label:'ML Engine', bg:'rgba(139,92,246,.15)', border:'rgba(139,92,246,.4)', color:'#8b5cf6', sub:'XGBoost · RF · Prophet · LSTM · A*' },
                  { arrow:true },
                  { label:'AI Decision', bg:'rgba(16,185,129,.15)', border:'rgba(16,185,129,.4)', color:'#10b981' },
                  { arrow:true },
                  { label:'Dashboard', bg:'rgba(59,130,246,.15)', border:'rgba(59,130,246,.4)', color:'#3b82f6' },
                ].map((b,i) => b.arrow
                  ? <div key={i} style={{ fontSize:20, color:'#334155', padding:'0 8px' }}>→</div>
                  : (
                    <div key={i} style={{ background:(b as any).bg, border:`1px solid ${(b as any).border}`, borderRadius:10, padding:'14px 20px', textAlign:'center', minWidth:130 }}>
                      <div style={{ fontSize:14, fontWeight:700, color:(b as any).color }}>{(b as any).label}</div>
                      {(b as any).sub && <div style={{ fontSize:10, color:'#64748b', marginTop:4 }}>{(b as any).sub}</div>}
                    </div>
                  )
                )}
              </div>
            </div>
          </FadeIn>
        </div>
      </div>

      <div style={s.divider}/>

      {/* ═══════════════════════════════════════════════════
          FINAL CTA — "Transform Your Logistics with AI"
      ═══════════════════════════════════════════════════ */}
      <div style={{ ...s.section, background:'linear-gradient(135deg,#0c0e18 0%,#0f1520 50%,#0c0e18 100%)', padding:'120px 0', overflow:'hidden', position:'relative' }}>
        {/* Big glow */}
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse 80% 60% at 50% 50%,rgba(249,115,22,.09) 0%,transparent 70%)', pointerEvents:'none' }}/>
        <NetworkBg />

        {/* Animated ring */}
        <motion.div animate={{ scale:[1,1.08,1], opacity:[.15,.3,.15] }} transition={{ duration:4, repeat:Infinity, ease:'easeInOut' }}
          style={{ position:'absolute', left:'50%', top:'50%', width:600, height:600, marginLeft:-300, marginTop:-300, borderRadius:'50%', border:'1px solid rgba(249,115,22,.2)', pointerEvents:'none' }}/>
        <motion.div animate={{ scale:[1,1.12,1], opacity:[.1,.2,.1] }} transition={{ duration:6, repeat:Infinity, ease:'easeInOut', delay:1 }}
          style={{ position:'absolute', left:'50%', top:'50%', width:900, height:900, marginLeft:-450, marginTop:-450, borderRadius:'50%', border:'1px solid rgba(59,130,246,.12)', pointerEvents:'none' }}/>

        <div style={{ ...s.container, position:'relative', textAlign:'center' }}>
          <FadeIn>
            <div style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(249,115,22,.1)', border:'1px solid rgba(249,115,22,.3)', borderRadius:24, padding:'6px 18px', fontSize:12, fontWeight:700, color:'#f97316', letterSpacing:.8, textTransform:'uppercase', marginBottom:24 }}>
              ⚡ The Future of Logistics is Here
            </div>

            <h2 style={{ fontSize:'clamp(36px,6vw,68px)', fontWeight:900, lineHeight:1.08, letterSpacing:'-2px', color:'#f1f5f9', marginBottom:22 }}>
              Transform Your Logistics<br/>
              <span style={{ background:'linear-gradient(120deg,#fb923c 0%,#f97316 40%,#fbbf24 100%)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>
                with AI
              </span>
            </h2>

            <p style={{ fontSize:18, color:'#94a3b8', maxWidth:560, margin:'0 auto 44px', lineHeight:1.7 }}>
              Join logistics companies across India using Sudarshan AI to predict delays, slash fuel costs, and deliver faster — starting today.
            </p>

            {/* CTA Buttons */}
            <div style={{ display:'flex', gap:14, justifyContent:'center', flexWrap:'wrap', marginBottom:56 }}>
              <motion.button whileHover={{ scale:1.05, boxShadow:'0 0 60px rgba(249,115,22,.55)' }} whileTap={{ scale:.96 }}
                onClick={()=>router.push('/dashboard')}
                style={{ padding:'18px 44px', background:'linear-gradient(135deg,#f97316,#ea580c)', border:'none', borderRadius:12, color:'#fff', fontSize:17, fontWeight:800, cursor:'pointer', boxShadow:'0 8px 40px rgba(249,115,22,.35)', letterSpacing:.3 }}>
                🚀 Get Started — It's Free
              </motion.button>
              <motion.button whileHover={{ scale:1.03, borderColor:'rgba(249,115,22,.5)', color:'#f97316' }} whileTap={{ scale:.96 }}
                onClick={()=>router.push('/login')}
                style={{ padding:'18px 32px', background:'rgba(255,255,255,.04)', border:'1px solid rgba(148,163,184,.2)', borderRadius:12, color:'#cbd5e1', fontSize:16, fontWeight:600, cursor:'pointer', backdropFilter:'blur(10px)', transition:'all .25s' }}>
                Sign In →
              </motion.button>
            </div>

            {/* Feature chips */}
            <div style={{ display:'flex', flexWrap:'wrap', gap:10, justifyContent:'center' }}>
              {['✅ No credit card required','🇮🇳 Built for India','⚡ Live in 2 minutes','🔒 Enterprise security','📊 All ML runs locally'].map(f=>(
                <span key={f} style={{ background:'rgba(148,163,184,.07)', border:'1px solid rgba(148,163,184,.12)', borderRadius:20, padding:'6px 16px', fontSize:12.5, color:'#64748b' }}>{f}</span>
              ))}
            </div>
          </FadeIn>
        </div>
      </div>

      {/* ── FOOTER ──────────────────────────────────────── */}
      <footer style={{ background:'#030508', borderTop:'1px solid rgba(148,163,184,.07)', padding:'40px 24px', textAlign:'center' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginBottom:16 }}>
          <div style={{ width:30, height:30, background:'linear-gradient(135deg,#f97316,#ea580c)', borderRadius:7, display:'flex', alignItems:'center', justifyContent:'center', fontSize:15 }}>⚡</div>
          <div style={{ fontSize:16, fontWeight:800, color:'#f97316' }}>Sudarshan AI</div>
        </div>
        <p style={{ fontSize:12.5, color:'#475569', marginBottom:8 }}>AI-Powered Predictive Logistics Optimization Platform · Made in India 🇮🇳</p>
        <p style={{ fontSize:11, color:'#334155' }}>© {new Date().getFullYear()} Sudarshan AI · वन्दे भारतम् · All rights reserved</p>
      </footer>
    </div>
  )
}
