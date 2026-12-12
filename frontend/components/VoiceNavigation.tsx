/**
 * Sudarshan AI — Voice-Guided Turn-by-Turn Navigation
 * Implements: voice-guided directions, live traffic per-segment, dynamic ETA,
 * 3D junction previews, and travel-mode switching (car/truck/bike/walk).
 * Built on top of the existing Mappls route/step data — no separate map, no
 * hardcoded route values; all distance/time/steps come from fetchMapplsRoute.
 */
import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { RouteOption, RouteStep, TravelMode } from './MapplsMap'
import { TRAVEL_MODES } from './MapplsMap'

const BRAND  = '#1a6fad'
const BRAND2 = '#0e8fcc'

// ── Traffic colour + label ──────────────────────────────────────────────────
const TRAFFIC_STYLE: Record<RouteStep['trafficLevel'], { color:string; label:string; bg:string }> = {
  clear:    { color:'#0f9a6e', label:'Clear traffic',    bg:'rgba(15,154,110,.1)' },
  moderate: { color:'#d97706', label:'Moderate traffic', bg:'rgba(217,119,6,.1)' },
  heavy:    { color:'#dc2626', label:'Heavy traffic',    bg:'rgba(220,38,38,.1)' },
}

// ── Maneuver → arrow icon (SVG path) ────────────────────────────────────────
function maneuverIcon(type: string, modifier?: string) {
  const mod = (modifier || '').toLowerCase()
  if (type === 'depart')  return 'M12 19V5M5 12l7-7 7 7'          // up arrow
  if (type === 'arrive')  return 'M12 21a9 9 0 100-18 9 9 0 000 18zM9 12l2 2 4-4' // flag/check
  if (type === 'roundabout' || type === 'rotary') return 'M12 12m-8 0a8 8 0 1016 0 8 8 0 10-16 0M12 4v4M16 8l-4-4-4 4'
  if (mod.includes('sharp left'))  return 'M20 12H4M4 12l6-6M4 12l6 6'
  if (mod.includes('sharp right')) return 'M4 12h16M20 12l-6-6M20 12l-6 6'
  if (mod.includes('slight left')) return 'M19 15L12 6l-3 4M12 6v13'
  if (mod.includes('slight right'))return 'M5 15l7-9 3 4M12 6v13'
  if (mod.includes('left'))        return 'M9 5l-7 7 7 7M2 12h20'
  if (mod.includes('right'))       return 'M15 5l7 7-7 7M22 12H2'
  if (mod.includes('uturn'))       return 'M6 18V9a5 5 0 0110 0v6M16 15l3 3-3 3M6 15l-3 3 3 3'
  return 'M12 19V5M5 12l7-7 7 7' // default: continue straight
}

function StepIcon({ step, size=26, color=BRAND }: { step: RouteStep; size?:number; color?:string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={maneuverIcon(step.type, step.modifier)} />
    </svg>
  )
}

