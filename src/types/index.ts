/**
 * 8M Platform Type Definitions
 */

export type Country = 'JAPAN' | 'FRANCE' | 'ITALY' | 'USA' | 'GERMANY' | 'SPAIN' | 'UK' | 'CANADA'
export type Category = 'Gallery' | 'Dream'
export type BoothType = 'gallery' | 'dream'

/**
 * 展示データの型定義
 */
export interface Exhibition {
  id: string
  title: string
  titleEn: string
  artist: string
  country: Country
  category: Category
  location: string
  viewCount: number
  viewingTime: number
  thumbnailImage: string
  images: string[]
  description: string
  descriptionEn?: string
  boothType: BoothType
  featured?: boolean
  createdAt?: string
}

/**
 * 国・地域データ
 */
export interface CountryData {
  id: Country
  name: string
  nameEn: string
  image: string
  description?: string
}

/**
 * ナビゲーション状態
 */
export interface NavigationState {
  selectedCountry?: Country
  selectedCategory?: Category
  currentExhibitionId?: string
}

/**
 * ユーザー履歴・セッション
 */
export interface UserSession {
  recentCountry?: Country
  recentCategory?: Category
  savedExhibitions?: string[]
  viewedExhibitions?: string[]
}