import { supabase, isSupabaseConfigured } from '../lib/supabase'

export interface AuthSession {
  userId: string; mobile: string; companyName: string
  contactPerson: string; city: string; clientId: string; email: string
}

type RegisterInput = {
  mobile: string
  password: string
  companyName: string
  contactPerson: string
  city: string
  state?: string
  businessType?: string
}

type LocalUser = RegisterInput & { userId: string }

const SESSION_KEY = 'sudarshan_auth_session'
const USERS_KEY = 'sudarshan_local_users'

// Validation helpers (exported for register.tsx compatibility)
export function validateMobile(m: string): string | null {
  const clean = m.replace(/\D/g, '')
  if (clean.length !== 10) return 'Mobile must be 10 digits'
  if (!/^[6-9]/.test(clean)) return 'Mobile must start with 6, 7, 8 or 9'
  return null
}
export function validatePassword(p: string): string | null {
  if (p.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(p)) return 'Must contain an uppercase letter'
  if (!/[0-9]/.test(p)) return 'Must contain a number'
  return null
}

function mobileToEmail(mobile: string) { return `${mobile}@sudarshan.logistics` }
function cache(s: AuthSession | null) {
  if (typeof window === 'undefined') return
  s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    : localStorage.removeItem(SESSION_KEY)
}
function readCache(): AuthSession | null {
  if (typeof window === 'undefined') return null
  try { const r = localStorage.getItem(SESSION_KEY); return r ? JSON.parse(r) : null } catch { return null }
}

function loadLocalUsers(): LocalUser[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}
function saveLocalUsers(users: LocalUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function toSession(user: { userId: string; mobile: string; companyName: string; contactPerson: string; city: string }): AuthSession {
  return {
    userId: user.userId,
    mobile: user.mobile,
    companyName: user.companyName,
    contactPerson: user.contactPerson,
    city: user.city,
    clientId: user.userId,
    email: mobileToEmail(user.mobile),
  }
}

function registerLocal(data: RegisterInput): { success: boolean; error?: string } {
  const users = loadLocalUsers()
  if (users.some(u => u.mobile === data.mobile)) {
    return { success: false, error: 'This mobile number is already registered. Please sign in.' }
  }
  const user: LocalUser = {
    ...data,
    userId: `local_${data.mobile}_${Date.now()}`,
  }
  users.push(user)
  saveLocalUsers(users)
  return { success: true }
}

function loginLocal(mobile: string, password: string): { success: boolean; error?: string; session?: AuthSession } {
  const user = loadLocalUsers().find(u => u.mobile === mobile)
  if (!user || user.password !== password) {
    return { success: false, error: 'Invalid mobile number or password' }
  }
  const session = toSession(user)
  cache(session)
  return { success: true, session }
}

export const AuthService = {
  // ── Register ──────────────────────────────────────────────────────────────
  async register(data: RegisterInput): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured()) {
      return registerLocal(data)
    }
    const email = mobileToEmail(data.mobile)
    const { data: d, error } = await supabase.auth.signUp({
      email, password: data.password,
      options: { data: { mobile:data.mobile, company_name:data.companyName, contact_person:data.contactPerson, city:data.city } },
    })
    if (error) return { success:false, error:error.message }
    if (d.user) {
      await supabase.from('user_profiles').upsert({ id:d.user.id, mobile:data.mobile, company_name:data.companyName, contact_person:data.contactPerson, city:data.city, created_at:new Date().toISOString() })
    }
    return { success:true }
  },

  // ── Login (async — awaitable) ─────────────────────────────────────────────
  async login(mobile: string, password: string): Promise<{ success:boolean; error?:string; session?:AuthSession }> {
    const clean = mobile.replace(/\s|-/g, '')
    if (!isSupabaseConfigured()) {
      return loginLocal(clean, password)
    }
    const email = mobileToEmail(clean)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { success:false, error:'Invalid mobile number or password' }
    const meta = data.user?.user_metadata || {}
    const session: AuthSession = { userId:data.user!.id, mobile:meta.mobile||mobile, companyName:meta.company_name||'', contactPerson:meta.contact_person||'', city:meta.city||'', clientId:data.user!.id, email }
    cache(session)
    return { success:true, session }
  },

  // ── Logout ────────────────────────────────────────────────────────────────
  async logout() {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut()
    }
    cache(null)
  },

  // ── Session getters ───────────────────────────────────────────────────────
  getSession(): AuthSession | null { return readCache() },
  getCurrentClientId(): string | null { return readCache()?.clientId || null },
  isAuthenticated(): boolean { return !!readCache() },
  isLoggedIn(): boolean { return !!readCache() },       // backward-compat alias

  // ── Sync from Supabase on app load ────────────────────────────────────────
  async syncSession(): Promise<AuthSession | null> {
    if (!isSupabaseConfigured()) {
      return readCache()
    }
    const { data } = await supabase.auth.getSession()
    if (!data.session?.user) { cache(null); return null }
    const meta = data.session.user.user_metadata || {}
    const session: AuthSession = { userId:data.session.user.id, mobile:meta.mobile||'', companyName:meta.company_name||'', contactPerson:meta.contact_person||'', city:meta.city||'', clientId:data.session.user.id, email:data.session.user.email||'' }
    cache(session)
    return session
  },
}
