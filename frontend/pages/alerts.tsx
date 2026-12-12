import { useState } from 'react'
import Layout from '../components/Layout'
import { useRouter } from 'next/router'
import { usePLOSStore } from '../context/store'
import NewShipmentModal from '../components/NewShipmentModal'

export default function AlertsPage() {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [filter, setFilter] = useState<'all'|'critical'|'warning'|'info'>('all')
  const { alerts, dismissAlert, markAlertRead, clearAllAlerts, addAlert } = usePLOSStore()

  const visible = alerts.filter(a => filter === 'all' || a.type === filter)
  const counts  = { critical: alerts.filter(a => a.type==='critical').length, warning: alerts.filter(a=>a.type==='warning').length, info: alerts.filter(a=>a.type==='info').length }

  const alertStyles: Record<string, { bg: string; border: string; btnBg: string }> = {
    critical: { bg:'rgba(239,68,68,.06)', border:'rgba(239,68,68,.25)', btnBg:'linear-gradient(135deg,#ef4444,#dc2626)' },
    warning:  { bg:'rgba(245,158,11,.06)',border:'rgba(245,158,11,.25)',btnBg:'linear-gradient(135deg,#f59e0b,#d97706)' },
    info:     { bg:'rgba(59,130,246,.06)',border:'rgba(59,130,246,.25)',btnBg:'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
  }

  return (
    <Layout activePage="alerts" onNavigate={p => router.push(`/${p}`)} onNewShipment={() => setModalOpen(true)}>
      <NewShipmentModal open={modalOpen} onClose={() => setModalOpen(false)} />

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
        {([['🔴 Critical', counts.critical,'var(--red)','rgba(239,68,68,.1)','critical'],
           ['🟡 Warning',  counts.warning, 'var(--amber)','rgba(245,158,11,.1)','warning'],
           ['🔵 Info',     counts.info,    'var(--accent)','rgba(59,130,246,.1)','info']] as const)
          .map(([label, count, c, bg, f]) => (
            <div key={label} onClick={() => setFilter(f as any)}
              style={{ background: bg, border: `1px solid ${c}30`, borderRadius: 10, padding: 14, textAlign: 'center', cursor: 'pointer', transition: 'all .2s', outline: filter === f ? `2px solid ${c}` : 'none' }}>
              <div style={{ fontSize: 28, fontWeight: 900, color: c }}>{count}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
      </div>

      {/* Filter + actions */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 600 }}>Filter:</span>
        {(['all','critical','warning','info'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ padding: '5px 14px', borderRadius: 18, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid', background: filter===f?'var(--accent)':'transparent', borderColor: filter===f?'var(--accent)':'var(--border)', color: filter===f?'#fff':'var(--text2)', transition: 'all .2s' }}>
            {f.charAt(0).toUpperCase()+f.slice(1)}
          </button>
        ))}

        <button onClick={() => addAlert({ type:'info', title:'Test Alert', message:'This is a manually created test alert.' })}
          style={{ padding:'5px 14px', borderRadius:18, fontSize:12, fontWeight:600, cursor:'pointer', border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', marginLeft:4 }}>
          + Test Alert
        </button>

        {alerts.length > 0 && (
          <button onClick={clearAllAlerts}
            style={{ marginLeft:'auto', padding:'5px 12px', borderRadius:18, fontSize:12, cursor:'pointer', border:'1px solid var(--border)', background:'transparent', color:'var(--red)' }}>
            🗑 Clear All
          </button>
        )}
        <span style={{ fontSize: 12, color: 'var(--text3)' }}>{visible.length} alert{visible.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Empty state */}
      {visible.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>✅</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>
            {alerts.length === 0 ? 'No alerts yet' : `No ${filter} alerts`}
          </div>
          <div style={{ fontSize: 13 }}>
            {alerts.length === 0
              ? 'Alerts are created automatically when AI detects high-risk shipments'
              : 'All clear for this category'}
          </div>
        </div>
      )}

      {/* Alert cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {visible.map(alert => {
          const s = alertStyles[alert.type]
          return (
            <div key={alert.id} onClick={() => markAlertRead(alert.id)}
              style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 10, padding: '16px 18px', opacity: alert.read ? .7 : 1, transition: 'opacity .2s', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <span style={{ fontSize: 20, flexShrink: 0 }}>
                    {alert.type === 'critical' ? '🔴' : alert.type === 'warning' ? '🟡' : '🔵'}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                      {alert.title}
                      {!alert.read && <span style={{ background: 'var(--accent)', color: '#fff', fontSize: 9, padding: '1px 6px', borderRadius: 9, fontWeight: 700 }}>NEW</span>}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {new Date(alert.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
                <button onClick={e => { e.stopPropagation(); dismissAlert(alert.id) }}
                  style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text3)', fontSize: 11, padding: '2px 8px', cursor: 'pointer', flexShrink: 0, marginLeft: 8 }}>✕</button>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 0 }}>{alert.message}</p>
            </div>
          )
        })}
      </div>
    </Layout>
  )
}
