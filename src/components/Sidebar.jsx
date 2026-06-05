import { SPORTS, LEVELS } from '../lib/constants'

export default function Sidebar({ filter, setFilter }) {
  function toggle(key, value) {
    setFilter(f => ({ ...f, [key]: f[key] === value ? '' : value }))
  }

  return (
    <aside className="w-56 flex-shrink-0">
      <div className="card p-4 sticky top-24">
        {/* Deportes */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Deporte</p>
          <div className="space-y-1">
            {SPORTS.map(s => (
              <button
                key={s.value}
                onClick={() => !s.disabled && toggle('sport', s.value)}
                disabled={s.disabled}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
                  s.disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : filter.sport === s.value
                      ? 'bg-brand-50 text-brand-600 font-medium'
                      : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{s.label}</span>
                {s.disabled && <span className="ml-auto text-[9px] text-slate-300">pronto</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Nivel */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Nivel</p>
          <div className="space-y-1">
            {LEVELS.map(l => (
              <button
                key={l.value}
                onClick={() => toggle('level', l.value)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                  filter.level === l.value
                    ? 'bg-brand-50 text-brand-600 font-medium'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        {(filter.sport || filter.level) && (
          <button
            onClick={() => setFilter({ sport: '', level: '' })}
            className="w-full text-xs text-slate-400 hover:text-slate-600 transition text-center py-1"
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </aside>
  )
}
