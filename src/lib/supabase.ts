import { createClient } from '@supabase/supabase-js'

// 環境変数から Supabase URL と Anon Key を取得
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. ' +
    'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local'
  )
}

// Supabase クライアントを作成
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true, // セッションを localStorage に保存
    autoRefreshToken: true, // 自動的にトークンをリフレッシュ
  },
})

// 型定義
export type User = {
  id: string
  email: string
  username?: string
  profileImage?: string
  bio?: string
  createdAt?: string
}

export type AuthResponse = {
  user: User | null
  error: Error | null
}