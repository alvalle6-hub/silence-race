import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { SPORTS, LEVELS, SPORT_COLORS, LEVEL_COLORS, REVIEW_QUESTIONS } from '../lib/constants'
import { Avatar } from '../components/SessionCard'
import StarRating, { StarDisplay } from '../components/StarRating'
import RouteMap from '../components/RouteMap'

function formatDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'long', month: 'long', day: 'numeric' })
}
function formatTime(t) {
  const [h, m] = t.split(':')
  return `${h}:${m}`
}

export default function SessionDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [session, setSession] = useState(null)
  const [participants, setParticipants] = useState([])
  const [joined, setJoined] = useState(false)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [showReview, setShowReview] = useState(null)
  const [review, setReview] = useState({ stars: 0, answers: {} })
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewedIds, setReviewedIds] = useState(new Set())
  const [showDelete, setShowDelete] = useState(false)
  const [deleteReason, setDeleteReason] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [completedAt, setCompletedAt] = useState(null)
  const [markingDone, setMarkingDone] = useState(false)

  useEffect(() => { load() }, [id])

  async function load() {
    const { data: s, error: sErr } = await supabase
      .from('sessions')
      .select('*, profiles!sessions_creator_id_fkey(id, full_name, avg_rating, review_count, sport, level)')
      .eq('id', id)
      .single()
    console.log('SessionDetail load:', { s, sErr, id })
    setSession(s)

    const { data: parts } = await supabase
      .from('session_participants')
      .select('user_id, profiles!session_participants_user_id_fkey(id, full_name, avg_rating, review_count, sport, level)')
      .eq('session_id', id)
    setParticipants(parts ?? [])

    if (user) {
      const myParticipation = parts?.find(p => p.user_id === user.id)
      setJoined(!!myParticipation)
      setCompletedAt(myParticipation?.completed_at ?? null)
      const { data: reviews } = await supabase
        .from('reviews')
        .select('reviewee_id')
        .eq('reviewer_id', user.id)
        .eq('session_id', id)
      setReviewedIds(new Set((reviews ?? []).map(r => r.reviewee_id)))
    }
    setLoading(false)
  }

  async function handleJoin() {
    setJoining(true)
    if (joined) {
      await supabase.from('session_participants').delete().eq('session_id', id).eq('user_id', user.id)
      setJoined(false)
      setParticipants(p => p.filter(x => x.user_id !== user.id))
    } else {
      await supabase.from('session_participants').insert({ session_id: id, user_id: user.id })
      setJoined(true)
      const { data: p } = await supabase.from('profiles').select('id, full_name, avg_rating, review_count, sport, level').eq('id', user.id).single()
      setParticipants(prev => [...prev, { user_id: user.id, profiles: p }])
    }
    setJoining(false)
  }

  async function handleMarkDone() {
    setMarkingDone(true)
    const now = new Date().toISOString()
    await supabase
      .from('session_participants')
      .update({ completed_at: now })
      .eq('session_id', id)
      .eq('user_id', user.id)
    setCompletedAt(now)
    setMarkingDone(false)
  }

  function openEdit() {
    setEditForm({
      title: session.title || '',
      location: session.location,
      date: session.date,
      time: session.time.slice(0, 5),
      description: session.description || '',
      distance_km: session.distance_km || '',
      avg_speed_kmh: session.avg_speed_kmh || '',
      elevation_m: session.elevation_m || '',
    })
    setShowEdit(true)
  }

  async function handleSave() {
    setSaving(true)
    const sessionDate = new Date(`${editForm.date}T${editForm.time}`)
    if (sessionDate <= new Date()) { setSaving(false); return }
    const { data: updated } = await supabase
      .from('sessions')
      .update({
        title: editForm.title || null,
        location: editForm.location,
        date: editForm.date,
        time: editForm.time,
        description: editForm.description || null,
        distance_km: editForm.distance_km ? parseFloat(editForm.distance_km) : null,
        avg_speed_kmh: editForm.avg_speed_kmh ? parseFloat(editForm.avg_speed_kmh) : null,
        elevation_m: editForm.elevation_m ? parseInt(editForm.elevation_m) : null,
      })
      .eq('id', id)
      .select()
      .single()
    setSession(s => ({ ...s, ...updated }))
    setShowEdit(false)
    setSaving(false)
  }

  async function handleDelete() {
    if (!deleteReason.trim()) return
    setDeleting(true)
    await supabase.from('sessions').delete().eq('id', id)
    navigate('/')
  }

  async function submitReview(e) {
    e.preventDefault()
    if (review.stars === 0) return
    setSubmittingReview(true)
    try {
      await supabase.from('reviews').insert({
        reviewer_id: user.id,
        reviewee_id: showReview,
        session_id: id,
        stars: review.stars,
        answers: review.answers,
      })
      const { data: existing } = await supabase.from('reviews').select('stars').eq('reviewee_id', showReview)
      const avg = existing.reduce((s, r) => s + r.stars, 0) / existing.length
      await supabase.from('profiles').update({
        avg_rating: Math.round(avg * 10) / 10,
        review_count: existing.length,
      }).eq('id', showReview)

      setReviewedIds(prev => new Set([...prev, showReview]))
      setShowReview(null)
      setReview({ stars: 0, answers: {} })
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-24 space-y-4">
      <div className="h-8 bg-slate-100 rounded animate-pulse w-3/4" />
      <div className="h-48 bg-slate-100 rounded-2xl animate-pulse" />
    </div>
  )

  if (!session) return (
    <div className="max-w-lg mx-auto px-4 pt-16 text-center">
      <p className="text-slate-500">Sesión no encontrada.</p>
      <Link to="/" className="text-brand-500 mt-2 inline-block">← Volver al inicio</Link>
    </div>
  )

  const sport = SPORTS.find(s => s.value === session.sport)
  const isMine = session.creator_id === user?.id
  const isFull = participants.length >= session.max_participants
  const sessionDateTime = new Date(session.date + 'T' + session.time)
  const isPast = sessionDateTime < new Date()
  const deadline = new Date(sessionDateTime.getTime() + 15 * 24 * 60 * 60 * 1000)
  const withinWindow = isPast && new Date() < deadline
  const canMarkDone = joined && isPast && withinWindow && !completedAt
  const reviewWindowOpen = completedAt && new Date() < new Date(new Date(completedAt).getTime() + 24 * 60 * 60 * 1000)

  return (
    <div className="max-w-3xl mx-auto px-6 pt-8 pb-16">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 transition">
          <BackIcon />
        </button>
        <div className="flex gap-2">
          <span className={`badge border ${SPORT_COLORS[session.sport]}`}>{sport?.label}</span>
          <span className={`badge border ${LEVEL_COLORS[session.level]}`}>{LEVELS.find(l => l.value === session.level)?.label ?? session.level}</span>
        </div>
      </div>

      {/* Tarjeta principal */}
      <div className="card p-5 mb-4">
        <h1 className="text-xl font-bold text-slate-900 mb-4">
          {session.title || `Sesión de ${sport?.label}`}
        </h1>

        {/* Mapa de ruta */}
        {session.route_points?.length > 0 && (
          <div className="mb-4">
            <RouteMap points={session.route_points} height={240} />
          </div>
        )}

        {/* Stats de ciclismo */}
        {(session.distance_km || session.avg_speed_kmh || session.elevation_m) && (
          <div className="grid grid-cols-3 gap-2 mb-4">
            {session.distance_km && <StatChip label="Distancia" value={`${session.distance_km} km`} />}
            {session.avg_speed_kmh && <StatChip label="Vel. media" value={`${session.avg_speed_kmh} km/h`} />}
            {session.elevation_m && <StatChip label="Desnivel" value={`+${session.elevation_m} m`} />}
          </div>
        )}

        <div className="space-y-3 text-sm">
          <InfoRow icon="📍" label={session.location} />
          <InfoRow icon="📅" label={formatDate(session.date)} />
          <InfoRow icon="🕐" label={formatTime(session.time)} />
          <InfoRow icon="👥" label={`${participants.length} / ${session.max_participants} participantes`} />
        </div>
        {session.description && (
          <p className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
            {session.description}
          </p>
        )}
      </div>

      {/* Organizador */}
      <div className="card p-4 mb-4">
        <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-3">Organizador</p>
        <Link to={`/athletes/${session.creator_id}`} className="flex items-center gap-3 hover:opacity-80 transition">
          <Avatar name={session.profiles?.full_name} size="md" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900">{session.profiles?.full_name}</p>
            <p className="text-xs text-slate-400 capitalize">{session.profiles?.sport} · {session.profiles?.level}</p>
          </div>
          <StarDisplay value={session.profiles?.avg_rating ?? 0} count={session.profiles?.review_count} />
        </Link>
      </div>

      {/* Participantes */}
      {participants.length > 0 && (
        <div className="card p-4 mb-6">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-3">Participantes</p>
          <div className="space-y-3">
            {participants.map(p => (
              <div key={p.user_id} className="flex items-center gap-3">
                <Avatar name={p.profiles?.full_name} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">{p.profiles?.full_name}</p>
                  <p className="text-xs text-slate-400 capitalize">{p.profiles?.level}</p>
                </div>
                <StarDisplay value={p.profiles?.avg_rating ?? 0} />
                {completedAt && reviewWindowOpen && p.user_id !== user?.id && !reviewedIds.has(p.user_id) && (
                  <button
                    onClick={() => setShowReview(p.user_id)}
                    className="text-xs bg-slate-100 text-slate-600 border border-slate-200 px-2 py-1 rounded-lg hover:bg-slate-200 transition"
                  >
                    Valorar
                  </button>
                )}
                {completedAt && p.user_id !== user?.id && reviewedIds.has(p.user_id) && (
                  <span className="text-xs text-green-500">✓ Valorado</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unirse / Salir */}
      {!isMine && user && !isPast && (
        <button
          onClick={handleJoin}
          disabled={joining || (!joined && isFull)}
          className={joined ? 'btn-ghost w-full' : 'btn-primary w-full'}
        >
          {joining ? '…' : joined ? 'Abandonar sesión' : isFull ? 'Sesión completa' : 'Unirse a la sesión'}
        </button>
      )}

      {/* Marcar como realizada */}
      {canMarkDone && (
        <button
          onClick={handleMarkDone}
          disabled={markingDone}
          className="btn-primary w-full"
        >
          {markingDone ? '…' : '✓ Marcar como realizada'}
        </button>
      )}

      {/* Realizada — ventana de valoración abierta */}
      {completedAt && reviewWindowOpen && (
        <div className="card p-4 border-green-200 bg-green-50">
          <p className="text-sm font-semibold text-green-700 mb-1">¡Sesión completada!</p>
          <p className="text-xs text-green-600">Tienes 24h para valorar a tus compañeros.</p>
        </div>
      )}

      {/* Realizada — ventana cerrada */}
      {completedAt && !reviewWindowOpen && (
        <p className="text-center text-slate-400 text-sm">Sesión completada. Gracias por entrenar.</p>
      )}

      {/* Pasada sin completar y fuera de ventana */}
      {isPast && !joined && !withinWindow && (
        <p className="text-center text-slate-400 text-sm">Esta sesión ya ha tenido lugar.</p>
      )}

      {isMine && !isPast && (
        <div className="flex gap-3 mt-3">
          <button onClick={openEdit} className="btn-ghost flex-1">Editar sesión</button>
          <button onClick={() => setShowDelete(true)} className="flex-1 py-2.5 text-sm font-medium text-red-400 hover:text-red-600 transition">
            Borrar sesión
          </button>
        </div>
      )}

      {/* Modal editar sesión */}
      {showEdit && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Editar sesión</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Título</label>
                <input className="input" value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} placeholder="Título de la sesión" maxLength={80} />
              </div>
              <div>
                <label className="label">Punto de encuentro *</label>
                <input className="input" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Fecha *</label>
                  <input className="input" type="date" value={editForm.date} onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Hora *</label>
                  <input className="input" type="time" value={editForm.time} onChange={e => setEditForm(f => ({ ...f, time: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Distancia (km)</label>
                  <input className="input" type="number" step="0.01" value={editForm.distance_km} onChange={e => setEditForm(f => ({ ...f, distance_km: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Vel. (km/h)</label>
                  <input className="input" type="number" step="0.1" value={editForm.avg_speed_kmh} onChange={e => setEditForm(f => ({ ...f, avg_speed_kmh: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Desnivel (m)</label>
                  <input className="input" type="number" value={editForm.elevation_m} onChange={e => setEditForm(f => ({ ...f, elevation_m: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Observaciones ({(editForm.description || '').length}/100)</label>
                <textarea className="input resize-none" rows={2} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} maxLength={100} />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowEdit(false)} className="btn-ghost flex-1">Cancelar</button>
                <button onClick={handleSave} disabled={saving || !editForm.location} className="btn-primary flex-1">
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal borrar sesión */}
      {showDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && setShowDelete(false)}>
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Borrar sesión</h2>
            <p className="text-slate-500 text-sm mb-5">Los participantes serán notificados. Indica el motivo.</p>
            <div className="space-y-4">
              <div>
                <label className="label">Motivo *</label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  placeholder="Ej. Lluvia, lesión, cambio de planes…"
                  value={deleteReason}
                  onChange={e => setDeleteReason(e.target.value)}
                  maxLength={200}
                  autoFocus
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowDelete(false)} className="btn-ghost flex-1">Cancelar</button>
                <button
                  onClick={handleDelete}
                  disabled={!deleteReason.trim() || deleting}
                  className="flex-1 py-2.5 px-5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {deleting ? 'Borrando…' : 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de valoración */}
      {showReview && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={e => e.target === e.currentTarget && setShowReview(null)}>
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Dejar una valoración</h2>
            <p className="text-slate-500 text-sm mb-5">Valora a tu compañero de entrenamiento</p>
            <form onSubmit={submitReview} className="space-y-5">
              <div>
                <p className="label">Valoración general</p>
                <StarRating value={review.stars} onChange={s => setReview(r => ({ ...r, stars: s }))} />
              </div>
              <div className="space-y-3">
                {REVIEW_QUESTIONS.map(q => (
                  <label key={q.key} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!review.answers[q.key]}
                      onChange={e => setReview(r => ({ ...r, answers: { ...r.answers, [q.key]: e.target.checked } }))}
                      className="w-4 h-4 accent-brand-500"
                    />
                    <span className="text-sm text-slate-700">{q.label}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowReview(null)} className="btn-ghost flex-1">Cancelar</button>
                <button type="submit" className="btn-primary flex-1" disabled={submittingReview || review.stars === 0}>
                  {submittingReview ? 'Guardando…' : 'Enviar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function StatChip({ label, value }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-center">
      <p className="text-[10px] text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-slate-800">{value}</p>
    </div>
  )
}

function InfoRow({ icon, label }) {
  return (
    <div className="flex items-center gap-3 text-slate-700">
      <span className="text-base w-5 text-center">{icon}</span>
      <span>{label}</span>
    </div>
  )
}

function BackIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  )
}
