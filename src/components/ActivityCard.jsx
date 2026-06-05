import { SPORTS, SPORT_COLORS } from '../lib/constants'
import { fmtDistance, fmtDuration, fmtPace } from '../lib/parseActivity'

export default function ActivityCard({ activity, onDelete }) {
  const sport = SPORTS.find(s => s.value === activity.sport)
  const date = new Date(activity.date)

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-lg flex-shrink-0">
            {sport?.emoji ?? '🏃'}
          </div>
          <div>
            <p className="font-semibold text-slate-900 text-sm">
              {activity.name || sport?.label || activity.sport}
            </p>
            <p className="text-xs text-slate-400">
              {date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge border ${SPORT_COLORS[activity.sport] ?? 'bg-slate-100 text-slate-500 border-slate-200'}`}>
            {sport?.label ?? activity.sport}
          </span>
          {onDelete && (
            <button onClick={() => onDelete(activity.id)} className="text-slate-300 hover:text-red-400 transition p-1">
              <TrashIcon />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Distancia" value={fmtDistance(activity.distance_m)} />
        <Stat label="Tiempo"    value={fmtDuration(activity.duration_s)} />
        <Stat label={activity.sport === 'cycling' || activity.sport === 'triathlon' ? 'Velocidad' : 'Ritmo'} value={fmtPace(activity.avg_speed_ms, activity.sport)} />
      </div>

      {activity.elevation_gain_m > 0 && (
        <p className="text-xs text-slate-400 mt-2">↑ {activity.elevation_gain_m} m desnivel</p>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-slate-50 rounded-lg p-2 text-center">
      <p className="text-[10px] text-slate-400 mb-0.5">{label}</p>
      <p className="text-xs font-semibold text-slate-700">{value}</p>
    </div>
  )
}

function TrashIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6M9 6V4h6v2" />
    </svg>
  )
}
