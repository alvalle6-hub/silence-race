import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { parseActivityFile, fmtDistance, fmtDuration, fmtPace } from '../lib/parseActivity'
import { SPORTS } from '../lib/constants'

export default function ActivityUpload({ onUploaded }) {
  const { user } = useAuth()
  const inputRef = useRef()
  const [state, setState] = useState('idle')
  const [parsed, setParsed] = useState(null)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)

  async function handleFile(file) {
    if (!file) return
    setState('parsing')
    setError('')
    try {
      const data = await parseActivityFile(file)
      setParsed(data)
      setState('preview')
    } catch (err) {
      setError(err.message)
      setState('error')
    }
  }

  async function handleSave() {
    setState('saving')
    try {
      const { error: err } = await supabase.from('activities').insert({
        user_id: user.id,
        ...parsed,
        date: parsed.date.toISOString(),
      })
      if (err) throw err
      setState('done')
      setParsed(null)
      onUploaded?.()
      setTimeout(() => setState('idle'), 2000)
    } catch (err) {
      setError(err.message)
      setState('error')
    }
  }

  function reset() {
    setState('idle')
    setParsed(null)
    setError('')
  }

  const sport = SPORTS.find(s => s.value === parsed?.sport)

  if (state === 'done') return (
    <div className="card p-5 text-center">
      <p className="text-3xl mb-2">✅</p>
      <p className="text-slate-700 font-semibold">¡Actividad guardada!</p>
    </div>
  )

  if (state === 'preview' && parsed) return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{sport?.emoji ?? '🏃'}</span>
        <div>
          <p className="font-bold text-slate-900">{parsed.name || sport?.label || parsed.sport}</p>
          <p className="text-xs text-slate-400">{parsed.date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Distancia"  value={fmtDistance(parsed.distance_m)} />
        <Stat label="Tiempo"     value={fmtDuration(parsed.duration_s)} />
        <Stat label="Ritmo/Vel." value={fmtPace(parsed.avg_speed_ms, parsed.sport)} />
        <Stat label="Desnivel"   value={parsed.elevation_gain_m != null ? `+${parsed.elevation_gain_m} m` : '—'} />
      </div>
      <div className="flex gap-3 pt-1">
        <button onClick={reset} className="btn-ghost flex-1">Cancelar</button>
        <button onClick={handleSave} className="btn-primary flex-1" disabled={state === 'saving'}>
          {state === 'saving' ? 'Guardando…' : 'Guardar actividad'}
        </button>
      </div>
    </div>
  )

  return (
    <div
      className={`card border-dashed p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${
        dragOver ? 'border-brand-400 bg-brand-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
      }`}
      onClick={() => inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}
    >
      <input ref={inputRef} type="file" accept=".fit,.gpx" className="hidden" onChange={e => handleFile(e.target.files[0])} />

      {state === 'parsing' ? (
        <>
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Leyendo archivo…</p>
        </>
      ) : (
        <>
          <div className="w-12 h-12 rounded-full bg-brand-50 border border-brand-100 flex items-center justify-center">
            <UploadIcon />
          </div>
          <div className="text-center">
            <p className="text-slate-700 font-semibold">Sube tu actividad</p>
            <p className="text-slate-400 text-sm mt-0.5">Arrastra o toca · .fit o .gpx</p>
          </div>
          {state === 'error' && <p className="text-red-500 text-sm text-center">{error}</p>}
        </>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className="font-semibold text-slate-800 text-sm">{value}</p>
    </div>
  )
}

function UploadIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  )
}
