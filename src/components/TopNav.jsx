import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Avatar } from './SessionCard'
import Logo from './Logo'

export default function TopNav() {
  const { pathname } = useLocation()
  const { profile, signOut } = useAuth()

  const links = [
    { to: '/', label: 'Sesiones' },
    { to: '/new', label: 'Nueva sesión' },
  ]

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-200 h-16">
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between gap-8">
        <Link to="/" className="flex items-center">
          <Logo size="sm" />
        </Link>

        <nav className="flex items-center gap-1">
          {links.map(({ to, label }) => (
            <Link key={to} to={to} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              pathname === to ? 'bg-brand-50 text-brand-600' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/profile" className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-slate-50 transition">
            <Avatar name={profile?.full_name ?? ''} size="sm" />
            <span className="text-sm font-medium text-slate-700">{profile?.full_name ?? 'Perfil'}</span>
          </Link>
          <button onClick={signOut} className="text-sm text-slate-400 hover:text-red-400 transition px-2 py-1">
            Salir
          </button>
        </div>
      </div>
    </header>
  )
}
