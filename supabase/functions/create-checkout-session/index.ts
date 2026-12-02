import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0'

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const siteUrl = Deno.env.get('SITE_URL')

if (!stripeSecretKey || !supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey || !siteUrl) {
  throw new Error('Missing required billing environment variables')
}

const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-04-10' })
const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
})
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false },
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required' }, 401)
  }

  const accessToken = authorization.slice('Bearer '.length)
  const { data: authData, error: authError } = await supabaseAuth.auth.getUser(accessToken)
  if (authError || !authData.user) {
    return jsonResponse({ error: 'Invalid or expired access token' }, 401)
  }

  let body: { planId?: unknown }
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }
  if (typeof body.planId !== 'string' || !body.planId) {
    return jsonResponse({ error: 'A planId is required' }, 400)
  }

  const { data: plan, error: planError } = await supabaseAdmin
    .from('plans')
    .select('id, stripe_price_id, is_active')
    .eq('id', body.planId)
    .maybeSingle()

  if (planError) {
    console.error('Plan lookup failed:', planError.message)
    return jsonResponse({ error: 'Unable to load the selected plan' }, 500)
  }
  if (!plan || !plan.is_active) {
    return jsonResponse({ error: 'The selected plan is unavailable' }, 404)
  }
  if (!plan.stripe_price_id) {
    return jsonResponse({ error: 'Stripe Price ID is not configured for this plan' }, 409)
  }

  const { data: existingSubscription, error: subscriptionError } = await supabaseAdmin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', authData.user.id)
    .maybeSingle()

  if (subscriptionError) {
    console.error('Subscription lookup failed:', subscriptionError.message)
    return jsonResponse({ error: 'Unable to load billing details' }, 500)
  }

  try {
    const checkoutParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      client_reference_id: authData.user.id,
      metadata: {
        user_id: authData.user.id,
        plan_id: plan.id,
      },
      subscription_data: {
        metadata: {
          user_id: authData.user.id,
          plan_id: plan.id,
        },
      },
      success_url: new URL('/billing/success', siteUrl).toString(),
      cancel_url: new URL('/plans', siteUrl).toString(),
    }

    if (existingSubscription?.stripe_customer_id) {
      checkoutParams.customer = existingSubscription.stripe_customer_id
    } else if (authData.user.email) {
      checkoutParams.customer_email = authData.user.email
    }

    const session = await stripe.checkout.sessions.create(checkoutParams)
    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL')
    }

    return jsonResponse({ url: session.url })
  } catch (error) {
    console.error('Checkout session creation failed:', error)
    return jsonResponse({ error: 'Unable to create a checkout session' }, 502)
  }
})
