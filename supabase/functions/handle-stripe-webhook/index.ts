// 未使用: 追加ブース用の payment_intent.succeeded webhook。
// 既存の追加ブース処理として保持し、月額プラン課金では呼び出さない。
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2024-04-10',
})

const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

Deno.serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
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

    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') || ''
    const body = await req.text()

    // 2. 署名を検証
    let event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message)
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

    // 4. 必須フィールドの検証
    if (!paymentIntent.metadata) {
      console.error('Missing metadata in payment_intent')
      return new Response(
        JSON.stringify({ error: 'Missing metadata' }),
        { status: 400, headers: corsHeaders }
      )
    }

    const { user_id, booth_count, purchase_type } = paymentIntent.metadata

    // 4-1. purchase_type の検証
    if (purchase_type !== 'additional_booth') {
      console.error('Invalid purchase_type:', purchase_type)
      return new Response(
        JSON.stringify({ error: 'Invalid purchase_type' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-2. currency === "jpy" の検証
    if (paymentIntent.currency !== 'jpy') {
      console.error('Invalid currency:', paymentIntent.currency)
      return new Response(
        JSON.stringify({ error: 'Invalid currency' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 4-3. 金額検証: amount === booth_count × 120000
    const expectedAmount = parseInt(booth_count) * 120000
    if (paymentIntent.amount !== expectedAmount) {
      console.error(
        `Amount mismatch: expected ${expectedAmount}, got ${paymentIntent.amount}`
      )
      return new Response(
        JSON.stringify({ error: 'Amount mismatch' }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 5. DB に記録（冪等性）
    const { error: insertError } = await supabase
      .from('user_additional_booths')
      .insert({
        user_id,
        booth_count: parseInt(booth_count),
        stripe_payment_id: paymentIntent.id,
      })

    // 6. UNIQUE 制約違反（23505）は冪等性として正常処理
    if (insertError) {
      if (insertError.code === '23505') {
        console.log('Duplicate payment_intent (idempotent):', paymentIntent.id)
        return new Response(
          JSON.stringify({ message: 'Already processed' }),
          { status: 200, headers: corsHeaders }
        )
      }
      // その他のエラーは報告
      console.error('Database error:', insertError.message)
      return new Response(
        JSON.stringify({ error: insertError.message }),
        { status: 500, headers: corsHeaders }
      )
    }

    console.log('Successfully added booth:', { user_id, booth_count, paymentIntent_id: paymentIntent.id })

    return new Response(
      JSON.stringify({ message: 'Webhook processed successfully' }),
      { status: 200, headers: corsHeaders }
    )
  } catch (err) {
    console.error('Webhook error:', err.message)
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: corsHeaders }
    )
  }
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'stripe-signature, content-type',
}