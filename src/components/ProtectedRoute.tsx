import type { ReactNode } from 'react'
import { createSearchParams, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="loading">読み込み中...</div>
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}${location.hash}`
    const search = createSearchParams({ returnTo }).toString()
    return <Navigate to={`/login?${search}`} replace />
  }

  return <>{children}</>
}
