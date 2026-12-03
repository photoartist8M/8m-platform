import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import enTranslation from './locales/en/translation.json'
import deTranslation from './locales/de/translation.json'
import frTranslation from './locales/fr/translation.json'
import itTranslation from './locales/it/translation.json'
import jaTranslation from './locales/ja/translation.json'
import nlTranslation from './locales/nl/translation.json'

export const supportedLanguages = ['ja', 'en', 'fr', 'de', 'it', 'nl'] as const
export type SupportedLanguage = (typeof supportedLanguages)[number]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const getMissingKeys = (
  fallback: Record<string, unknown>,
  translation: Record<string, unknown>,
  prefix = '',
): string[] =>
  Object.entries(fallback).flatMap(([key, fallbackValue]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key
    const translatedValue = translation[key]

    if (typeof fallbackValue === 'string') {
      return typeof translatedValue === 'string' && translatedValue.length > 0
        ? []
        : [fullKey]
    }

    if (isRecord(fallbackValue)) {
      return getMissingKeys(
        fallbackValue,
        isRecord(translatedValue) ? translatedValue : {},
        fullKey,
      )
    }

    return []
  })

const warnedMissingKeys = new Set<string>()
const warnMissingTranslations = (language: string) => {
  if (!import.meta.env.DEV) return

  const languageCode = language.split('-')[0]
  if (languageCode === 'ja') return

  const fallback = i18n.getResourceBundle('ja', 'translation')
  const translation = i18n.getResourceBundle(languageCode, 'translation')
  if (!isRecord(fallback) || !isRecord(translation)) return

  for (const key of getMissingKeys(fallback, translation)) {
    const warningKey = `${languageCode}:${key}`
    if (warnedMissingKeys.has(warningKey)) continue
    warnedMissingKeys.add(warningKey)
    console.warn(`[i18n] Missing translation for "${key}" in ${languageCode}; using Japanese fallback.`)
  }
}

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
  warnMissingTranslations(language)
})

const initialization = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      fr: { translation: frTranslation },
      de: { translation: deTranslation },
      it: { translation: itTranslation },
      ja: { translation: jaTranslation },
      nl: { translation: nlTranslation },
    },
    fallbackLng: 'ja',
    supportedLngs: [...supportedLanguages],
    load: 'languageOnly',
    returnEmptyString: false,
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: import.meta.env.DEV
      ? (languages, namespace, key) => {
          console.warn(`[i18n] Missing translation for "${key}" in ${namespace} (${languages.join(', ')})`)
        }
      : undefined,
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: '8m-language',
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  })

void initialization.then(() => {
  const language = i18n.resolvedLanguage ?? i18n.language ?? 'ja'
  document.documentElement.lang = language
  warnMissingTranslations(language)
})

export default i18n