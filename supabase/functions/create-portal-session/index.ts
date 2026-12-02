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

  const { data: authData, error: authError } = await supabaseAuth.auth.getUser(
    authorization.slice('Bearer '.length),
  )
  if (authError || !authData.user) {
    return jsonResponse({ error: 'Invalid or expired access token' }, 401)
  }

  const { data: subscription, error: subscriptionError } = await supabaseAdmin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', authData.user.id)
    .maybeSingle()

  if (subscriptionError) {
    console.error('Subscription lookup failed:', subscriptionError.message)
    return jsonResponse({ error: 'Unable to load billing details' }, 500)
  }
  if (!subscription?.stripe_customer_id) {
    return jsonResponse({ error: 'No Stripe billing account is associated with this user' }, 404)
  }

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: new URL('/profile', siteUrl).toString(),
    })
    return jsonResponse({ url: portalSession.url })
  } catch (error) {
    console.error('Billing portal session creation failed:', error)
    return jsonResponse({ error: 'Unable to create a billing portal session' }, 502)
  }
})
