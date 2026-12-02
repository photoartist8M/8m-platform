import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import './billingPages.css'

type UserExhibition = {
  id: string
  title: string
  is_public: boolean
  created_at: string | null
}

export default function MyExhibitionsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const userId = user?.id
  const [exhibitions, setExhibitions] = useState<UserExhibition[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const loadExhibitions = async () => {
      if (!userId) {
        setExhibitions([])
        setLoading(false)
        return
      }

      setLoading(true)
      const { data, error: queryError } = await supabase
        .from('exhibition_spaces')
        .select('id, title, is_public, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (cancelled) return
      if (queryError) {
        setError(queryError.message)
      } else {
        setExhibitions((data ?? []) as UserExhibition[])
        setError(null)
      }
      setLoading(false)
    }

    void loadExhibitions()
    return () => {
      cancelled = true
    }
  }, [userId])

  return (
    <main className="billing-page">
      <section className="billing-page-header">
        <p className="billing-eyebrow">MY EXHIBITIONS</p>
        <h1>マイ展示</h1>
      </section>

      {error && <p className="billing-error" role="alert">{error}</p>}
      {loading ? (
        <p className="billing-loading">展示を読み込み中...</p>
      ) : exhibitions.length === 0 ? (
        <section className="billing-result-card">
          <p>展示はまだありません。</p>
          <button type="button" className="billing-action" onClick={() => navigate('/create-exhibition')}>
            展示を作成
          </button>
        </section>
      ) : (
        <div className="my-exhibitions-list">
          {exhibitions.map((exhibition) => (
            <button
              type="button"
              className="my-exhibition-card"
              key={exhibition.id}
              onClick={() => navigate(`/exhibition/${exhibition.id}`)}
            >
              <strong>{exhibition.title}</strong>
              <span>{exhibition.is_public ? '公開中' : '非公開'}</span>
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
