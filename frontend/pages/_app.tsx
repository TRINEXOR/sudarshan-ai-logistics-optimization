import type { AppProps } from 'next/app'
import Head from 'next/head'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import '../styles/globals.css'
import { Toaster } from 'react-hot-toast'
import { AuthService } from '../services/authService'

const PUBLIC_PATHS = new Set(['/', '/login', '/register', '/about'])

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const path = router.pathname

    if (PUBLIC_PATHS.has(path)) {
      setReady(true)
      return
    }

    if (!AuthService.isLoggedIn()) {
      router.replace(`/login?redirect=${encodeURIComponent(path)}`)
      return
    }

    setReady(true)
  }, [router.pathname])

  if (!ready) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 20,
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Radar Ring Visual */}
        <div style={{
          position: 'relative',
          width: 80,
          height: 80,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '1px dashed rgba(249, 115, 22, 0.4)',
            animation: 'radarScan 8s linear infinite'
          }} />
          <div style={{
            width: 56,
            height: 56,
            background: 'radial-gradient(circle, rgba(249, 115, 22, 0.2) 0%, rgba(0,0,0,0) 70%)',
            border: '1px solid #f97316',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 22,
            boxShadow: '0 0 20px rgba(249, 115, 22, 0.3)',
            animation: 'hudPulse 2s ease-in-out infinite'
          }}>
            🎯
          </div>
        </div>

        {/* Telemetry Status text */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            color: '#f87171',
            fontSize: 11,
            fontFamily: 'monospace',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginBottom: 4
          }}>
            SUDARSHAN // TELEMETRY
          </div>
          <div style={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>
            Initializing Logistics Engine…
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

export default function SudarshanApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Sudarshan AI — Logistics Intelligence Platform</title>
        <meta name="description" content="AI-Powered Predictive Logistics Operations Optimization for India"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <meta name="theme-color" content="#090a0f"/>
        <link rel="icon" href="/favicon.ico"/>
      </Head>

      {/* Styled Toaster with glassmorphism */}
      <Toaster 
        position="bottom-right" 
        toastOptions={{
          style: {
            background: 'rgba(18, 21, 30, 0.85)',
            backdropFilter: 'blur(12px)',
            color: '#f1f5f9',
            border: '1px solid rgba(249, 115, 22, 0.2)',
            borderRadius: '8px',
            fontSize: '13px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            padding: '12px 16px'
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#090a0f' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#090a0f' } },
        }}
      />

      <AuthGuard>
        <Component {...pageProps}/>
      </AuthGuard>
    </>
  )
}