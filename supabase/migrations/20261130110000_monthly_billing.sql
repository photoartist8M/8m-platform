CREATE TABLE IF NOT EXISTS public.plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_jpy integer NOT NULL CHECK (price_jpy >= 0),
  stripe_price_id text UNIQUE,
  max_booths integer NOT NULL CHECK (max_booths > 0),
  max_images integer NOT NULL CHECK (max_images > 0),
  exhibition_days integer NOT NULL CHECK (exhibition_days > 0),
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true
);

INSERT INTO public.plans (
  id,
  name,
  price_jpy,
  stripe_price_id,
  max_booths,
  max_images,
  exhibition_days,
  features,
  is_active
)
VALUES
  (
    'free',
    'Free',
    0,
    NULL,
    1,
    20,
    7,
    '{
      "tagline": "作品を簡単に展示する",
      "audience": "入門者向け",
      "description": "シンプルで迷わない、展示体験の入口",
      "bullets": ["入門者向け", "シンプルで迷わない", "展示体験の入口"]
    }'::jsonb,
    true
  ),
  (
    'pro',
    'Pro',
    980,
    NULL,
    3,
    100,
    30,
    '{
      "tagline": "作品を3D空間・世界観として展示する",
      "audience": "クリエイター向け",
      "description": "写真・空間・演出で世界観を構築",
      "bullets": ["クリエイター向け", "写真 + 空間 + 演出で世界観構築", "表現力が最大の価値"]
    }'::jsonb,
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_jpy = EXCLUDED.price_jpy,
  max_booths = EXCLUDED.max_booths,
  max_images = EXCLUDED.max_images,
  exhibition_days = EXCLUDED.exhibition_days,
  features = EXCLUDED.features,
  is_active = EXCLUDED.is_active;

CREATE TABLE IF NOT EXISTS public.subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL REFERENCES public.plans(id),
  status text NOT NULL,
  stripe_customer_id text UNIQUE,
  stripe_subscription_id text UNIQUE,
  current_period_end timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stripe_events (
  event_id text PRIMARY KEY,
  processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Plans are readable by everyone"
  ON public.plans
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Users can read their own subscription"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.plans TO anon, authenticated;
GRANT ALL ON TABLE public.plans TO service_role;

REVOKE ALL ON TABLE public.subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.subscriptions TO authenticated;
GRANT ALL ON TABLE public.subscriptions TO service_role;

REVOKE ALL ON TABLE public.stripe_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.stripe_events TO service_role;

ALTER TABLE public.users
  ALTER COLUMN tier SET DEFAULT 'free';

REVOKE INSERT, UPDATE ON TABLE public.users FROM PUBLIC, anon, authenticated;
REVOKE INSERT (tier), UPDATE (tier) ON TABLE public.users FROM PUBLIC, anon, authenticated;
GRANT INSERT (id, email, profile_name, avatar_url, bio, status)
  ON TABLE public.users TO authenticated;
GRANT UPDATE (profile_name, bio, updated_at)
  ON TABLE public.users TO authenticated;
