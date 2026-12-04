import type { Exhibition, Country, CountryData } from '../types'

export const mockExhibitions: Exhibition[] = [
  {
    id: 'jp-gallery-001',
    title: 'Cherry Blossoms',
    titleEn: 'Poetry of Cherry Blossoms',
    artist: 'Aya Tanaka',
    artistId: 'user-001',
    country: 'JAPAN',
    category: 'Gallery',
    location: 'Tokyo',
    likeCount: 256,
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
    artistId: 'user-002',
    country: 'JAPAN',
    category: 'Dream',
    location: 'Hokkaido',
    likeCount: 312,
    viewingTime: 7,
    thumbnailImage: 'https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=800',
    images: ['https://images.unsplash.com/photo-1500375592092-40eb0a37ed47?w=1200'],
    description: 'Immersive light exhibition.',
    boothType: 'dream',
    featured: true,
  },
]

export const mockCountries: CountryData[] = [
  {
    id: 'JAPAN',
    name: '日本',
    nameEn: 'Japan',
    image: `${import.meta.env.BASE_URL}japan.png`,
    description: '日本の歴史と美しい景観',
  },
  {
    id: 'USA',
    name: 'アメリカ',
    nameEn: 'USA',
    image: `${import.meta.env.BASE_URL}usa.png`,
    description: 'アメリカの広大な大地と文化',
  },
  {
    id: 'UK',
    name: 'イギリス',
    nameEn: 'United Kingdom',
    image: `${import.meta.env.BASE_URL}uk.png`,
    description: 'イギリスの歴史と文化',
  },
  {
    id: 'GERMANY',
    name: 'ドイツ',
    nameEn: 'Germany',
    image: `${import.meta.env.BASE_URL}germany.png`,
    description: 'ドイツの文化と芸術',
  },
  {
    id: 'FRANCE',
    name: 'フランス',
    nameEn: 'France',
    image: `${import.meta.env.BASE_URL}france.png`,
    description: 'フランスの芸術と文化',
  },
  {
    id: 'ITALY',
    name: 'イタリア',
    nameEn: 'Italy',
    image: `${import.meta.env.BASE_URL}italy.png`,
    description: 'イタリアの歴史と美',
  },
  {
    id: 'SPAIN',
    name: 'スペイン',
    nameEn: 'Spain',
    image: `${import.meta.env.BASE_URL}spain.png`,
    description: 'スペインの情熱と文化',
  },
  {
    id: 'CANADA',
    name: 'カナダ',
    nameEn: 'Canada',
    image: `${import.meta.env.BASE_URL}canada.png`,
    description: 'カナダの自然と文化',
  },
  {
    id: 'AUSTRALIA',
    name: 'オーストラリア',
    nameEn: 'Australia',
    image: `${import.meta.env.BASE_URL}australia.png`,
    description: 'オーストラリアの自然と文化',
  },
  {
    id: 'NETHERLANDS',
    name: 'オランダ',
    nameEn: 'Netherlands',
    image: `${import.meta.env.BASE_URL}netherlands.png`,
    description: 'オランダの街並みと文化',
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