import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0'

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')
const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

if (!stripeSecretKey || !stripeWebhookSecret || !supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('Missing required billing webhook environment variables')
}

const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-04-10' })
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false },
})

const handledEventTypes = new Set([
  'checkout.session.completed',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
])

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'stripe-signature, content-type',
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

type SubscriptionOverrides = {
  userId?: string | null
  planId?: string | null
  status?: string
}

async function syncSubscription(
  subscription: Stripe.Subscription,
  overrides: SubscriptionOverrides = {},
) {
  const { data: existing, error: existingError } = await supabaseAdmin
    .from('subscriptions')
    .select('user_id, plan_id')
    .eq('stripe_subscription_id', subscription.id)
    .maybeSingle()

  if (existingError) throw existingError

  const userId = overrides.userId || subscription.metadata.user_id || existing?.user_id
  const planId = overrides.planId || subscription.metadata.plan_id || existing?.plan_id
  if (!userId || !planId) {
    throw new Error(`Missing user or plan metadata for subscription ${subscription.id}`)
  }

  const status = overrides.status || subscription.status
  const customerId =
    typeof subscription.customer === 'string'
      ? subscription.customer
      : subscription.customer.id

  const { error: subscriptionError } = await supabaseAdmin
    .from('subscriptions')
    .upsert(
      {
        user_id: userId,
        plan_id: planId,
        status,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscription.id,
        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )

  if (subscriptionError) throw subscriptionError

  const tier = status === 'active' || status === 'trialing' ? planId : 'free'
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .update({ tier })
    .eq('id', userId)
    .select('id')
    .maybeSingle()

  if (userError) throw userError
  if (!user) throw new Error(`User ${userId} was not found while syncing billing`)
}

async function processEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object
      if (session.mode !== 'subscription' || !session.subscription) return

      const subscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription.id
      const subscription = await stripe.subscriptions.retrieve(subscriptionId)
      await syncSubscription(subscription, {
        userId: session.client_reference_id || session.metadata?.user_id,
        planId: session.metadata?.plan_id,
      })
      return
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await syncSubscription(event.data.object)
      return

    case 'invoice.payment_failed': {
      const invoice = event.data.object
      if (!invoice.subscription) return
      const subscriptionId =
        typeof invoice.subscription === 'string'
          ? invoice.subscription
          : invoice.subscription.id
      const subscription = await stripe.subscriptions.retrieve(subscriptionId)
      await syncSubscription(subscription, { status: 'past_due' })
      return
    }
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const signature = request.headers.get('stripe-signature')
  if (!signature) {
    return jsonResponse({ error: 'Missing stripe-signature header' }, 400)
  }

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      signature,
      stripeWebhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    )
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error)
    return jsonResponse({ error: 'Invalid signature' }, 400)
  }

  if (!handledEventTypes.has(event.type)) {
    return jsonResponse({ received: true })
  }

  const { data: existingEvent, error: lookupError } = await supabaseAdmin
    .from('stripe_events')
    .select('event_id')
    .eq('event_id', event.id)
    .maybeSingle()

  if (lookupError) {
    console.error('Stripe event lookup failed:', lookupError.message)
    return jsonResponse({ error: 'Unable to check webhook event status' }, 500)
  }
  if (existingEvent) {
    return jsonResponse({ received: true, duplicate: true })
  }

  try {
    await processEvent(event)

    const { error: insertError } = await supabaseAdmin
      .from('stripe_events')
      .insert({ event_id: event.id })

    if (insertError && insertError.code !== '23505') {
      throw insertError
    }
    return jsonResponse({ received: true })
  } catch (error) {
    console.error(`Stripe webhook processing failed for ${event.id}:`, error)
    return jsonResponse({ error: 'Webhook processing failed' }, 500)
  }
})
