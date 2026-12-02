import React, { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { getSafeReturnTo } from '../lib/returnTo'
import '../styles/pages/authPages.css'

export default function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = getSafeReturnTo(new URLSearchParams(location.search).get('returnTo'))
  const loginSearch = new URLSearchParams({ returnTo }).toString()
  const { t } = useTranslation()
  const { register, error, clearError } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    profileName: '',
    password: '',
    confirmPassword: '',
  })

  const [isLoading, setIsLoading] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setValidationError(t('auth.emailInvalid'))
      return
    }

if (!formData.profileName.trim()) {
  setValidationError('Profile name is required')
  return
}

if (formData.profileName.length < 3) {
  setValidationError('Profile name must be at least 3 characters')
  return
}

    if (!formData.password) {
      setValidationError(t('auth.passwordRequired'))
      return
    }

    if (formData.password.length < 6) {
      setValidationError(t('auth.passwordMin'))
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setValidationError(t('auth.passwordMismatch'))
      return
    }

    setIsLoading(true)

    try {
      await register(formData.email, formData.password, formData.profileName)
      navigate(returnTo)
    } catch (err) {
      console.error('Registration error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">{t('auth.registerTitle')}</h1>
          <p className="auth-subtitle">{t('auth.registerSubtitle')}</p>
        </div>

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
            />
          </div>

          {/* Username Input */}
<div className="form-group">
  <label htmlFor="profileName" className="form-label">
    Profile Name
  </label>
  <input
    id="profileName"
    type="text"
    name="profileName"
    value={formData.profileName}
    onChange={handleChange}
    placeholder="Your display name"
    className="form-input"
    disabled={isLoading}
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
            />
          </div>

          {/* Confirm Password Input */}
          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">
              {t('auth.confirmPassword')}
            </label>
            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              className="form-input"
              disabled={isLoading}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? t('auth.creatingAccount') : t('auth.createAccount')}
          </button>
        </form>

        {/* Login Link */}
        <div className="auth-footer">
          <p>
            {t('auth.alreadyAccount')}{' '}
            <Link to={`/login?${loginSearch}`} className="auth-link">
              {t('auth.logIn')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}