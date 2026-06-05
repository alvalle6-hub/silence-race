export const SPORTS = [
  { value: 'swimming',  label: 'Natación',   emoji: '🏊' },
  { value: 'cycling',   label: 'Ciclismo',   emoji: '🚴' },
  { value: 'running',   label: 'Carrera a pie', emoji: '🏃' },
  { value: 'triathlon', label: 'Triatlón',   emoji: '🏅' },
  { value: 'climbing',  label: 'Escalada',   emoji: '🧗', disabled: true },
]

export const LEVELS = [
  { value: 'beginner',     label: 'Principiante' },
  { value: 'intermediate', label: 'Intermedio' },
  { value: 'advanced',     label: 'Avanzado' },
  { value: 'elite',        label: 'Élite' },
]

export const SPORT_COLORS = {
  swimming:  'bg-slate-100 text-slate-600 border-slate-200',
  cycling:   'bg-slate-100 text-slate-600 border-slate-200',
  running:   'bg-slate-100 text-slate-600 border-slate-200',
  triathlon: 'bg-slate-100 text-slate-600 border-slate-200',
  climbing:  'bg-slate-100 text-slate-600 border-slate-200',
}

export const LEVEL_COLORS = {
  beginner:     'bg-slate-100 text-slate-500 border-slate-200',
  intermediate: 'bg-slate-100 text-slate-500 border-slate-200',
  advanced:     'bg-slate-100 text-slate-500 border-slate-200',
  elite:        'bg-slate-100 text-slate-500 border-slate-200',
}

export const REVIEW_QUESTIONS = [
  { key: 'on_time',           label: 'Llegó a tiempo' },
  { key: 'good_vibe',         label: 'Buena actitud y energía' },
  { key: 'right_level',       label: 'Nivel adecuado' },
  { key: 'would_train_again', label: 'Volvería a entrenar con él/ella' },
]
