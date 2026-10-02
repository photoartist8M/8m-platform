import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import '../styles/pages/profileEditPage.css'

export default function ProfileEditPage() {
  const navigate = useNavigate()
  const { user, loading, refetchUser } = useAuth()
  const [formData, setFormData] = useState({
    profile_name: '',
    bio: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // ログインしていなければリダイレクト
  useEffect(() => {
    if (!loading && !user) {
      navigate('/login')
      return
    }

    if (user) {
      setFormData({
        profile_name: user.profile_name || '',
        bio: user.bio || '',
      })
    }
  }, [user, loading, navigate])

  if (loading) {
    return <div className="edit-container"><div className="loading">読み込み中...</div></div>
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    setError(null)
    setSuccess(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // バリデーション
    if (!formData.profile_name.trim()) {
      setError('プロフィール名は必須です')
      return
    }

    if (formData.profile_name.length < 2) {
      setError('プロフィール名は2文字以上である必要があります')
      return
    }

    setIsSubmitting(true)

    try {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          profile_name: formData.profile_name,
          bio: formData.bio || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user?.id)

      if (updateError) {
        throw new Error(updateError.message)
      }

      setSuccess('プロフィールを更新しました！')
      
      // 1秒後にユーザー情報を再取得してリダイレクト
      setTimeout(async () => {
        await refetchUser()
        navigate('/profile')
      }, 1000)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'プロフィール更新に失敗しました'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="edit-page">
      <div className="edit-container">
        <div className="edit-card">
          {/* ヘッダー */}
          <div className="edit-header">
            <button 
              className="back-button"
              onClick={() => navigate('/profile')}
              style={{ fontSize: '1.2rem', cursor: 'pointer', border: 'none', background: 'none', color: '#00d9ff' }}
            >
              ← 戻る
            </button>
            <h1 className="edit-title">プロフィール編集</h1>
          </div>

          {/* フォーム */}
          <form className="edit-form" onSubmit={handleSubmit}>
            {/* エラーメッセージ */}
            {error && (
              <div className="error-message">
                <p>{error}</p>
              </div>
            )}

            {/* 成功メッセージ */}
            {success && (
              <div className="success-message">
                <p>{success}</p>
              </div>
            )}

            {/* プロフィール名 */}
            <div className="form-group">
              <label htmlFor="profile_name" className="form-label">
                プロフィール名
              </label>
              <input
                id="profile_name"
                type="text"
                name="profile_name"
                value={formData.profile_name}
                onChange={handleChange}
                placeholder="あなたの表示名"
                className="form-input"
                disabled={isSubmitting}
              />
            </div>

            {/* 自己紹介 */}
            <div className="form-group">
              <label htmlFor="bio" className="form-label">
                自己紹介（オプション）
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                placeholder="あなたについて教えてください"
                className="form-textarea"
                disabled={isSubmitting}
                rows={4}
              />
            </div>

            {/* ボタン */}
            <div className="form-actions">
              <button
                type="submit"
                className="primary-button save-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? '保存中...' : '💾 保存'}
              </button>
              <button
                type="button"
                className="secondary-button cancel-button"
                onClick={() => navigate('/profile')}
                disabled={isSubmitting}
              >
                キャンセル
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}