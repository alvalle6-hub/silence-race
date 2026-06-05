import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SPORTS } from '../lib/constants'
import { Avatar } from '../components/SessionCard'
import { StarDisplay } from '../components/StarRating'

export default function AthleteProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).single(),
        supabase.from('reviews').select('*, profiles!reviewer_id(full_name)').eq('reviewee_id', id).order('created_at', { ascending: false }).limit(20),
      ])
      setProfile(p)
      setReviews(r ?? [])
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return <div className="max-w-lg mx-auto px-4 pt-16 text-center text-slate-400">Loading…</div>
  if (!profile) return <div className="max-w-lg mx-auto px-4 pt-16 text-center text-slate-400">Athlete not found.</div>

  const sport = SPORTS.find(s => s.value === profile.sport)

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-24">
      <button onClick={() => navigate(-1)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 transition mb-6">
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7" />
        </svg>
      </button>

      <div className="card p-5 mb-4">
        <div className="flex items-center gap-4">
          <Avatar name={profile.full_name} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-slate-100">{profile.full_name}</h1>
            <p className="text-slate-400 text-sm">{sport?.emoji} {sport?.label} · {profile.level}</p>
            <div className="mt-1">
              <StarDisplay value={profile.avg_rating ?? 0} count={profile.review_count ?? 0} />
            </div>
          </div>
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="card p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-4">Reviews</p>
          <div className="space-y-4">
            {reviews.map(r => (
              <div key={r.id} className="border-b border-white/5 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-amber-400 text-sm font-bold">{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span>
                  <span className="text-slate-500 text-xs">by {r.profiles?.full_name}</span>
                </div>
                {r.answers && Object.entries(r.answers).filter(([, v]) => v).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {Object.entries(r.answers).filter(([, v]) => v).map(([k]) => (
                      <span key={k} className="badge bg-brand-500/10 text-brand-300 border border-brand-500/15">
                        {k.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
