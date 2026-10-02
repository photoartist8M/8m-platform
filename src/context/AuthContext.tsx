import React, { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { User } from '../lib/supabase'

export type AuthContextType = {
  user: User | null
  loading: boolean
  error: string | null
  register: (email: string, password: string, profileName: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
  refetchUser: () => Promise<void>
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
        // ログイン状態：public.users から取得
        await fetchUserProfile(session.user.id)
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

  // public.users からプロフィール情報を取得
  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (fetchError) {
        console.error('Error fetching user profile:', fetchError)
        // プロフィールが存在しない場合は基本情報のみセット
        const session = await supabase.auth.getSession()
        if (session.data.session?.user) {
          setUser({
            id: userId,
            email: session.data.session.user.email || '',
          })
        }
        return
      }

      if (data) {
        setUser(data as User)
      }
    } catch (err) {
      console.error('Error in fetchUserProfile:', err)
    }
  }

  // セッション確認
  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        await fetchUserProfile(session.user.id)
      }
    } catch (err) {
      console.error('Session check error:', err)
    } finally {
      setLoading(false)
    }
  }

  // ユーザー登録
  const register = async (
    email: string,
    password: string,
    profileName: string
  ) => {
    setError(null)
    setLoading(true)

    try {
      // Step 1: Supabase Auth で登録
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (signUpError) {
        throw new Error(signUpError.message)
      }

      if (signUpData.user) {
        // Step 2: 登録直後にログイン（セッション確立）
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          throw new Error(`Signup successful but auto-login failed. Please log in manually: ${signInError.message}`)
        }

        if (signInData.session) {
          // Step 3: public.users テーブルに記録（セッション確立済み）
          const { error: insertError } = await supabase.from('users').insert([
            {
              id: signUpData.user.id,
              email: signUpData.user.email,
              profile_name: profileName,
              avatar_url: null,
              bio: null,
              status: 'active',
              tier: 'free',
            },
          ])

          if (insertError) {
            console.error('Insert user record error:', insertError)
            throw new Error(
              `Failed to create user profile: ${insertError.message}`
            )
          }

          // Step 4: プロフィール情報を state にセット
          setUser({
            id: signUpData.user.id,
            email: signUpData.user.email || '',
            profile_name: profileName,
            avatar_url: null,
            bio: null,
            status: 'active',
            tier: 'free',
          })
        }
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
        await fetchUserProfile(data.user.id)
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

  // ユーザー情報を再取得（プロフィール編集後など）
  const refetchUser = async () => {
    const session = await supabase.auth.getSession()
    if (session.data.session?.user) {
      await fetchUserProfile(session.data.session.user.id)
    }
  }

  const value: AuthContextType = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    clearError,
    refetchUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}