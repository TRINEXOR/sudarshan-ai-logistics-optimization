export const BRAND  = '#1a6fad'
export const BRAND2 = '#0e8fcc'
export const GREEN  = '#0f9a6e'
export const AMBER  = '#d97706'
export const RED    = '#dc2626'
export const PURPLE = '#8b5cf6'

export const riskColor = (r: string) =>
  r === 'Low' ? GREEN : r === 'Medium' ? AMBER : r === 'High' ? RED : '#7f1d1d'

export const inputStyle: React.CSSProperties = {
  background:'#fff', border:'1px solid var(--border)', borderRadius:8,
  padding:'9px 12px', color:'var(--text)', fontSize:13, outline:'none',
  width:'100%', fontFamily:'inherit', transition:'border-color .2s',
}
export const focusBorder = (e: React.FocusEvent<HTMLInputElement|HTMLSelectElement>) => e.currentTarget.style.borderColor = BRAND
export const blurBorder  = (e: React.FocusEvent<HTMLInputElement|HTMLSelectElement>) => e.currentTarget.style.borderColor = 'var(--border)'
export const primaryBtn: React.CSSProperties = {
  width:'100%', padding:13, background:`linear-gradient(135deg,${BRAND},${BRAND2})`,
  border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:14,
  boxShadow:'0 4px 16px rgba(26,111,173,.25)', cursor:'pointer',
}
