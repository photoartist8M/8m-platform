import { useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabase'

export type Plan = {
  id: string
  name: string
  price_jpy: number
  stripe_price_id: string | null
  max_booths: number
  max_images: number
  exhibition_days: number
  features: Record<string, unknown>
  is_active: boolean
}

export type UserSubscription = {
  plan_id: string
  status: string
  stripe_customer_id: string | null
  current_period_end: string | null
}

export function useEntitlements() {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id
  const [result, setResult] = useState<{
    userId: string
    plan: Plan | null
    subscription: UserSubscription | null
    error: string | null
  } | null>(null)
  const currentResult = userId && result?.userId === userId ? result : null
  const loading = authLoading || (Boolean(userId) && !currentResult)

  useEffect(() => {
    let cancelled = false

    if (authLoading || !userId) {
      return () => {
        cancelled = true
      }
    }

    const loadEntitlements = async () => {
      try {
        const { data: subscriptionData, error: subscriptionError } = await supabase
          .from('subscriptions')
          .select('plan_id, status, stripe_customer_id, current_period_end')
          .eq('user_id', userId)
          .maybeSingle()

        if (subscriptionError) throw subscriptionError

        const periodEnd = subscriptionData?.current_period_end
          ? Date.parse(subscriptionData.current_period_end)
          : null
        const subscriptionIsActive =
          subscriptionData &&
          ['active', 'trialing'].includes(subscriptionData.status) &&
          (periodEnd === null || periodEnd > Date.now())
        const planId = subscriptionIsActive ? subscriptionData.plan_id : 'free'

        const { data: planData, error: planError } = await supabase
          .from('plans')
          .select('*')
          .eq('id', planId)
          .eq('is_active', true)
          .maybeSingle()

        if (planError) throw planError
        if (!planData) throw new Error(`The ${planId} plan is unavailable`)

        if (!cancelled) {
          setResult({
            userId,
            plan: planData as Plan,
            subscription: subscriptionData as UserSubscription | null,
            error: null,
          })
        }
      } catch (loadError) {
        if (!cancelled) {
          setResult({
            userId,
            plan: null,
            subscription: null,
            error: loadError instanceof Error ? loadError.message : 'プラン情報を取得できませんでした',
          })
        }
      }
    }

    void loadEntitlements()

    return () => {
      cancelled = true
    }
  }, [authLoading, userId])

  return {
    plan: currentResult?.plan ?? null,
    subscription: currentResult?.subscription ?? null,
    loading,
    error: currentResult?.error ?? null,
    hasBillingPortal: Boolean(currentResult?.subscription?.stripe_customer_id),
  }
}
