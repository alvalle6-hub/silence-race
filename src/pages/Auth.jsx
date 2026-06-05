import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { SPORTS, LEVELS } from '../lib/constants'

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    email: '', password: '', full_name: '', sport: '', level: '',
  })

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }))
    setError('')
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await signIn(form.email, form.password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    if (step === 1) { setStep(2); return }
    setLoading(true)
    setError('')
    try {
      await signUp(form.email, form.password, {
        full_name: form.full_name,
        sport: form.sport,
        level: form.level,
        avg_rating: 0,
        review_count: 0,
      })
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-slate-50">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 mb-4">
            <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" strokeWidth={1.8} strokeLinecap="round">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">The Silence Race</h1>
          <p className="text-slate-500 text-sm mt-1">Encuentra tu compañero de entrenamiento</p>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
          {[['login', 'Iniciar sesión'], ['register', 'Registrarse']].map(([m, label]) => (
            <button
              key={m}
              onClick={() => { setMode(m); setStep(1); setError('') }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" placeholder="tu@email.com" value={form.email} onChange={e => set('email', e.target.value)} required />
            </div>
            <div>
              <label className="label">Contraseña</label>
              <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} required />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Entrando…' : 'Iniciar sesión'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {step === 1 ? (
              <>
                <div>
                  <label className="label">Nombre completo</label>
                  <input className="input" placeholder="Tu nombre" value={form.full_name} onChange={e => set('full_name', e.target.value)} required />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input className="input" type="email" placeholder="tu@email.com" value={form.email} onChange={e => set('email', e.target.value)} required />
                </div>
                <div>
                  <label className="label">Contraseña</label>
                  <input className="input" type="password" placeholder="Mínimo 8 caracteres" value={form.password} onChange={e => set('password', e.target.value)} minLength={8} required />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button type="submit" className="btn-primary w-full">Continuar</button>
              </>
            ) : (
              <>
                <div>
                  <label className="label">Deporte principal *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {SPORTS.map(s => (
                      <button
                        key={s.value}
                        type="button"
                        disabled={s.disabled}
                        onClick={() => !s.disabled && set('sport', s.value)}
                        className={`relative flex items-center gap-2 p-3 rounded-xl border text-sm font-medium transition-all ${
                          s.disabled
                            ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                            : form.sport === s.value
                              ? 'border-brand-500 bg-brand-50 text-brand-600'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-lg">{s.emoji}</span>
                        <span className="flex-1 text-left">{s.label}</span>
                        {s.disabled && (
                          <span className="absolute bottom-1 right-2 text-[9px] text-slate-400 font-normal">próximamente</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Nivel *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {LEVELS.map(l => (
                      <button
                        key={l.value}
                        type="button"
                        onClick={() => set('level', l.value)}
                        className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                          form.level === l.value
                            ? 'border-brand-500 bg-brand-50 text-brand-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-ghost flex-1">Atrás</button>
                  <button type="submit" className="btn-primary flex-1" disabled={loading || !form.sport || !form.level}>
                    {loading ? 'Creando…' : 'Crear cuenta'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
