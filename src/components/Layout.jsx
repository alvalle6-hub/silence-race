import TopNav from './TopNav'
import { useAuth } from '../hooks/useAuth'

export default function Layout({ children }) {
  const { user } = useAuth()

  if (!user) return <>{children}</>

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav />
      <main className="pt-16">
        {children}
      </main>
    </div>
  )
}
