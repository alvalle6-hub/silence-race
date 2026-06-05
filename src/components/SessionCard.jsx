import { Link } from 'react-router-dom'
import { SPORTS } from '../lib/constants'

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  if (d.toDateString() === today.toDateString()) return 'Hoy'
  if (d.toDateString() === tomorrow.toDateString()) return 'Mañana'
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
}

function formatTime(timeStr) {
  const [h, m] = timeStr.split(':')
  return `${h}:${m}`
}

export default function SessionCard({ session, joined }) {
  const sport = SPORTS.find(s => s.value === session.sport)
  const spots = session.max_participants - (session.participant_count ?? 0)

  return (
    <Link to={`/sessions/${session.id}`} className="card block p-4 hover:shadow-md transition-all active:scale-[0.99] group">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 truncate text-sm">
              {session.title || `Sesión de ${sport?.label}`}
            </h3>
            <p className="text-xs text-slate-400 truncate mt-0.5">{session.location}</p>
          </div>
        </div>
        {joined && (
          <span className="text-xs text-brand-500 font-medium flex-shrink-0">Unido</span>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <span>{formatDate(session.date)} · {formatTime(session.time)}</span>
        </div>
        <span className={spots <= 1 ? 'text-red-400' : 'text-slate-400'}>
          {spots} plaza{spots !== 1 ? 's' : ''}
        </span>
      </div>

      {session.profiles && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
          <Avatar name={session.profiles.full_name} size="sm" />
          <span className="text-xs text-slate-400">{session.profiles.full_name}</span>
          {session.profiles.avg_rating > 0 && (
            <span className="text-xs text-amber-500 ml-auto">★ {session.profiles.avg_rating.toFixed(1)}</span>
          )}
        </div>
      )}
    </Link>
  )
}

export function Avatar({ name = '', size = 'md' }) {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  const sizes = { sm: 'w-6 h-6 text-[10px]', md: 'w-9 h-9 text-sm', lg: 'w-14 h-14 text-xl' }
  const colors = ['bg-slate-400', 'bg-slate-500', 'bg-slate-600', 'bg-slate-700', 'bg-slate-800']
  const color = colors[(name.charCodeAt(0) || 0) % colors.length]
  return (
    <div className={`${sizes[size]} ${color} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0`}>
      {initials || '?'}
    </div>
  )
}
