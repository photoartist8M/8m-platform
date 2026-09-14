import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0'

// 環境変数の必須チェック（起動時）
const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')
if (!stripeSecretKey) {
  throw new Error('Missing required environment variable: STRIPE_SECRET_KEY')
}

const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
if (!stripeWebhookSecret) {
  throw new Error('Missing required environment variable: STRIPE_WEBHOOK_SECRET')
}

const supabaseUrl = Deno.env.get('SUPABASE_URL')
if (!supabaseUrl) {
  throw new Error('Missing required environment variable: SUPABASE_URL')
}

const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!supabaseServiceRoleKey) {
  throw new Error('Missing required environment variable: SUPABASE_SERVICE_ROLE_KEY')
}

const rawMaxBoothCount = Deno.env.get('MAX_BOOTH_COUNT')
if (!rawMaxBoothCount) {
  throw new Error('Missing required environment variable: MAX_BOOTH_COUNT')
}

if (!/^[1-9]\d*$/.test(rawMaxBoothCount)) {
  throw new Error('Invalid MAX_BOOTH_COUNT: must be a positive integer')
}

const MAX_BOOTH_COUNT = Number(rawMaxBoothCount)

if (!Number.isSafeInteger(MAX_BOOTH_COUNT) || MAX_BOOTH_COUNT < 1) {
  throw new Error('Invalid MAX_BOOTH_COUNT: must be a safe positive integer')
}

// Stripe と Supabase クライアントを初期化
const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2024-04-10',
})

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

Deno.serve(async (req) => {
  // HTTP method チェック
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: corsHeaders }
    )
  }

  try {
    // 1. Webhook シークレットから署名を検証
    const signature = req.headers.get('stripe-signature')
    if (!signature) {
      return new Response(
        JSON.stringify({ error: 'Missing stripe-signature header' }),
        { status: 400, headers: corsHeaders }
      )
    }

    const body = await req.text()

    // 2. Stripe SDK による署名検証（raw body をそのまま使用）
    let event
    try {
      event = stripe.webhooks.constructEvent(body, signature, stripeWebhookSecret)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error('Webhook signature verification failed:', message)
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 3. payment_intent.succeeded イベントのみ処理
    if (event.type !== 'payment_intent.succeeded') {
      return new Response(
        JSON.stringify({ message: 'Event type not handled' }),
        { status: 200, headers: corsHeaders }
      )
    }

    const paymentIntent = event.data.object

    // 4. payment_intent_data の詳細検証
    if (!paymentIntent.metadata) {
      console.error('Missing metadata in payment_intent')
      return new Response(
        JSON.stringify({ error: 'Missing metadata' }),
        { status: 400, headers: corsHeaders }
      )
    }

    const { user_id, booth_count, purchase_type } = paymentIntent.metadata

    // 4-1. user_id の検証
    if (typeof user_id !== 'string' || !user_id) {
      console.error('Invalid user_id:', user_id)
      return new Response(
        JSON.stringify({ error: 'Invalid user_id' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-2. purchase_type の検証
    if (purchase_type !== 'additional_booth') {
      console.error('Invalid purchase_type:', purchase_type)
      return new Response(
        JSON.stringify({ error: 'Invalid purchase_type' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-3. booth_count の検証（文字列として存在し、数字のみで構成された正の整数）
    if (typeof booth_count !== 'string' || !/^[1-9]\d*$/.test(booth_count)) {
      console.error('Invalid booth_count:', booth_count)
      return new Response(
        JSON.stringify({ error: 'Invalid booth_count' }),
        { status: 400, headers: corsHeaders }
      )
    }

    const boothCountInt = Number(booth_count)

    if (!Number.isSafeInteger(boothCountInt) || boothCountInt < 1) {
      return new Response(
        JSON.stringify({ error: 'Invalid booth_count' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-4. booth_count <= MAX_BOOTH_COUNT
    if (boothCountInt > MAX_BOOTH_COUNT) {
      console.error(`booth_count exceeds MAX_BOOTH_COUNT: ${boothCountInt} > ${MAX_BOOTH_COUNT}`)
      return new Response(
        JSON.stringify({ error: `booth_count cannot exceed ${MAX_BOOTH_COUNT}` }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-5. currency === "jpy" の検証
    if (paymentIntent.currency !== 'jpy') {
      console.error('Invalid currency:', paymentIntent.currency)
      return new Response(
        JSON.stringify({ error: 'Invalid currency' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-6. 金額検証: amount === booth_count × 1200
    const expectedAmount = boothCountInt * 1200
    if (paymentIntent.amount !== expectedAmount) {
      console.error(
        `Amount mismatch: expected ${expectedAmount}, got ${paymentIntent.amount}`
      )
      return new Response(
        JSON.stringify({ error: 'Amount mismatch' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 5. user_id の存在確認（supabase.auth.admin.getUserById）
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(user_id)

    if (userError || !userData || !userData.user) {
      console.error('User not found or error:', userError?.message || 'unknown')
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 6. DB に記録（冪等性）
    const { error: insertError } = await supabase
      .from('user_additional_booths')
      .insert({
        user_id,
        booth_count: boothCountInt,
        price_cents: expectedAmount,
        stripe_payment_id: paymentIntent.id,
        is_active: true,
      })

    // 7. UNIQUE 制約違反（23505）は冪等性として正常処理
    if (insertError) {
      if (insertError.code === '23505') {
        console.log('Duplicate payment_intent (idempotent):', paymentIntent.id)
        return new Response(
          JSON.stringify({ message: 'Already processed' }),
          { status: 200, headers: corsHeaders }
        )
      }
      // その他のエラーは報告
      const message = insertError.message || 'Unknown database error'
      console.error('Database error:', message)
      return new Response(
        JSON.stringify({ error: message }),
        { status: 500, headers: corsHeaders }
      )
    }

    console.log('Successfully added booth:', {
      user_id,
      booth_count: boothCountInt,
      price_cents: expectedAmount,
      stripe_payment_id: paymentIntent.id,
    })

    return new Response(
      JSON.stringify({ message: 'Webhook processed successfully' }),
      { status: 200, headers: corsHeaders }
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('Webhook error:', message)
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: corsHeaders }
    )
  }
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'stripe-signature, content-type',
}