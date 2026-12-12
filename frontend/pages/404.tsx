import { useRouter } from 'next/router'
export default function NotFound() {
  const router = useRouter()
  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#06080f', flexDirection:'column', gap:16, fontFamily:'Inter,system-ui,sans-serif' }}>
      <div style={{ fontSize:60 }}>⚡</div>
      <div style={{ fontSize:48, fontWeight:900, color:'#f97316' }}>404</div>
      <div style={{ fontSize:17, fontWeight:600, color:'#f1f5f9' }}>Page Not Found</div>
      <div style={{ fontSize:13, color:'#64748b' }}>This route doesn't exist in Sudarshan AI</div>
      <div style={{ display:'flex', gap:10, marginTop:8 }}>
        <button onClick={() => router.push('/dashboard')}
          style={{ padding:'10px 24px', background:'linear-gradient(135deg,#f97316,#ea580c)', border:'none', borderRadius:8, color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>
          ← Dashboard
        </button>
        <button onClick={() => router.push('/')}
          style={{ padding:'10px 20px', background:'transparent', border:'1px solid rgba(148,163,184,.2)', borderRadius:8, color:'#94a3b8', fontSize:13, cursor:'pointer' }}>
          Home
        </button>
      </div>
    </div>
  )
}
