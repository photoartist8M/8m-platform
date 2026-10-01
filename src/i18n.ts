import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enTranslation from './locales/en/translation.json'
import deTranslation from './locales/de/translation.json'
import frTranslation from './locales/fr/translation.json'
import itTranslation from './locales/it/translation.json'
import jaTranslation from './locales/ja/translation.json'
import nlTranslation from './locales/nl/translation.json'

export const supportedLanguages = ['ja', 'en', 'fr', 'de', 'it', 'nl'] as const
export type SupportedLanguage = (typeof supportedLanguages)[number]

const savedLanguage = localStorage.getItem('8m-language')
const initialLanguage: SupportedLanguage = supportedLanguages.includes(savedLanguage as SupportedLanguage)
  ? savedLanguage as SupportedLanguage
  : 'ja'
document.documentElement.lang = initialLanguage

i18n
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
    lng: initialLanguage,
    fallbackLng: 'ja',
    supportedLngs: [...supportedLanguages],
    load: 'languageOnly',
    parseMissingKeyHandler: () => '',
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n