import { Exhibition, Country, CountryData } from '../types'

/**
 * モック展示データ
 */
export const mockExhibitions: Exhibition[] = [
  {
    id: 'jp-gallery-001',
    title: '桜の詩',
    titleEn: 'Poetry of Cherry Blossoms',
    artist: 'Aya Tanaka',
    country: 'JAPAN',
    category: 'Gallery',
    location: '東京',
    viewCount: 256,
    viewingTime: 12,
    thumbnailImage: 'https://images.unsplash.com/photo-1522383507105-a5a0e5c1b4b0?w=800',
    images: ['https://images.unsplash.com/photo-1522383507105-a5a0e5c1b4b0?w=1200'],
    description: '東京の春を描いた写真展。',
    boothType: 'gallery',
    featured: true,
  },
  {
    id: 'jp-dream-001',
    title: '光の向こうへ',
    titleEn: 'Beyond the Light',
    artist: 'Mika Watanabe',
    country: 'JAPAN',
    category: 'Dream',
    location: '北海道',
    viewCount: 312,
    viewingTime: 7,
    thumbnailImage: 'https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=800',
    images: ['https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=1200'],
    description: '光と色が織りなす幻想的な世界。',
    boothType: 'dream',
    featured: true,
  },
]

/**
 * モック国・地域データ
 */
export const mockCountries: CountryData[] = [
  {
    id: 'JAPAN',
    name: '日本',
    nameEn: 'Japan',
    image: 'https://images.unsplash.com/photo-1522383507105-a5a0e5c1b4b0?w=1200',
    description: '古来の伝統と現代の融合'
  },
  {
    id: 'FRANCE',
    name: 'フランス',
    nameEn: 'France',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200',
    description: 'アートと文化の中心'
  },
]

export const getFeaturedExhibitions = (): Exhibition[] => {
  return mockExhibitions.filter((ex) => ex.featured)
}

export const getExhibitionById = (id: string): Exhibition | undefined => {
  return mockExhibitions.find((ex) => ex.id === id)
}

export const getExhibitionsByCountryAndCategory = (
  country: Country,
  category: 'Gallery' | 'Dream'
): Exhibition[] => {
  return mockExhibitions.filter((ex) => ex.country === country && ex.category === category)
}