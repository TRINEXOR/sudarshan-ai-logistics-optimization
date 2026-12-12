import { BRAND, BRAND2 } from '../styles/theme'
interface Props { badge:string; title:string; subtitle:string; right?:React.ReactNode }
export default function PageHeader({ badge, title, subtitle, right }: Props) {
  return (
    <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:12, padding:'14px 18px', marginBottom:14, display:'flex', alignItems:'center', gap:14, flexWrap:'wrap', boxShadow:'var(--shadow)' }}>
      <div style={{ width:40, height:40, borderRadius:10, background:`linear-gradient(135deg,${BRAND},${BRAND2})`, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:14, fontWeight:800, flexShrink:0 }}>{badge}</div>
      <div style={{ flex:1, minWidth:200 }}>
        <div style={{ fontSize:15, fontWeight:800, color:'var(--text)' }}>{title}</div>
        <div style={{ fontSize:11, color:'var(--text2)', marginTop:2 }}>{subtitle}</div>
      </div>
      {right}
    </div>
  )
}
