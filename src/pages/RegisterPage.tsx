import React, { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { getSafeReturnTo } from '../lib/returnTo'
import {
  getProfileNameRequirements,
  getRegistrationPasswordRequirements,
  isValidEmail,
  normalizeProfileName,
  passwordsMatch,
} from '../lib/validation'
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
  const profileNameRequirements = getProfileNameRequirements(formData.profileName)
  const passwordRequirements = getRegistrationPasswordRequirements(formData.password)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    clearError()
    setValidationError(null)
  }

  const requirementItem = (id: string, label: string, isMet: boolean) => (
    <li
      key={id}
      className={`validation-checklist__item ${isMet ? 'is-met' : ''}`}
    >
      <span aria-hidden="true">{isMet ? '✓' : '○'}</span>
      <span>{label}</span>
    </li>
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)

    if (!formData.email.trim()) {
      setValidationError(t('auth.emailRequired'))
      return
    }

    if (!isValidEmail(formData.email)) {
      setValidationError(t('auth.emailInvalid'))
      return
    }

    if (!profileNameRequirements.required) {
      setValidationError(t('auth.usernameRequired'))
      return
    }

    if (!profileNameRequirements.maxLength) {
      setValidationError(t('auth.usernameMax'))
      return
    }

    if (!formData.password) {
      setValidationError(t('auth.passwordRequired'))
      return
    }

    if (!passwordRequirements.minLength) {
      setValidationError(t('auth.passwordMin'))
      return
    }

    if (!passwordRequirements.uppercase) {
      setValidationError(t('auth.passwordUppercase'))
      return
    }

    if (!passwordRequirements.lowercase) {
      setValidationError(t('auth.passwordLowercase'))
      return
    }

    if (!passwordRequirements.number) {
      setValidationError(t('auth.passwordNumber'))
      return
    }

    if (!passwordRequirements.maxLength) {
      setValidationError(t('auth.passwordMax'))
      return
    }

    if (!passwordsMatch(formData.password, formData.confirmPassword)) {
      setValidationError(t('auth.passwordMismatch'))
      return
    }

    setIsLoading(true)

    try {
      await register(formData.email, formData.password, normalizeProfileName(formData.profileName))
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

          <div className="form-group">
            <label htmlFor="profileName" className="form-label">
              {t('auth.username')}
            </label>
            <input
              id="profileName"
              type="text"
              name="profileName"
              value={formData.profileName}
              onChange={handleChange}
              placeholder={t('auth.usernamePlaceholder')}
              className="form-input"
              disabled={isLoading}
              autoComplete="nickname"
            />
            <ul className="validation-checklist" aria-label={t('auth.usernameRequirements')}>
              {requirementItem('required', t('auth.usernameRequired'), profileNameRequirements.required)}
              {requirementItem('maxLength', t('auth.usernameMax'), profileNameRequirements.maxLength)}
            </ul>
          </div>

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
              autoComplete="new-password"
            />
            <ul className="validation-checklist" aria-label={t('auth.passwordRequirements')}>
              {requirementItem('required', t('auth.passwordRequired'), formData.password.length > 0)}
              {requirementItem('minLength', t('auth.passwordMin'), passwordRequirements.minLength)}
              {requirementItem('uppercase', t('auth.passwordUppercase'), passwordRequirements.uppercase)}
              {requirementItem('lowercase', t('auth.passwordLowercase'), passwordRequirements.lowercase)}
              {requirementItem('number', t('auth.passwordNumber'), passwordRequirements.number)}
              {requirementItem('maxLength', t('auth.passwordMax'), passwordRequirements.maxLength)}
            </ul>
          </div>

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
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? t('auth.creatingAccount') : t('auth.createAccount')}
          </button>
        </form>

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