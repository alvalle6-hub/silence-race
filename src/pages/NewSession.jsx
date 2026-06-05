import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { parseActivityFile, parseGpxRoute } from '../lib/parseActivity'
import RouteMap from '../components/RouteMap'

const SPORTS = [
  { value: 'cycling', label: '🚴 Ciclismo' },
  { value: 'running', label: '🏃 Running' },
  { value: 'swimming', label: '🏊 Natación' },
  { value: 'triathlon', label: '🏅 Triatlón' },
]

export default function NewSession() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('manual') // 'manual' | 'gpx'
  const [routePoints, setRoutePoints] = useState(null)
  const [gpxParsed, setGpxParsed] = useState(null)
  const [parsingGpx, setParsingGpx] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    sport: 'cycling',
    title: '',
    location: '',
    date: today,
    time: '07:00',
    distance_km: '',
    avg_speed_kmh: '',
    elevation_m: '',
    description: '',
  })

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }))
    setError('')
  }

  async function handleGpxFile(file) {
    if (!file) return
    setParsingGpx(true)
    setError('')
    try {
      const text = await file.text()
      const parsed = await parseActivityFile(file)
      const points = parseGpxRoute(text)
      setRoutePoints(points)
      setGpxParsed(parsed)
      // Autorellenar campos con datos del GPX
      setForm(f => ({
        ...f,
        title: parsed.name || f.title,
        distance_km: parsed.distance_m ? (parsed.distance_m / 1000).toFixed(2) : f.distance_km,
        avg_speed_kmh: parsed.avg_speed_ms ? (parsed.avg_speed_ms * 3.6).toFixed(1) : f.avg_speed_kmh,
        elevation_m: parsed.elevation_gain_m ?? f.elevation_m,
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setParsingGpx(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.location) { setError('La ubicación es obligatoria.'); return }
    const sessionDate = new Date(`${form.date}T${form.time}`)
    if (sessionDate <= new Date()) { setError('La fecha y hora deben ser en el futuro.'); return }
    setLoading(true)
    try {
      const payload = {
        creator_id: user.id,
        sport: form.sport,
        level: 'intermediate', // temporal hasta implementar scoring
        title: form.title || null,
        location: form.location,
        date: form.date,
        time: form.time,
        max_participants: 10,
        description: form.description || null,
        session_type: mode,
        distance_km: form.distance_km ? parseFloat(form.distance_km) : null,
        avg_speed_kmh: form.avg_speed_kmh ? parseFloat(form.avg_speed_kmh) : null,
        elevation_m: form.elevation_m ? parseInt(form.elevation_m) : null,
        route_points: routePoints ?? null,
      }

      const { data, error: err } = await supabase
        .from('sessions').insert(payload).select().single()

      console.log('Insert result:', { data, err })

      if (err) throw err
      if (!data) throw new Error('La sesión no se creó correctamente. Revisa la consola.')

      await supabase.from('session_participants').insert({ session_id: data.id, user_id: user.id })
      navigate(`/sessions/${data.id}`)
    } catch (err) {
      console.error('Error al publicar:', err)
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 pt-8 pb-16">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 transition">
          <BackIcon />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Nueva sesión</h1>
          <p className="text-slate-500 text-sm">Publica un entrenamiento</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Deporte */}
        <div>
          <label className="label">Deporte *</label>
          <select
            className="input"
            value={form.sport}
            onChange={e => set('sport', e.target.value)}
          >
            {SPORTS.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Tipo de sesión */}
        <div>
          <label className="label">Tipo de sesión *</label>
          <div className="flex gap-2">
            <ModeBtn active={mode === 'manual'} onClick={() => { setMode('manual'); setRoutePoints(null); setGpxParsed(null) }}>
              ✏️ Manual
            </ModeBtn>
            <ModeBtn active={mode === 'gpx'} onClick={() => setMode('gpx')}>
              🗺️ Cargar ruta GPX
            </ModeBtn>
          </div>
        </div>

        {/* GPX Upload */}
        {mode === 'gpx' && (
          <div>
            <input ref={fileRef} type="file" accept=".gpx" className="hidden" onChange={e => handleGpxFile(e.target.files[0])} />
            {!routePoints ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={parsingGpx}
                className="w-full border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center gap-2 hover:border-brand-400 hover:bg-brand-50 transition"
              >
                {parsingGpx ? (
                  <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="text-2xl">📂</span>
                    <span className="text-slate-600 font-medium text-sm">Seleccionar archivo .gpx</span>
                    <span className="text-slate-400 text-xs">Exporta desde Garmin Connect</span>
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-3">
                <RouteMap points={routePoints} height={240} />
                <div className="flex items-center justify-between text-sm">
                  <div className="flex gap-4 text-slate-600">
                    {gpxParsed?.distance_m && <span>📏 {(gpxParsed.distance_m / 1000).toFixed(2)} km</span>}
                    {gpxParsed?.elevation_gain_m > 0 && <span>⛰️ +{gpxParsed.elevation_gain_m} m</span>}
                  </div>
                  <button type="button" onClick={() => { setRoutePoints(null); setGpxParsed(null) }} className="text-slate-400 hover:text-red-400 text-xs transition">
                    Cambiar ruta
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Datos del entrenamiento */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Distancia (km)</label>
            <input className="input" type="number" step="0.01" placeholder="50" value={form.distance_km} onChange={e => set('distance_km', e.target.value)} />
          </div>
          <div>
            <label className="label">Vel. media (km/h)</label>
            <input className="input" type="number" step="0.1" placeholder="28" value={form.avg_speed_kmh} onChange={e => set('avg_speed_kmh', e.target.value)} />
          </div>
          <div>
            <label className="label">Desnivel (m)</label>
            <input className="input" type="number" placeholder="500" value={form.elevation_m} onChange={e => set('elevation_m', e.target.value)} />
          </div>
        </div>

        {/* Título */}
        <div>
          <label className="label">Título (opcional)</label>
          <input
            className="input"
            placeholder="Ej. Vuelta a la sierra, Rodada matutina…"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            maxLength={80}
          />
        </div>

        {/* Ubicación */}
        <div>
          <label className="label">Punto de encuentro *</label>
          <input
            className="input"
            placeholder="Ej. Parking del Retiro, puerta de Alcalá…"
            value={form.location}
            onChange={e => set('location', e.target.value)}
            required
          />
        </div>

        {/* Fecha y hora */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Fecha *</label>
            <input className="input" type="date" min={today} value={form.date} onChange={e => set('date', e.target.value)} required />
          </div>
          <div>
            <label className="label">Hora *</label>
            <input className="input" type="time" value={form.time} onChange={e => set('time', e.target.value)} required />
          </div>
        </div>

        {/* Observaciones */}
        <div>
          <label className="label">
            Observaciones
            <span className="text-slate-400 font-normal ml-1">({form.description.length}/100)</span>
          </label>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="Ritmo tranquilo, lleva bidón, salida flexible…"
            value={form.description}
            onChange={e => set('description', e.target.value)}
            maxLength={100}
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? 'Publicando…' : 'Publicar sesión'}
        </button>
      </form>
    </div>
  )
}

function ModeBtn({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 py-3 rounded-xl border text-sm font-semibold transition-all ${
        active
          ? 'border-brand-500 bg-brand-50 text-brand-600'
          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
      }`}
    >
      {children}
    </button>
  )
}

function BackIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  )
}
