export default function StarRating({ value, onChange, size = 28 }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          onClick={() => onChange?.(star)}
          className="transition-transform active:scale-90"
        >
          <svg width={size} height={size} viewBox="0 0 24 24" fill={star <= value ? '#fbbf24' : 'none'} stroke={star <= value ? '#fbbf24' : '#475569'} strokeWidth={1.5}>
            <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </div>
  )
}

export function StarDisplay({ value, count }) {
  return (
    <span className="flex items-center gap-1 text-amber-400 font-semibold">
      <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor">
        <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
      </svg>
      {value > 0 ? value.toFixed(1) : '—'}
      {count != null && <span className="text-slate-500 font-normal text-xs">({count})</span>}
    </span>
  )
}
