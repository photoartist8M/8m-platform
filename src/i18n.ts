import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// 翻訳ファイルを直接インポート（型定義も同時）
const enTranslation = {
  "header": {
    "logo": "8M",
    "login": "Login",
    "register": "Sign Up"
  },
  "hero": {
    "title": "Photos Become Space.",
    "subtitle": "Experience the world's photo exhibitions.",
    "exploreButton": "Explore"
  },
  "countries": {
    "japan": "Japan",
    "usa": "USA",
    "uk": "United Kingdom",
    "germany": "Germany",
    "australia": "Australia",
    "france": "France",
    "italy": "Italy",
    "netherlands": "Netherlands"
  },
  "sections": {
    "featured": "Featured Exhibitions",
    "artists": "Artists",
    "viewGallery": "View Gallery",
    "exploreMore": "Explore More"
  },
  "language": {
    "ja": "日本語",
    "en": "English"
  }
}

const jaTranslation = {
  "header": {
    "logo": "8M",
    "login": "ログイン",
    "register": "登録"
  },
  "hero": {
    "title": "写真が空間になる。",
    "subtitle": "世界の写真展を、体験しよう。",
    "exploreButton": "探索する"
  },
  "countries": {
    "japan": "日本",
    "usa": "アメリカ",
    "uk": "イギリス",
    "germany": "ドイツ",
    "australia": "オーストラリア",
    "france": "フランス",
    "italy": "イタリア",
    "netherlands": "オランダ"
  },
  "sections": {
    "featured": "企画展示",
    "artists": "アーティスト",
    "viewGallery": "ギャラリーを見る",
    "exploreMore": "もっと探す"
  },
  "language": {
    "ja": "日本語",
    "en": "English"
  }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      ja: { translation: jaTranslation },
    },
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n