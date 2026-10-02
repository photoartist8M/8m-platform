import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. ' +
    'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// Supabase public.users テーブルのスキーマに合わせた型定義
export type User = {
  id: string
  email: string
  profile_name?: string | null
  avatar_url?: string | null
  bio?: string | null
  status?: string | null
  tier?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export type AuthResponse = {
  user: User | null
  error: Error | null
}