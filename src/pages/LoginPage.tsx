import React, { useState, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { getSafeReturnTo } from '../lib/returnTo'
import { isValidEmail } from '../lib/validation'
import '../styles/pages/authPages.css'

type LocationState = {
  message?: string
  from?: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = getSafeReturnTo(
    new URLSearchParams(location.search).get('returnTo') ??
      (location.state as LocationState | null)?.from ??
      null,
  )
  const registerSearch = new URLSearchParams({ returnTo }).toString()
  const { t } = useTranslation()
  const { login, error, clearError } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // 登録成功メッセージを表示
  useEffect(() => {
    const state = location.state as LocationState | null
    if (state?.message) {
      setSuccessMessage(state.message)
      // 5秒後にメッセージを消す
      const timer = setTimeout(() => setSuccessMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [location])

  // フォーム入力の変更
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    clearError()
    setValidationError(null)
  }

  // フォーム送信
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)

    // バリデーション
    if (!formData.email.trim()) {
      setValidationError(t('auth.emailRequired'))
      return
    }

    if (!isValidEmail(formData.email)) {
      setValidationError(t('auth.emailInvalid'))
      return
    }

    if (!formData.password) {
      setValidationError(t('auth.passwordRequired'))
      return
    }

    setIsLoading(true)

    try {
      await login(formData.email, formData.password)
      navigate(returnTo)
    } catch (err) {
      console.error('Login error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">{t('auth.welcomeBack')}</h1>
          <p className="auth-subtitle">{t('auth.signInSubtitle')}</p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="auth-success">
            <p>{successMessage}</p>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {/* Error Message */}
          {(error || validationError) && (
            <div className="auth-error">
              <p>{error || validationError}</p>
            </div>
          )}

          {/* Email Input */}
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              {t('auth.email')}
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder={t('auth.emailPlaceholder')}
              className="form-input"
              disabled={isLoading}
              autoComplete="email"
            />
          </div>

          {/* Password Input */}
          <div className="form-group">
            <label htmlFor="password" className="form-label">
              {t('auth.password')}
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="form-input"
              disabled={isLoading}
              autoComplete="current-password"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? t('auth.signingIn') : t('auth.signIn')}
          </button>
        </form>

        {/* Links */}
        <div className="auth-footer">
          <p>
            {t('auth.noAccount')}{' '}
            <Link to={`/register?${registerSearch}`} className="auth-link">
              {t('auth.createOne')}
            </Link>
          </p>
          <p>
            <Link to="/" className="auth-link">
              {t('auth.backHome')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}