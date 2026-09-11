import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14.21.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2024-04-10',
})

const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

interface CheckoutRequest {
  booth_count: number
}

Deno.serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 1. Authorization ヘッダーから JWT を解析
    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: corsHeaders }
      )
    }

    const token = authHeader.replace('Bearer ', '')

    // 2. Supabase Auth でユーザー認証
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: corsHeaders }
      )
    }

    const userId = data.user.id
    const userEmail = data.user.email || ''

    // 3. リクエストボディをパース
    const body: CheckoutRequest = await req.json()
    const { booth_count } = body

    // 4. MAX_BOOTH_COUNT を環境変数から取得・検証
    const rawMaxBoothCount = Deno.env.get('MAX_BOOTH_COUNT') || '100'

    if (!/^[1-9]\d*$/.test(rawMaxBoothCount)) {
      throw new Error('Invalid MAX_BOOTH_COUNT: must be a positive integer')
    }

    const MAX_BOOTH_COUNT = Number(rawMaxBoothCount)

    // 5. booth_count を検証
    if (!Number.isInteger(booth_count)) {
      return new Response(
        JSON.stringify({ error: 'booth_count must be an integer' }),
        { status: 400, headers: corsHeaders }
      )
    }

    if (booth_count < 1) {
      return new Response(
        JSON.stringify({ error: 'booth_count must be at least 1' }),
        { status: 400, headers: corsHeaders }
      )
    }

    if (booth_count > MAX_BOOTH_COUNT) {
      return new Response(
        JSON.stringify({ error: `booth_count cannot exceed ${MAX_BOOTH_COUNT}` }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 6. 本番環境の URL を環境変数から取得
    const successUrl = Deno.env.get('SUCCESS_URL')
    const cancelUrl = Deno.env.get('CANCEL_URL')

    if (!successUrl || !cancelUrl) {
      throw new Error('Missing SUCCESS_URL or CANCEL_URL')
    }

    // 7. Stripe Checkout Session を作成
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'jpy',
            product_data: {
              name: `Additional Booths (${booth_count})`,
              description: `Purchase ${booth_count} additional booth(s) for ¥1,200 each`,
            },
            unit_amount: 1200,
          },
          quantity: booth_count,
        },
      ],
      mode: 'payment',
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: userEmail,
      payment_intent_data: {
        metadata: {
          user_id: userId,
          booth_count: booth_count.toString(),
          purchase_type: 'additional_booth',
        },
      },
    })

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url }),
      { status: 200, headers: corsHeaders }
    )
  } catch (err) {
    console.error('Error:', err)
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: corsHeaders }
    )
  }
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type',
}