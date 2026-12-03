import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import {
  getProfileNameRequirements,
  normalizeProfileName,
} from '../lib/validation'
import { supabase } from '../lib/supabase'
import './profileEditPage.css'

export default function ProfileEditPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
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

  const profileNameRequirements = getProfileNameRequirements(formData.profile_name)

  if (loading) {
    return <div className="edit-container"><div className="loading">{t('common.loading')}</div></div>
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

    if (!profileNameRequirements.required) {
      setError(t('profileEdit.profileNameRequired'))
      return
    }

    if (!profileNameRequirements.maxLength) {
      setError(t('profileEdit.profileNameMax'))
      return
    }

    const profileName = normalizeProfileName(formData.profile_name)
    setIsSubmitting(true)

    try {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          profile_name: profileName,
          bio: formData.bio || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user?.id)

      if (updateError) {
        throw new Error(updateError.message)
      }

      setSuccess(t('profileEdit.updateSuccess'))
      
      // 1秒後にユーザー情報を再取得してリダイレクト
      setTimeout(async () => {
        await refetchUser()
        navigate('/profile')
      }, 1000)
    } catch (err) {
      const message = err instanceof Error ? err.message : t('profileEdit.updateError')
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
              ← {t('profileEdit.back')}
            </button>
            <h1 className="edit-title">{t('profileEdit.title')}</h1>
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
                {t('profileEdit.profileName')}
              </label>
              <input
                id="profile_name"
                type="text"
                name="profile_name"
                value={formData.profile_name}
                onChange={handleChange}
                placeholder={t('profileEdit.profileNamePlaceholder')}
                className="form-input"
                disabled={isSubmitting}
              />
              <ul className="validation-checklist" aria-label={t('auth.usernameRequirements')}>
                <li className={`validation-checklist__item ${profileNameRequirements.required ? 'is-met' : ''}`}>
                  <span aria-hidden="true">{profileNameRequirements.required ? '✓' : '○'}</span>
                  <span>{t('profileEdit.profileNameRequired')}</span>
                </li>
                <li className={`validation-checklist__item ${profileNameRequirements.maxLength ? 'is-met' : ''}`}>
                  <span aria-hidden="true">{profileNameRequirements.maxLength ? '✓' : '○'}</span>
                  <span>{t('profileEdit.profileNameMax')}</span>
                </li>
              </ul>
            </div>

            {/* 自己紹介 */}
            <div className="form-group">
              <label htmlFor="bio" className="form-label">
                {t('profileEdit.bioLabel')}
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                placeholder={t('profileEdit.bioPlaceholder')}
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
                {isSubmitting ? t('profileEdit.saving') : `💾 ${t('profileEdit.save')}`}
              </button>
              <button
                type="button"
                className="secondary-button cancel-button"
                onClick={() => navigate('/profile')}
                disabled={isSubmitting}
              >
                {t('profileEdit.cancel')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}