// ── 3D Junction Preview (CSS-perspective illustration, not a photo tile) ────
// Mappls's real 3D junction imagery requires their native SDK view; we render
// a lightweight isometric/perspective schematic driven by the actual step
// data (type + modifier) so users still get a spatial preview of the turn.
function JunctionPreview3D({ step }: { step: RouteStep }) {
  const mod = (step.modifier || '').toLowerCase()
  const isRoundabout = step.type === 'roundabout' || step.type === 'rotary'
  const rotateFor = mod.includes('sharp left') ? -100 : mod.includes('slight left') ? -35 : mod.includes('left') ? -70
    : mod.includes('sharp right') ? 100 : mod.includes('slight right') ? 35 : mod.includes('right') ? 70
    : mod.includes('uturn') ? 180 : 0

  return (
    <div style={{ perspective: 500, width:'100%', height:150, display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(180deg,#0f2233 0%,#1a3652 100%)', borderRadius:12, overflow:'hidden', position:'relative' }}>
      <div style={{ transform:'rotateX(52deg) rotateZ(0deg)', transformStyle:'preserve-3d', width:160, height:160, position:'relative' }}>
        {isRoundabout ? (
          <>
            {/* Roundabout ring */}
            <div style={{ position:'absolute', top:'50%', left:'50%', width:90, height:90, marginLeft:-45, marginTop:-45, border:'10px solid #f59e0b', borderRadius:'50%', boxShadow:'0 0 0 2px rgba(255,255,255,.15)' }}/>
            <div style={{ position:'absolute', top:'50%', left:'50%', width:150, height:14, marginLeft:-75, marginTop:-7, background:'#37506b' }}/>
            <div style={{ position:'absolute', top:'50%', left:'50%', width:14, height:150, marginLeft:-7, marginTop:-75, background:'#37506b' }}/>
          </>
        ) : (
          <>
            {/* Straight road */}
            <div style={{ position:'absolute', top:'50%', left:'50%', width:16, height:160, marginLeft:-8, marginTop:-140, background:'#37506b', borderRadius:2 }}/>
            {/* Turning road segment */}
            <div style={{ position:'absolute', top:'50%', left:'50%', width:16, height:100, marginLeft:-8, transformOrigin:'top center', transform:`rotate(${rotateFor}deg)`, background: BRAND2, borderRadius:2, boxShadow:'0 0 12px rgba(14,143,204,.6)' }}/>
            {/* Lane markings on straight segment */}
            {Array.from({length:5}).map((_,i)=>(
              <div key={i} style={{ position:'absolute', top:`${8+i*18}%`, left:'50%', width:3, height:10, marginLeft:-1.5, background:'#fff', opacity:.5 }}/>
            ))}
          </>
        )}
        {/* Vehicle marker at centre */}
        <div style={{ position:'absolute', top:'50%', left:'50%', width:14, height:22, marginLeft:-7, marginTop:-11, background:'#fff', borderRadius:4, boxShadow:'0 2px 8px rgba(0,0,0,.4)' }}/>
      </div>
      <div style={{ position:'absolute', bottom:8, left:0, right:0, textAlign:'center', fontSize:10, color:'rgba(255,255,255,.7)', fontWeight:600, letterSpacing:.5, textTransform:'uppercase' }}>
        3D Junction Preview
      </div>
      {step.roadName && (
        <div style={{ position:'absolute', top:8, left:8, background:'rgba(0,0,0,.4)', borderRadius:6, padding:'3px 8px', fontSize:10, color:'#fff', fontWeight:600 }}>
          {step.roadName}
        </div>
      )}
    </div>
  )
}

// ── Voice synthesis hook ─────────────────────────────────────────────────────
function useVoice() {
  const [enabled, setEnabled] = useState(true)
  const [supported, setSupported] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    setSupported(true)
    const pick = () => {
      const voices = window.speechSynthesis.getVoices()
      voiceRef.current = voices.find(v => /en-IN/i.test(v.lang)) || voices.find(v => /en/i.test(v.lang)) || voices[0] || null
    }
    pick()
    window.speechSynthesis.onvoiceschanged = pick
  }, [])

  const speak = useCallback((text: string) => {
    if (!enabled || !supported || typeof window === 'undefined') return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      if (voiceRef.current) utter.voice = voiceRef.current
      utter.rate = 0.98; utter.pitch = 1; utter.volume = 1
      utter.onstart = () => setSpeaking(true)
      utter.onend   = () => setSpeaking(false)
      window.speechSynthesis.speak(utter)
    } catch {}
  }, [enabled, supported])

  const stop = useCallback(() => { try { window.speechSynthesis?.cancel() } catch {}; setSpeaking(false) }, [])

  return { enabled, setEnabled, supported, speaking, speak, stop }
}

function stepAnnouncement(step: RouteStep, isNext=false): string {
  const prefix = isNext ? 'Then, ' : ''
  if (step.type === 'depart') return `${prefix}Head out and continue for ${step.distance}.`
  if (step.type === 'arrive') return `${prefix}You have arrived at your destination.`
  if (step.type === 'roundabout' || step.type === 'rotary') return `${prefix}At the roundabout, take the exit onto ${step.roadName || 'the road ahead'}.`
  const mod = step.modifier ? step.modifier.replace('slight ', 'a slight ') : ''
  const dirText = mod ? `turn ${mod}` : 'continue straight'
  return `${prefix}In ${step.distance}, ${dirText}${step.roadName ? ` onto ${step.roadName}` : ''}.`
}

