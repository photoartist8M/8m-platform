import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useEntitlements, type Plan } from '../hooks/useEntitlements'
import './billingPages.css'

export default function PlansPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { plan: currentPlan, hasBillingPortal, loading: entitlementsLoading } = useEntitlements()
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [submittingPlanId, setSubmittingPlanId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const loadPlans = async () => {
      setLoading(true)
      setError(null)
      const { data, error: queryError } = await supabase
        .from('plans')
        .select('*')
        .eq('is_active', true)
        .order('price_jpy', { ascending: true })

      if (cancelled) return
      if (queryError) {
        setError(queryError.message)
      } else {
        setPlans((data ?? []) as Plan[])
      }
      setLoading(false)
    }

    void loadPlans()
    return () => {
      cancelled = true
    }
  }, [])

  const handlePlanAction = async (selectedPlan: Plan) => {
    setError(null)
    if (!user) {
      navigate(`/register?returnTo=${encodeURIComponent('/plans')}`)
      return
    }

    if (selectedPlan.id === 'free') {
      navigate('/create-exhibition')
      return
    }

    setSubmittingPlanId(selectedPlan.id)
    try {
      const functionName =
        currentPlan?.id === selectedPlan.id && hasBillingPortal
          ? 'create-portal-session'
          : 'create-checkout-session'
      const body = functionName === 'create-checkout-session'
        ? { planId: selectedPlan.id }
        : undefined
      const { data, error: functionError } = await supabase.functions.invoke<{ url: string }>(
        functionName,
        { body },
      )

      if (functionError) throw functionError
      if (!data?.url) throw new Error('Stripeから遷移URLが返されませんでした')
      window.location.assign(data.url)
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : '決済ページを開けませんでした')
      setSubmittingPlanId(null)
    }
  }

  return (
    <main className="billing-page">
      <section className="billing-page-header">
        <p className="billing-eyebrow">8M PLANS</p>
        <h1>プランを選択</h1>
        <p>展示の規模や表現に合わせてお選びください。</p>
      </section>

      {error && <p className="billing-error" role="alert">{error}</p>}
      {loading ? (
        <p className="billing-loading">プランを読み込み中...</p>
      ) : plans.length === 0 ? (
        <p className="billing-error">利用可能なプランがありません。</p>
      ) : (
        <div className="billing-plan-grid">
          {plans.map((item) => {
            const tagline = typeof item.features.tagline === 'string'
              ? item.features.tagline
              : ''
            const audience = typeof item.features.audience === 'string'
              ? item.features.audience
              : ''
            const description = typeof item.features.description === 'string'
              ? item.features.description
              : ''
            const bullets = Array.isArray(item.features.bullets)
              ? item.features.bullets.filter((bullet): bullet is string => typeof bullet === 'string')
              : []
            const isCurrent = currentPlan?.id === item.id

            return (
              <article className={`billing-plan-card${item.id === 'pro' ? ' is-featured' : ''}`} key={item.id}>
                <p className="billing-plan-name">{item.name}</p>
                <p className="billing-plan-price">
                  {item.price_jpy === 0
                    ? '無料'
                    : `¥${new Intl.NumberFormat('ja-JP').format(item.price_jpy)}`}
                  {item.price_jpy > 0 && <span> / 月</span>}
                </p>
                {tagline && <h2>{tagline}</h2>}
                {audience && <p className="billing-plan-audience">{audience}</p>}
                {description && <p>{description}</p>}
                <ul>
                  {bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  <li>展示ブース {item.max_booths} 件</li>
                  <li>画像 {item.max_images} 枚まで</li>
                  <li>展示期間 {item.exhibition_days} 日</li>
                </ul>
                <button
                  type="button"
                  className="billing-action"
                  disabled={
                    submittingPlanId !== null ||
                    (user !== null && entitlementsLoading)
                  }
                  onClick={() => void handlePlanAction(item)}
                >
                  {submittingPlanId === item.id
                    ? '処理中...'
                    : isCurrent
                      ? hasBillingPortal
                        ? 'プランを管理'
                        : '展示を作成'
                      : item.id === 'pro'
                        ? 'Proに登録'
                        : 'Freeで始める'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}
