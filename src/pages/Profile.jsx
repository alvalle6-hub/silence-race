import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { SPORTS, LEVELS } from '../lib/constants'
import { Avatar } from '../components/SessionCard'
import { StarDisplay } from '../components/StarRating'
import ActivityUpload from '../components/ActivityUpload'
import ActivityCard from '../components/ActivityCard'

const TABS = ['Sesiones', 'Actividades']

export default function Profile() {
  const { user, profile, loading, signOut, updateProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({})
  const [activities, setActivities] = useState([])
  const [completedSessions, setCompletedSessions] = useState([])
  const [loadingActs, setLoadingActs] = useState(true)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [tab, setTab] = useState('Sesiones')

  useEffect(() => {
    if (user) {
      loadActivities()
      loadCompletedSessions()
    }
  }, [user])

  async function loadActivities() {
    setLoadingActs(true)
    try {
      const { data } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(30)
      setActivities(data ?? [])
    } catch {
      setActivities([])
    } finally {
      setLoadingActs(false)
    }
  }

  async function loadCompletedSessions() {
    setLoadingSessions(true)
    try {
      const { data } = await supabase
        .from('session_participants')
        .select('completed_at, sessions(id, title, sport, location, date, time, distance_km, avg_speed_kmh, elevation_m)')
        .eq('user_id', user.id)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
      setCompletedSessions(data ?? [])
    } catch {
      setCompletedSessions([])
    } finally {
      setLoadingSessions(false)
    }
  }

  async function deleteActivity(id) {
    await supabase.from('activities').delete().eq('id', id)
    setActivities(a => a.filter(x => x.id !== id))
  }

  function startEdit() {
    setForm({ full_name: profile?.full_name, sport: profile?.sport, level: profile?.level, is_public: profile?.is_public ?? true })
    setEditing(true)
  }

  async function saveEdit() {
    setSaving(true)
    try {
      await updateProfile(form)
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="max-w-5xl mx-auto px-6 pt-16 text-center animate-pulse">
      <div className="w-20 h-20 rounded-full bg-slate-200 mx-auto mb-4" />
      <div className="h-5 bg-slate-200 rounded w-40 mx-auto mb-2" />
      <div className="h-4 bg-slate-100 rounded w-28 mx-auto" />
    </div>
  )

  if (!profile) return (
    <div className="max-w-5xl mx-auto px-6 pt-16 text-center">
      <p className="text-4xl mb-3">⚠️</p>
      <p className="text-slate-700 font-semibold mb-1">Perfil no encontrado</p>
      <p className="text-slate-400 text-sm mb-6">Tu cuenta existe pero no tiene perfil creado.</p>
      <button onClick={signOut} className="btn-ghost">Cerrar sesión</button>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-6 pt-8 pb-16">
      <div className="flex gap-8">

        {/* Columna izquierda — info del perfil */}
        <div className="w-72 flex-shrink-0">
          <div className="card p-5 mb-4">
            {!editing ? (
              <>
                <div className="flex flex-col items-center text-center mb-5">
                  <Avatar name={profile.full_name} size="lg" />
                  <h2 className="text-lg font-bold text-slate-900 mt-3">{profile.full_name}</h2>
                  <p className="text-slate-400 text-sm">{user.email}</p>
                  <div className="mt-2">
                    <StarDisplay value={profile.avg_rating ?? 0} count={profile.review_count ?? 0} />
                  </div>
                  <span className={`mt-2 text-xs px-2 py-0.5 rounded-full border ${
                    profile.is_public !== false
                      ? 'bg-green-50 text-green-600 border-green-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {profile.is_public !== false ? 'Perfil público' : 'Perfil privado'}
                  </span>
                </div>

                <div className="space-y-2 mb-5">
                  <StatRow label="Deporte" value={SPORTS.find(s => s.value === profile.sport)?.label ?? '—'} />
                  <StatRow label="Nivel" value={LEVELS.find(l => l.value === profile.level)?.label ?? '—'} />
                  <StatRow label="Sesiones" value={completedSessions.length} />
                  <StatRow label="Actividades" value={activities.length} />
                </div>

                <button onClick={startEdit} className="btn-ghost w-full text-sm">Editar perfil</button>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label">Nombre</label>
                  <input className="input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Deporte principal</label>
                  <div className="grid grid-cols-2 gap-2">
                    {SPORTS.filter(s => !s.disabled).map(s => (
                      <button key={s.value} type="button" onClick={() => setForm(f => ({ ...f, sport: s.value }))}
                        className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                          form.sport === s.value ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600'
                        }`}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Nivel</label>
                  <div className="grid grid-cols-2 gap-2">
                    {LEVELS.map(l => (
                      <button key={l.value} type="button" onClick={() => setForm(f => ({ ...f, level: l.value }))}
                        className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                          form.level === l.value ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600'
                        }`}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Visibilidad</label>
                  <div className="flex gap-2">
                    {[{ v: true, l: 'Público' }, { v: false, l: 'Privado' }].map(({ v, l }) => (
                      <button key={l} type="button" onClick={() => setForm(f => ({ ...f, is_public: v }))}
                        className={`flex-1 p-2 rounded-lg border text-xs font-medium transition-all ${
                          form.is_public === v ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600'
                        }`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={() => setEditing(false)} className="btn-ghost flex-1 text-sm">Cancelar</button>
                  <button onClick={saveEdit} className="btn-primary flex-1 text-sm" disabled={saving}>
                    {saving ? 'Guardando…' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button onClick={signOut} className="w-full py-2 text-sm text-red-400 hover:text-red-600 transition">
            Cerrar sesión
          </button>
        </div>

        {/* Columna derecha — historiales */}
        <div className="flex-1 min-w-0">
          {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-slate-200">
            {TABS.map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px ${
                  tab === t
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Historial de sesiones */}
          {tab === 'Sesiones' && (
            <div className="space-y-3">
              {loadingSessions ? (
                [1, 2].map(i => <div key={i} className="card h-20 animate-pulse" />)
              ) : completedSessions.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-slate-400 text-sm">Aún no tienes sesiones completadas.</p>
                  <p className="text-slate-300 text-xs mt-1">Únete a una sesión y márcala como realizada.</p>
                </div>
              ) : (
                completedSessions.map((p, i) => {
                  const s = p.sessions
                  const sport = SPORTS.find(x => x.value === s?.sport)
                  return (
                    <Link key={i} to={`/sessions/${s?.id}`} className="card p-4 block hover:shadow-md transition-all">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">{s?.title || `Sesión de ${sport?.label}`}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{s?.location}</p>
                        </div>
                        <p className="text-xs text-slate-400">
                          {new Date(s?.date + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                      {(s?.distance_km || s?.elevation_m) && (
                        <div className="flex gap-3 mt-2 text-xs text-slate-500">
                          {s?.distance_km && <span>📏 {s.distance_km} km</span>}
                          {s?.elevation_m && <span>⛰️ +{s.elevation_m} m</span>}
                        </div>
                      )}
                    </Link>
                  )
                })
              )}
            </div>
          )}

          {/* Historial de actividades */}
          {tab === 'Actividades' && (
            <div className="space-y-4">
              <ActivityUpload onUploaded={loadActivities} />
              <div className="space-y-3">
                {loadingActs ? (
                  [1, 2].map(i => <div key={i} className="card h-24 animate-pulse" />)
                ) : activities.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-slate-400 text-sm">Aún no tienes actividades. ¡Sube tu primer entreno!</p>
                  </div>
                ) : (
                  activities.map(a => (
                    <ActivityCard key={a.id} activity={a} onDelete={deleteActivity} />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-sm font-medium text-slate-700">{value}</span>
    </div>
  )
}
