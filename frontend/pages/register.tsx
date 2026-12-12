import { useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { 
  Truck, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Lock, 
  Eye, 
  EyeOff, 
  Building2, 
  User, 
  MapPin, 
  Phone, 
  ShieldCheck 
} from 'lucide-react'
import { AuthService, validateMobile, validatePassword } from '../services/authService'

const STATES = [
  'Maharashtra','Delhi NCR','Karnataka','Tamil Nadu','West Bengal','Telangana',
  'Gujarat','Rajasthan','Uttar Pradesh','Kerala','Punjab','Bihar',
  'Madhya Pradesh','Haryana','Andhra Pradesh','Odisha','Assam',
  'Jharkhand','Chhattisgarh','Himachal Pradesh','Uttarakhand','Goa','Other',
]

const BUSINESS_TYPES = [
  'Fleet Owner / Transporter','Logistics Company','Freight Forwarder',
  'Manufacturer / Shipper','E-Commerce Seller','Cold Chain Operator',
  'MSME Exporter','Warehouse Operator','Other',
]

export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep]         = useState<1|2>(1)
  const [loading, setLoading]   = useState(false)
  const [success, setSuccess]   = useState(false)
  const [showPass, setShowPass]       = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [form, setForm] = useState({
    mobile:'', password:'', confirmPassword:'',
    companyName:'', contactPerson:'', city:'',
    state:'Maharashtra', businessType:'Fleet Owner / Transporter',
  })
  const [errors, setErrors] = useState<Record<string,string>>({})

  const set = (k: string, v: string) => {
    setForm(p => ({ ...p, [k]: v }))
    setErrors(p => ({ ...p, [k]: '' }))
  }

  // Password strength logic
  const strength = (() => {
    const p = form.password
    let sc = 0
    if (p.length >= 8)        sc++
    if (/[A-Z]/.test(p))     sc++
    if (/[0-9]/.test(p))     sc++
    if (/[^A-Za-z0-9]/.test(p)) sc++
    if (p.length >= 12)      sc++
    return [
      { s:0, label:'',            color:'transparent' },
      { s:1, label:'Weak',        color:'#ef4444' },
      { s:2, label:'Fair',        color:'#f59e0b' },
      { s:3, label:'Good',        color:'#3b82f6' },
      { s:4, label:'Strong',      color:'#10b981' },
      { s:5, label:'Very Strong', color:'#059669' },
    ][Math.min(sc, 5)]
  })()

  const validateStep1 = () => {
    const e: Record<string,string> = {}
    const mErr = validateMobile(form.mobile)
    if (mErr) e.mobile = mErr
    const pErr = validatePassword(form.password)
    if (pErr) e.password = pErr
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateStep2 = () => {
    const e: Record<string,string> = {}
    if (!form.companyName.trim())   e.companyName   = 'Company name is required'
    if (!form.contactPerson.trim()) e.contactPerson = 'Your name is required'
    if (!form.city.trim())          e.city          = 'City is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validateStep2()) return
    setLoading(true)
    setErrors(p => ({ ...p, submit: '' }))
    try {
      const result = await AuthService.register(form)
      if (!result.success) {
        setErrors({ submit: result.error || 'Registration failed' })
        return
      }
      setSuccess(true)
      setTimeout(() => router.replace('/login'), 2500)
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : 'Registration failed' })
    } finally {
      setLoading(false)
    }
  }

  // Success Screen with Index Theme
  if (success) return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-tr from-indigo-600/20 via-sky-500/10 to-transparent blur-3xl pointer-events-none" />
      
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        transition={{ type: 'spring', stiffness: 200 }}
        className="relative z-10 flex flex-col items-center text-center max-w-md p-8 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-xl shadow-2xl"
      >
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 shadow-lg shadow-emerald-500/10">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Account Created!</h2>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">
          Welcome to <span className="text-white font-semibold">SUDARSHAN AI</span>,<br />
          <strong className="text-indigo-400">{form.companyName}</strong>! Redirecting you to login...
        </p>
        <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-ping" />
      </motion.div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white relative flex flex-col justify-between overflow-x-hidden">
      {/* Top Glow Effect */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-tr from-indigo-600/20 via-sky-500/10 to-transparent blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <header className="relative z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <img 
              src="/sudarshan-logo.png" 
              alt="SUDARSHAN AI" 
              className="h-9 w-auto object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
              SUDARSHAN AI
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-slate-400">Already registered?</span>
            <Link 
              href="/login" 
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white border border-slate-800 rounded-lg hover:bg-slate-900 transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Registration Area */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-6 my-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-slate-900/50 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-xl shadow-2xl shadow-indigo-950/20"
        >
          {/* Top Badge & Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" /> AI Logistics Platform Registration
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Create Your Account</h1>
            <p className="text-xs text-slate-400 mt-1">Get started with next-gen fleet intelligence</p>
          </div>

          {/* Stepper Indicator */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step >= 1 ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'bg-slate-800 text-slate-500 border border-slate-700'
              }`}>
                {step > 1 ? '✓' : '1'}
              </div>
              <span className={`text-xs font-medium ${step === 1 ? 'text-white' : 'text-slate-500'}`}>Credentials</span>
            </div>

            <div className={`w-12 h-0.5 rounded transition-all ${step > 1 ? 'bg-indigo-600' : 'bg-slate-800'}`} />

            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step >= 2 ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'bg-slate-800 text-slate-500 border border-slate-700'
              }`}>
                2
              </div>
              <span className={`text-xs font-medium ${step === 2 ? 'text-white' : 'text-slate-500'}`}>Business</span>
            </div>
          </div>

          {/* STEP 1: LOGIN CREDENTIALS */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Mobile Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Mobile Number *
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 select-none">
                    +91
                  </div>
                  <input 
                    type="tel"
                    maxLength={10}
                    value={form.mobile}
                    placeholder="10-digit mobile number"
                    onChange={e => set('mobile', e.target.value.replace(/\D/g,''))}
                    className={`w-full bg-slate-950/80 border ${errors.mobile ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 pl-12 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                  />
                </div>
                {errors.mobile && <p className="text-xs text-rose-400 mt-1">{errors.mobile}</p>}
                <p className="text-[11px] text-slate-500 mt-1">This will serve as your primary account ID</p>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Create Password *
                </label>
                <div className="relative">
                  <input 
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    onChange={e => set('password', e.target.value)}
                    className={`w-full bg-slate-950/80 border ${errors.password ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 pl-4 pr-11 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {form.password && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full transition-all duration-300" 
                        style={{ width: `${(strength.s/5)*100}%`, backgroundColor: strength.color }}
                      />
                    </div>
                    {strength.label && (
                      <span className="text-[10px] font-semibold mt-1 inline-block" style={{ color: strength.color }}>
                        Strength: {strength.label}
                      </span>
                    )}
                  </div>
                )}
                {errors.password && <p className="text-xs text-rose-400 mt-1">{errors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input 
                    type={showConfirm ? 'text' : 'password'}
                    value={form.confirmPassword}
                    placeholder="Re-enter your password"
                    onChange={e => set('confirmPassword', e.target.value)}
                    className={`w-full bg-slate-950/80 border ${errors.confirmPassword ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 pl-4 pr-11 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {form.confirmPassword && form.password === form.confirmPassword && (
                  <p className="text-xs text-emerald-400 mt-1">✓ Passwords match</p>
                )}
                {errors.confirmPassword && <p className="text-xs text-rose-400 mt-1">{errors.confirmPassword}</p>}
              </div>

              <button
                type="button"
                onClick={() => { if (validateStep1()) setStep(2) }}
                className="w-full mt-2 py-3.5 px-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:opacity-95 transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
              >
                Next: Business Details
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: BUSINESS DETAILS */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Company / Business Name *
                </label>
                <input 
                  type="text"
                  value={form.companyName}
                  placeholder="e.g. Sharma Logistics Pvt Ltd"
                  onChange={e => set('companyName', e.target.value)}
                  className={`w-full bg-slate-950/80 border ${errors.companyName ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                />
                {errors.companyName && <p className="text-xs text-rose-400 mt-1">{errors.companyName}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Your Full Name *
                </label>
                <input 
                  type="text"
                  value={form.contactPerson}
                  placeholder="e.g. Rajesh Kumar Sharma"
                  onChange={e => set('contactPerson', e.target.value)}
                  className={`w-full bg-slate-950/80 border ${errors.contactPerson ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                />
                {errors.contactPerson && <p className="text-xs text-rose-400 mt-1">{errors.contactPerson}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    City *
                  </label>
                  <input 
                    type="text"
                    value={form.city}
                    placeholder="e.g. Mumbai"
                    onChange={e => set('city', e.target.value)}
                    className={`w-full bg-slate-950/80 border ${errors.city ? 'border-rose-500' : 'border-slate-800'} focus:border-indigo-500 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors`}
                  />
                  {errors.city && <p className="text-xs text-rose-400 mt-1">{errors.city}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    State *
                  </label>
                  <select 
                    value={form.state}
                    onChange={e => set('state', e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl py-3 px-3 text-sm text-slate-100 outline-none transition-colors appearance-none cursor-pointer"
                  >
                    {STATES.map(s => <option key={s} value={s} className="bg-slate-900 text-slate-100">{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Business Type *
                </label>
                <select 
                  value={form.businessType}
                  onChange={e => set('businessType', e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl py-3 px-4 text-sm text-slate-100 outline-none transition-colors appearance-none cursor-pointer"
                >
                  {BUSINESS_TYPES.map(b => <option key={b} value={b} className="bg-slate-900 text-slate-100">{b}</option>)}
                </select>
              </div>

              {errors.submit && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                  {errors.submit}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-1/3 py-3.5 px-4 text-sm font-semibold text-slate-400 border border-slate-800 hover:text-white hover:bg-slate-800/50 rounded-xl transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-2/3 py-3.5 px-4 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:opacity-95 transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                  {!loading && <CheckCircle2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Bottom Security Info */}
          <div className="mt-6 pt-6 border-t border-slate-800/60 text-center">
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Data encrypted · Private enterprise storage
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/80 py-6 px-6 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} SUDARSHAN AI. All rights reserved.</p>
      </footer>
    </div>
  )
}