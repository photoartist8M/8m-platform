import type { LookV1 } from '../three/look/catalog'

export type Country =
  | 'JAPAN'
  | 'FRANCE'
  | 'ITALY'
  | 'USA'
  | 'GERMANY'
  | 'SPAIN'
  | 'UK'
  | 'CANADA'
  | 'AUSTRALIA'
  | 'NETHERLANDS'
export type Category = 'Gallery' | 'Dream'
export type BoothType = 'gallery' | 'dream'

export interface Exhibition {
  id: string
  title: string
  titleEn: string
  artist: string
  artistId: string
  country: Country
  category: Category
  location: string
  likeCount: number
  viewingTime: number
  thumbnailImage: string
  images: string[]
  description: string
  descriptionEn?: string
  boothType: BoothType
  featured?: boolean
  createdAt?: string
  updatedAt?: string
  isPublic?: boolean
  look?: LookV1 | null
  artworkTitles?: string[]
}

export interface CountryData {
  id: Country
  name: string
  nameEn: string
  image: string
  description?: string
}

export interface NavigationState {
  selectedCountry?: Country
  selectedCategory?: Category
  currentExhibitionId?: string
}

export interface UserSession {
  recentCountry?: Country
  recentCategory?: Category
  savedExhibitions?: string[]
  viewedExhibitions?: string[]
}