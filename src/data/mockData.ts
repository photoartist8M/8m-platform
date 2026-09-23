import type { Exhibition, Country, CountryData } from '../types'

export const mockExhibitions: Exhibition[] = [
  {
    id: 'jp-gallery-001',
    title: 'Cherry Blossoms',
    titleEn: 'Poetry of Cherry Blossoms',
    artist: 'Aya Tanaka',
    country: 'JAPAN',
    category: 'Gallery',
    location: 'Tokyo',
    viewCount: 256,
    viewingTime: 12,
    thumbnailImage: 'https://images.unsplash.com/photo-1522383507105-a5a0e5c1b4b0?w=800',
    images: ['https://images.unsplash.com/photo-1522383507105-a5a0e5c1b4b0?w=1200'],
    description: 'Beautiful spring exhibition in Tokyo.',
    boothType: 'gallery',
    featured: true,
  },
  {
    id: 'jp-dream-001',
    title: 'Beyond Light',
    titleEn: 'Beyond the Light',
    artist: 'Mika Watanabe',
    country: 'JAPAN',
    category: 'Dream',
    location: 'Hokkaido',
    viewCount: 312,
    viewingTime: 7,
    thumbnailImage: 'https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=800',
    images: ['https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=1200'],
    description: 'Immersive light exhibition.',
    boothType: 'dream',
    featured: true,
  },
]

export const mockCountries = [
  {
    id: 'JAPAN',
    name: '日本',
    nameEn: 'Japan',
    image: '/country-images/japan.webp',
  },
  {
    id: 'USA',
    name: 'アメリカ',
    nameEn: 'USA',
    image: '/country-images/usa.webp',
  },
  {
    id: 'UK',
    name: 'イギリス',
    nameEn: 'United Kingdom',
    image: '/country-images/uk.webp',
  },
  {
    id: 'GERMANY',
    name: 'ドイツ',
    nameEn: 'Germany',
    image: '/country-images/germany.webp',
  },
  {
    id: 'AUSTRALIA',
    name: 'オーストラリア',
    nameEn: 'Australia',
    image: '/country-images/australia.webp',
  },
  {
    id: 'FRANCE',
    name: 'フランス',
    nameEn: 'France',
    image: '/country-images/france.webp',
  },
  {
    id: 'ITALY',
    name: 'イタリア',
    nameEn: 'Italy',
    image: '/country-images/italy.webp',
  },
  {
    id: 'NETHERLANDS',
    name: 'オランダ',
    nameEn: 'Netherlands',
    image: '/country-images/netherlands.webp',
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