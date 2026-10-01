import type { Exhibition, Country } from '../types'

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
    image: '/japan.png',
    description: '四季の風景と多彩な写真文化',
  },
  {
    id: 'USA',
    name: 'アメリカ',
    nameEn: 'USA',
    image: '/usa.png',
    description: '広大な風景と多様な都市文化',
  },
  {
    id: 'UK',
    name: 'イギリス',
    nameEn: 'United Kingdom',
    image: '/uk.png',
    description: '歴史ある街並みと現代の写真文化',
  },
  {
    id: 'GERMANY',
    name: 'ドイツ',
    nameEn: 'Germany',
    image: '/germany.png',
    description: '建築と文化に彩られた風景',
  },
  {
    id: 'AUSTRALIA',
    name: 'オーストラリア',
    nameEn: 'Australia',
    image: '/australia.png',
    description: '雄大な自然と海辺の風景',
  },
  {
    id: 'FRANCE',
    name: 'フランス',
    nameEn: 'France',
    image: '/france.png',
    description: '芸術と日常が息づく風景',
  },
  {
    id: 'ITALY',
    name: 'イタリア',
    nameEn: 'Italy',
    image: '/italy.png',
    description: '歴史的建築と豊かな光',
  },
  {
    id: 'NETHERLANDS',
    name: 'オランダ',
    nameEn: 'Netherlands',
    image: '/netherlands.png',
    description: '運河と街並みが織りなす風景',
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
  return mockExhibitions.filter(
    (ex) => ex.country === country && ex.category === category
  )
}