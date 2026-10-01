import React, { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { User } from '../lib/supabase'

export type AuthContextType = {
  user: User | null
  loading: boolean
  error: string | null
  register: (email: string, password: string, username: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ページ読み込み時にセッション確認
  useEffect(() => {
    checkAuth()

    // Supabase Auth の状態変更をリッスン
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        // ログイン状態
        const userData: User = {
          id: session.user.id,
          email: session.user.email || '',
          username: session.user.user_metadata?.username,
          profileImage: session.user.user_metadata?.profileImage,
          bio: session.user.user_metadata?.bio,
        }
        setUser(userData)
      } else {
        // ログアウト状態
        setUser(null)
      }
      setLoading(false)
    })

    // クリーンアップ
    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  // セッション確認
  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        const userData: User = {
          id: session.user.id,
          email: session.user.email || '',
          username: session.user.user_metadata?.username,
          profileImage: session.user.user_metadata?.profileImage,
          bio: session.user.user_metadata?.bio,
        }
        setUser(userData)
      }
    } catch (err) {
      console.error('Session check error:', err)
    } finally {
      setLoading(false)
    }
  }

  // ユーザー登録
  const register = async (email: string, password: string, username: string) => {
    setError(null)
    setLoading(true)

    try {
      // Supabase Auth で登録
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
          },
        },
      })

      if (signUpError) {
        throw new Error(signUpError.message)
      }

      if (data.user) {
        // users テーブルに記録（オプション）
        const { error: insertError } = await supabase.from('users').insert([
          {
            id: data.user.id,
            email: data.user.email,
            username: username,
            emailVerified: false,
            isActive: true,
            createdAt: new Date().toISOString(),
          },
        ])

        if (insertError && insertError.code !== 'PGRST116') {
          // PGRST116 = 既に存在
          console.warn('Insert user record error:', insertError)
        }

        setUser({
          id: data.user.id,
          email: data.user.email || '',
          username: username,
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  // ログイン
  const login = async (email: string, password: string) => {
    setError(null)
    setLoading(true)

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        throw new Error(signInError.message)
      }

      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email || '',
          username: data.user.user_metadata?.username,
          profileImage: data.user.user_metadata?.profileImage,
          bio: data.user.user_metadata?.bio,
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  // ログアウト
  const logout = async () => {
    setError(null)
    setLoading(true)

    try {
      const { error: signOutError } = await supabase.auth.signOut()

      if (signOutError) {
        throw new Error(signOutError.message)
      }

      setUser(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  // エラークリア
  const clearError = () => setError(null)

  const value: AuthContextType = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    clearError,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}