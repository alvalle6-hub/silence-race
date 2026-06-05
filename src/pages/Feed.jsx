import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import SessionCard from '../components/SessionCard'
import Sidebar from '../components/Sidebar'

export default function Feed() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState([])
  const [joinedIds, setJoinedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ sport: '', level: '' })

  useEffect(() => { loadSessions() }, [filter])

  async function loadSessions() {
    setLoading(true)
    let query = supabase
      .from('sessions')
      .select('*, profiles!sessions_creator_id_fkey(full_name, avg_rating), session_participants(count)')
      .gte('date', new Date().toISOString().split('T')[0])
      .order('date', { ascending: true })
      .order('time', { ascending: true })

    if (filter.sport) query = query.eq('sport', filter.sport)
    if (filter.level) query = query.eq('level', filter.level)

    const { data } = await query
    const now = new Date()
    const future = (data ?? []).filter(s => new Date(`${s.date}T${s.time}`) > now)
    setSessions(future)

    if (user) {
      const { data: joined } = await supabase
        .from('session_participants').select('session_id').eq('user_id', user.id)
      setJoinedIds(new Set((joined ?? []).map(r => r.session_id)))
    }
    setLoading(false)
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex gap-8">

        {/* Sidebar */}
        <Sidebar filter={filter} setFilter={setFilter} />

        {/* Contenido principal */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Sesiones de entrenamiento</h1>
              <p className="text-slate-500 text-sm mt-0.5">
                {loading ? '…' : `${sessions.length} sesión${sessions.length !== 1 ? 'es' : ''} disponible${sessions.length !== 1 ? 's' : ''}`}
              </p>
            </div>
            <Link to="/new" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 transition">
              + Nueva sesión
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="card p-4 h-36 animate-pulse">
                  <div className="flex gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-100 rounded w-2/3" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                  <div className="h-3 bg-slate-100 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-5xl mb-4">🏁</p>
              <p className="text-slate-700 font-semibold text-lg">No hay sesiones disponibles</p>
              <p className="text-slate-400 text-sm mt-1 mb-6">¡Sé el primero en crear una!</p>
              <Link to="/new" className="btn-primary">Crear sesión</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {sessions.map(session => (
                <SessionCard
                  key={session.id}
                  session={{
                    ...session,
                    participant_count: session.session_participants?.[0]?.count ?? 0,
                  }}
                  joined={joinedIds.has(session.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
