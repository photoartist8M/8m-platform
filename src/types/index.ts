export type Country = 'JAPAN' | 'FRANCE' | 'ITALY' | 'USA' | 'GERMANY' | 'SPAIN' | 'UK' | 'CANADA'
export type Category = 'Gallery' | 'Dream'
export type BoothType = 'gallery' | 'dream'

export interface Exhibition {
  id: string
  title: string
  titleEn: string
  artist: string
  artistId: string  // ← 追加（user_id）
  country: Country
  category: Category
  location: string
  likeCount: number  // ← viewCount → likeCount に変更
  viewingTime: number
  thumbnailImage: string
  images: string[]
  description: string
  descriptionEn?: string
  boothType: BoothType
  featured?: boolean
  createdAt?: string
  updatedAt?: string  // ← 追加
  isPublic?: boolean  // ← 追加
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
