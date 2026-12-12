import Layout from '../components/Layout'
import PageHeader from '../components/PageHeader'
import { useRouter } from 'next/router'
import { BRAND, BRAND2, GREEN } from '../styles/theme'

export default function SettingsPage() {
  const router = useRouter()

  return (
    <Layout activePage="settings" onNavigate={p => router.push(`/${p}`)} onNewShipment={() => {}}>
      <PageHeader badge="CF" title="API Configuration"
        subtitle="API keys are configured in the backend environment. No keys are stored in the browser."
        right={
          <div style={{ background:'rgba(15,154,110,.1)', border:'1px solid rgba(15,154,110,.25)', borderRadius:8, padding:'6px 14px', textAlign:'center', flexShrink:0 }}>
            <div style={{ fontSize:11, fontWeight:700, color:GREEN }}>Backend Configured</div>
            <div style={{ fontSize:9, color:'var(--text3)' }}>Keys loaded from .env</div>
          </div>
        }/>

      <div style={{ maxWidth:680, display:'flex', flexDirection:'column', gap:14 }}>

        {/* Where to configure */}
        <div className="plos-card" style={{ padding:20, borderTop:`3px solid ${BRAND}` }}>
          <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginBottom:12 }}>How to Configure API Keys</div>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {[
              { step:'1', label:'Open backend/.env', desc:'Find the file at PLOS/backend/.env in the project root.' },
              { step:'2', label:'Set your keys', desc:'Fill in MAPPLS_REST_KEY, MAPPLS_CLIENT_ID, and MAPPLS_CLIENT_SECRET with values from your Mappls dashboard.' },
              { step:'3', label:'Restart the server', desc:'Restart npm run dev — the new keys are picked up automatically on restart.' },
              { step:'4', label:'Whitelist localhost', desc:'In your Mappls dashboard, add localhost to the Whitelisted Domains list for the REST key.' },
            ].map(({ step, label, desc }) => (
              <div key={step} style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
                <div style={{ width:26, height:26, borderRadius:8, background:`linear-gradient(135deg,${BRAND},${BRAND2})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800, color:'#fff', flexShrink:0 }}>{step}</div>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{label}</div>
                  <div style={{ fontSize:12, color:'var(--text2)', marginTop:2, lineHeight:1.5 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* .env reference */}
        <div className="plos-card" style={{ padding:20 }}>
          <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginBottom:10 }}>backend/.env Reference</div>
          <div style={{ background:'#f7fafd', border:'1px solid var(--border)', borderRadius:8, padding:14, fontFamily:'monospace', fontSize:12, color:'var(--text2)', lineHeight:2 }}>
            <div><span style={{ color:BRAND }}>MAPPLS_REST_KEY</span>=your_rest_key</div>
            <div><span style={{ color:BRAND }}>MAPPLS_CLIENT_ID</span>=your_client_id</div>
            <div><span style={{ color:BRAND }}>MAPPLS_CLIENT_SECRET</span>=your_client_secret</div>
            <div style={{ color:'var(--text3)', marginTop:4 }}># Optional</div>
            <div><span style={{ color:'var(--text3)' }}>OPENWEATHER_API_KEY</span>=</div>
          </div>
        </div>

        {/* APIs used */}
        <div className="plos-card" style={{ padding:20 }}>
          <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginBottom:12 }}>APIs in Use</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {[
              { api:'Route Advanced API', use:'Turn-by-turn directions, alternate routes', status:'Active' },
              { api:'Distance Matrix',    use:'City-pair distance and travel time',        status:'Active' },
              { api:'Map SDK v3.0',       use:'Vector tile rendering on the map page',     status:'Active' },
              { api:'Open-Meteo',         use:'Live weather at source city (no key needed)', status:'Free — no key' },
            ].map(({ api, use, status }) => (
              <div key={api} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 12px', background:'#f7fafd', border:'1px solid var(--border)', borderRadius:8 }}>
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--text)' }}>{api}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:1 }}>{use}</div>
                </div>
                <span style={{ fontSize:10, fontWeight:700, color:GREEN, background:'rgba(15,154,110,.1)', border:'1px solid rgba(15,154,110,.25)', padding:'2px 9px', borderRadius:10, flexShrink:0 }}>{status}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize:11, color:'var(--text3)', padding:'4px 0' }}>
          API keys are never stored in browser localStorage or sent to any third-party service. All routing requests go directly from the browser to the mapping API using the key configured at build/server time.
        </div>
      </div>
    </Layout>
  )
}