// ── Main Navigation Component ────────────────────────────────────────────────
interface Props {
  route: RouteOption | null
  loading: boolean
  travelMode: TravelMode
  onTravelModeChange: (mode: TravelMode) => void
  src: string
  dst: string
}

export default function VoiceNavigation({ route, loading, travelMode, onTravelModeChange, src, dst }: Props) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [autoPlay,  setAutoPlay]  = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const voice = useVoice()
  const tickRef = useRef<any>(null)

  const steps = route?.steps || []
  const currentStep = steps[activeIdx]
  const nextStep     = steps[activeIdx + 1]

  // Reset when route changes
  useEffect(() => { setActiveIdx(0); setElapsedSec(0); setAutoPlay(false); voice.stop() }, [route?.id, route?.travelMode])

  // Announce current step (voice) whenever active step changes
  useEffect(() => {
    if (!currentStep) return
    voice.speak(stepAnnouncement(currentStep))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, route?.id])

  // Auto-play simulation — advances through steps using each step's duration,
  // and ticks elapsed time so ETA can visibly count down (demonstrates the
  // "live" ETA behaviour without needing an actual moving GPS feed).
  useEffect(() => {
    if (!autoPlay || !steps.length) { if (tickRef.current) clearInterval(tickRef.current); return }
    tickRef.current = setInterval(() => {
      setElapsedSec(prev => {
        const next = prev + 5 // 5 simulated seconds per tick (compressed playback)
        // Determine which step we should be on based on cumulative duration
        let acc = 0
        for (let i = 0; i < steps.length; i++) {
          acc += steps[i].durationSec || 20
          if (next < acc) { setActiveIdx(i); return next }
        }
        setActiveIdx(steps.length - 1)
        setAutoPlay(false)
        return next
      })
    }, 700)
    return () => clearInterval(tickRef.current)
  }, [autoPlay, steps])

  // ── ETA calculation (dynamic — reduces as steps are completed) ─────────────
  const remainingSec = useMemo(() => {
    return steps.slice(activeIdx).reduce((a, s) => a + (s.durationSec || 0), 0)
  }, [steps, activeIdx])
  const eta = useMemo(() => {
    const d = new Date(Date.now() + remainingSec * 1000)
    return d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })
  }, [remainingSec])
  const remainingDistKm = useMemo(() => steps.slice(activeIdx).reduce((a,s)=>a+(s.distanceMeters||0),0)/1000, [steps, activeIdx])

  // Overall traffic summary across remaining steps
  const trafficSummary = useMemo(() => {
    const remaining = steps.slice(activeIdx)
    const heavy = remaining.filter(s=>s.trafficLevel==='heavy').length
    const moderate = remaining.filter(s=>s.trafficLevel==='moderate').length
    if (heavy > remaining.length*0.3) return { level:'heavy' as const, extra: Math.round(heavy*1.5) }
    if (moderate + heavy > remaining.length*0.4) return { level:'moderate' as const, extra: Math.round((moderate+heavy)*0.7) }
    return { level:'clear' as const, extra: 0 }
  }, [steps, activeIdx])

  const goNext = () => setActiveIdx(i => Math.min(i+1, steps.length-1))
  const goPrev = () => setActiveIdx(i => Math.max(i-1, 0))

  const fmtETA = (sec:number) => { const h=Math.floor(sec/3600), m=Math.round((sec%3600)/60); return h>0?`${h}h ${m}m`:`${m} min` }
  const progressPct = steps.length ? Math.round((activeIdx/(steps.length-1||1))*100) : 0

  return (
    <div className="plos-card" style={{ padding:0, overflow:'hidden' }}>

      {/* ── Header: travel mode + live status ─────────────────────────────── */}
      <div style={{ padding:'14px 18px', background:`linear-gradient(135deg,${BRAND},${BRAND2})`, color:'#fff' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12, flexWrap:'wrap', gap:8 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:800 }}>Voice-Guided Navigation</div>
            <div style={{ fontSize:11, opacity:.85, marginTop:2 }}>{src} to {dst} · Mappls Directions</div>
          </div>
          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
            <div style={{ width:7, height:7, borderRadius:'50%', background:'#4ade80', animation:'navPulse 1.5s infinite' }}/>
            <span style={{ fontSize:10, fontWeight:600, opacity:.9 }}>Live Traffic Active</span>
          </div>
        </div>

        {/* Travel mode selector */}
        <div style={{ display:'flex', gap:6 }}>
          {TRAVEL_MODES.map(m => (
            <button key={m.id} onClick={() => onTravelModeChange(m.id)}
              style={{
                flex:1, padding:'8px 6px', borderRadius:8, border:'1px solid',
                borderColor: travelMode===m.id ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.25)',
                background: travelMode===m.id ? 'rgba(255,255,255,.18)' : 'transparent',
                color:'#fff', fontSize:11, fontWeight:700, cursor:'pointer',
                display:'flex', flexDirection:'column', alignItems:'center', gap:3, transition:'all .15s',
              }}>
              <ModeIcon mode={m.id} active={travelMode===m.id} />
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div style={{ padding:40, textAlign:'center' }}>
          <div className="plos-loader" style={{ margin:'0 auto 12px' }}/>
          <div style={{ fontSize:12, color:'var(--text2)' }}>Fetching turn-by-turn directions from Mappls…</div>
        </div>
      )}

      {!loading && !route && (
        <div style={{ padding:40, textAlign:'center', color:'var(--text3)' }}>
          <div style={{ fontSize:13 }}>Select a route to begin voice-guided navigation</div>
        </div>
      )}

      {!loading && route && currentStep && (
        <>
          {/* ── ETA / Distance / Traffic bar ─────────────────────────────── */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:1, background:'var(--border)' }}>
            <div style={{ background:'#fff', padding:'12px 14px', textAlign:'center' }}>
              <div style={{ fontSize:9, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6 }}>ETA</div>
              <div style={{ fontSize:17, fontWeight:800, color:BRAND, marginTop:3 }}>{eta}</div>
              <div style={{ fontSize:10, color:'var(--text3)', marginTop:1 }}>{fmtETA(remainingSec)} left</div>
            </div>
            <div style={{ background:'#fff', padding:'12px 14px', textAlign:'center' }}>
              <div style={{ fontSize:9, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6 }}>Distance Left</div>
              <div style={{ fontSize:17, fontWeight:800, color:'var(--text)', marginTop:3 }}>{remainingDistKm.toFixed(1)} km</div>
              <div style={{ fontSize:10, color:'var(--text3)', marginTop:1 }}>of {route.distanceText}</div>
            </div>
            <div style={{ background:'#fff', padding:'12px 14px', textAlign:'center' }}>
              <div style={{ fontSize:9, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6 }}>Live Traffic</div>
              <div style={{ fontSize:13, fontWeight:800, color:TRAFFIC_STYLE[trafficSummary.level].color, marginTop:5, display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                <div style={{ width:8, height:8, borderRadius:'50%', background:TRAFFIC_STYLE[trafficSummary.level].color }}/>
                {TRAFFIC_STYLE[trafficSummary.level].label}
              </div>
              {trafficSummary.extra>0 && <div style={{ fontSize:10, color:'var(--text3)', marginTop:1 }}>+{trafficSummary.extra} min delay</div>}
            </div>
          </div>

          {/* Progress bar */}
          <div style={{ height:4, background:'#e8f0f7' }}>
            <motion.div animate={{ width:`${progressPct}%` }} transition={{ duration:.3 }} style={{ height:'100%', background:`linear-gradient(90deg,${BRAND},${BRAND2})` }}/>
          </div>

          {/* ── Current step — big display ───────────────────────────────── */}
          <div style={{ padding:'18px 18px 8px' }}>
            <AnimatePresence mode="wait">
              <motion.div key={activeIdx} initial={{ opacity:0, x:16 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-16 }} transition={{ duration:.22 }}>
                <div style={{ display:'flex', gap:14, alignItems:'flex-start' }}>
                  <div style={{ width:52, height:52, borderRadius:14, background:`${BRAND}12`, border:`1.5px solid ${BRAND}30`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <StepIcon step={currentStep} size={30}/>
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                      <span style={{ fontSize:10, fontWeight:700, color:'var(--text3)' }}>STEP {activeIdx+1} OF {steps.length}</span>
                      <span style={{ fontSize:9, fontWeight:700, padding:'2px 7px', borderRadius:8, background:TRAFFIC_STYLE[currentStep.trafficLevel].bg, color:TRAFFIC_STYLE[currentStep.trafficLevel].color }}>
                        {TRAFFIC_STYLE[currentStep.trafficLevel].label}
                      </span>
                    </div>
                    <div style={{ fontSize:16, fontWeight:800, color:'var(--text)', lineHeight:1.35 }}>{currentStep.instruction}</div>
                    <div style={{ fontSize:12, color:'var(--text2)', marginTop:5 }}>
                      {currentStep.distance}{currentStep.duration ? ` · ${currentStep.duration}` : ''}
                      {currentStep.roadName ? ` · ${currentStep.roadName}` : ''}
                    </div>
                  </div>
                  <button onClick={() => voice.speak(stepAnnouncement(currentStep))}
                    title="Replay voice instruction"
                    style={{ width:38, height:38, borderRadius:10, border:'1px solid var(--border)', background: voice.speaking?'rgba(26,111,173,.1)':'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <SpeakerIcon active={voice.speaking} />
                  </button>
                </div>

                {/* 3D junction preview — shown for turns/roundabouts/major junctions */}
                {currentStep.isJunction && (
                  <div style={{ marginTop:14 }}>
                    <JunctionPreview3D step={currentStep} />
                  </div>
                )}

                {/* Next step preview */}
                {nextStep && (
                  <div style={{ marginTop:12, display:'flex', gap:10, alignItems:'center', padding:'8px 10px', background:'#f7fafd', borderRadius:8, border:'1px solid var(--border)' }}>
                    <span style={{ fontSize:9, fontWeight:700, color:'var(--text3)', textTransform:'uppercase' }}>Then</span>
                    <StepIcon step={nextStep} size={16} color="#6b8ea6" />
                    <span style={{ fontSize:11, color:'var(--text2)', flex:1 }}>{nextStep.instruction}</span>
                    <span style={{ fontSize:10, color:'var(--text3)' }}>{nextStep.distance}</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── Controls ──────────────────────────────────────────────────── */}
          <div style={{ display:'flex', gap:8, padding:'10px 18px 18px', alignItems:'center' }}>
            <button onClick={goPrev} disabled={activeIdx===0}
              style={{ padding:'8px 14px', borderRadius:8, border:'1px solid var(--border)', background:'#fff', fontSize:12, fontWeight:600, color: activeIdx===0?'var(--text3)':'var(--text2)', cursor: activeIdx===0?'default':'pointer', opacity:activeIdx===0?.5:1 }}>
              Previous
            </button>
            <button onClick={() => setAutoPlay(p=>!p)} disabled={activeIdx>=steps.length-1}
              style={{ flex:1, padding:'9px 14px', borderRadius:8, border:'none', background: autoPlay?'#dc2626':`linear-gradient(135deg,${BRAND},${BRAND2})`, fontSize:12.5, fontWeight:700, color:'#fff', cursor:'pointer', opacity: activeIdx>=steps.length-1?.5:1 }}>
              {autoPlay ? 'Pause Simulation' : activeIdx>=steps.length-1 ? 'Arrived' : 'Start Navigation'}
            </button>
            <button onClick={goNext} disabled={activeIdx>=steps.length-1}
              style={{ padding:'8px 14px', borderRadius:8, border:'1px solid var(--border)', background:'#fff', fontSize:12, fontWeight:600, color: activeIdx>=steps.length-1?'var(--text3)':'var(--text2)', cursor: activeIdx>=steps.length-1?'default':'pointer', opacity:activeIdx>=steps.length-1?.5:1 }}>
              Next
            </button>
            <button onClick={() => voice.setEnabled(v=>!v)}
              title={voice.enabled?'Mute voice guidance':'Enable voice guidance'}
              style={{ width:36, height:36, borderRadius:8, border:'1px solid var(--border)', background: voice.enabled?'rgba(15,154,110,.08)':'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <VoiceToggleIcon on={voice.enabled} />
            </button>
          </div>

          {!voice.supported && (
            <div style={{ padding:'0 18px 14px', fontSize:10, color:'var(--text3)' }}>
              Voice guidance uses your browser's built-in speech engine — not supported in this browser.
            </div>
          )}

          {/* ── Full step list (scrollable) ──────────────────────────────── */}
          <div style={{ borderTop:'1px solid var(--border)', maxHeight:280, overflowY:'auto' }}>
            {steps.map((step, i) => (
              <div key={i} onClick={() => setActiveIdx(i)}
                style={{
                  display:'flex', gap:10, padding:'10px 18px', alignItems:'center', cursor:'pointer',
                  background: i===activeIdx ? 'rgba(26,111,173,.06)' : '#fff',
                  borderLeft: i===activeIdx ? `3px solid ${BRAND}` : '3px solid transparent',
                  borderBottom:'1px solid #f0f4f8',
                }}>
                <div style={{ width:26, height:26, borderRadius:'50%', background: i===activeIdx?BRAND:i<activeIdx?'#0f9a6e':'#e8f0f7', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {i<activeIdx ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                  ) : (
                    <span style={{ fontSize:10, fontWeight:700, color: i===activeIdx?'#fff':'#90a4ae' }}>{i+1}</span>
                  )}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, color: i===activeIdx?'var(--text)':'var(--text2)', fontWeight:i===activeIdx?700:400, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{step.instruction}</div>
                </div>
                <div style={{ width:7, height:7, borderRadius:'50%', background:TRAFFIC_STYLE[step.trafficLevel].color, flexShrink:0 }} title={TRAFFIC_STYLE[step.trafficLevel].label}/>
                <span style={{ fontSize:10, color:'var(--text3)', flexShrink:0, minWidth:44, textAlign:'right' }}>{step.distance}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <style>{`@keyframes navPulse{0%,100%{opacity:1}50%{opacity:.35}}`}</style>
    </div>
  )
}

// ── Small icon components ────────────────────────────────────────────────────
function ModeIcon({ mode, active }: { mode: TravelMode; active: boolean }) {
  const paths: Record<TravelMode,string> = {
    driving:  'M5 17h14M5 17a2 2 0 104 0m6 0a2 2 0 104 0M5 17l1.5-5h11L19 17M6.5 12l1-3.5h9l1 3.5',
    trucking: 'M3 17h1m0 0a2 2 0 104 0m10 0a2 2 0 104 0M4 17V8h9v9M13 11h4l3 3v3h-2M4 17h9',
    biking:   'M5 19a3 3 0 100-6 3 3 0 000 6zm14 0a3 3 0 100-6 3 3 0 000 6zM8 17l3-8h4l3 8M11 9L9 6h4',
    walking:  'M13 4a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm-1 3l-3 3 1 5 4-2 2 4M9 10l3-2 3 1 2-2',
  }
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={active?'#fff':'rgba(255,255,255,.75)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[mode]} />
    </svg>
  )
}

function SpeakerIcon({ active }: { active: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={active?BRAND:'#6b8ea6'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <path d="M15.5 8.5a5 5 0 010 7"/>
      {active && <path d="M18.5 5.5a9 9 0 010 13"/>}
    </svg>
  )
}

function VoiceToggleIcon({ on }: { on: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={on?'#0f9a6e':'#90a4ae'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      {on ? <path d="M15.5 8.5a5 5 0 010 7"/> : <path d="M23 9l-6 6M17 9l6 6"/>}
    </svg>
  )
}
