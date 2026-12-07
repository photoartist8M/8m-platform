import { createClient } from '@supabase/supabase-js'
import type { Exhibition, Country, Category } from '../types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. ' +
    'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// Supabase public.users テーブルのスキーマに合わせた型定義
export type User = {
  id: string
  email: string
  profile_name?: string | null
  avatar_url?: string | null
  bio?: string | null
  status?: string | null
  tier?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export type AuthResponse = {
  user: User | null
  error: Error | null
}
// ========== Exhibition Functions ==========

/**
 * 展示情報を取得（IDで）
 * exhibition_spaces + media + users をJOIN
 */
export const fetchExhibitionById = async (id: string): Promise<Exhibition | null> => {
  try {
    // exhibition_spaces から展示情報を取得
    const { data: exhibition, error: exhibitionError } = await supabase
      .from('exhibition_spaces')
      .select('*')
      .eq('id', id)
      .single()

    if (exhibitionError || !exhibition) {
      console.error('Exhibition not found:', exhibitionError)
      return null
    }

    // user_id から アーティスト情報を取得
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('profile_name')
      .eq('id', exhibition.user_id)
      .single()

    if (userError) {
      console.error('User not found:', userError)
      return null
    }

    // exhibition_id から 画像を取得（order_index でソート）
    const { data: mediaItems, error: mediaError } = await supabase
      .from('media')
      .select('image_url, title')
      .eq('exhibition_id', id)
      .order('order_index', { ascending: true })

    if (mediaError) {
      console.error('Media fetch error:', mediaError)
      return null
    }

    // Exhibition型に変換
    const result: Exhibition = {
      id: exhibition.id,
      title: exhibition.title,
      titleEn: exhibition.title, // titleEn がなければ title を使う
      artist: user.profile_name || 'Unknown',
      artistId: exhibition.user_id,
      country: exhibition.country as Country,
      category: exhibition.category as Category,
      location: exhibition.space_name || 'Unknown',
      likeCount: exhibition.like_count || 0,
      viewingTime: exhibition.viewing_time || 0,
      thumbnailImage: mediaItems.length > 0 ? mediaItems[0].image_url : '',
      images: mediaItems.map((item) => item.image_url),
      artworkTitles: mediaItems.map((item) => item.title),
      description: exhibition.description || '',
      descriptionEn: exhibition.description, // 別カラムなければ同じものを使う
      boothType: exhibition.category === 'Dream' ? 'dream' : 'gallery',
      featured: false,
      createdAt: exhibition.created_at,
      updatedAt: exhibition.updated_at,
      isPublic: exhibition.is_public,
      look: exhibition.look,
    }

    return result
  } catch (error) {
    console.error('fetchExhibitionById error:', error)
    return null
  }
}

/**
 * 国とカテゴリで展示一覧を取得
 */
export const fetchExhibitionsByCountryAndCategory = async (
  country: Country,
  category: Category
): Promise<Exhibition[]> => {
  try {
    // exhibition_spaces から条件に合う展示を取得
    const { data: exhibitions, error: exhibitionError } = await supabase
      .from('exhibition_spaces')
      .select('*')
      .eq('country', country)
      .eq('category', category)
      .eq('is_public', true)
      .order('created_at', { ascending: false })

    if (exhibitionError || !exhibitions) {
      console.error('Exhibition list fetch error:', exhibitionError)
      return []
    }

    // 各展示についてユーザー情報と画像を取得
    const results: Exhibition[] = []

    for (const exhibition of exhibitions) {
      const { data: user } = await supabase
        .from('users')
        .select('profile_name')
        .eq('id', exhibition.user_id)
        .single()

      const { data: mediaItems } = await supabase
        .from('media')
        .select('image_url')
        .eq('exhibition_id', exhibition.id)
        .order('order_index', { ascending: true })
        .limit(1) // サムネイル用に最初の画像だけ取得

      const exhibitionData: Exhibition = {
        id: exhibition.id,
        title: exhibition.title,
        titleEn: exhibition.title,
        artist: user?.profile_name || 'Unknown',
        artistId: exhibition.user_id,
        country: exhibition.country as Country,
        category: exhibition.category as Category,
        location: exhibition.space_name || 'Unknown',
        likeCount: exhibition.like_count || 0,
        viewingTime: exhibition.viewing_time || 0,
        thumbnailImage:
          mediaItems && mediaItems.length > 0
            ? mediaItems[0].image_url
            : 'https://via.placeholder.com/600x400?text=No+Image',
        images: mediaItems?.map((item) => item.image_url) || [],
        description: exhibition.description || '',
        descriptionEn: exhibition.description,
        boothType: exhibition.category === 'Dream' ? 'dream' : 'gallery',
        featured: false,
        createdAt: exhibition.created_at,
        updatedAt: exhibition.updated_at,
        isPublic: exhibition.is_public,
      }

      results.push(exhibitionData)
    }

    return results
  } catch (error) {
    console.error('fetchExhibitionsByCountryAndCategory error:', error)
    return []
  }
}

export const fetchPublicExhibitionCountByCountry = async (country: Country): Promise<number> => {
  const { count, error } = await supabase
    .from('exhibition_spaces')
    .select('id', { count: 'exact', head: true })
    .eq('country', country)
    .eq('is_public', true)

  if (error) {
    throw error
  }
  if (count === null) {
    throw new Error(`Could not count public exhibitions for ${country}`)
  }

  return count
}

/**
 * フィーチャー済み展示を取得（TopPage用）
 */
export const fetchFeaturedExhibitions = async (): Promise<Exhibition[]> => {
  try {
    const { data: exhibitions, error: exhibitionError } = await supabase
      .from('exhibition_spaces')
      .select('*')
      .eq('is_public', true)
      .order('like_count', { ascending: false })
      .limit(6)

    if (exhibitionError || !exhibitions) {
      return []
    }

    const results: Exhibition[] = []

    for (const exhibition of exhibitions) {
      const { data: user } = await supabase
        .from('users')
        .select('profile_name')
        .eq('id', exhibition.user_id)
        .single()

      const { data: mediaItems } = await supabase
        .from('media')
        .select('image_url')
        .eq('exhibition_id', exhibition.id)
        .order('order_index', { ascending: true })
        .limit(1)

      const exhibitionData: Exhibition = {
        id: exhibition.id,
        title: exhibition.title,
        titleEn: exhibition.title,
        artist: user?.profile_name || 'Unknown',
        artistId: exhibition.user_id,
        country: exhibition.country as Country,
        category: exhibition.category as Category,
        location: exhibition.space_name || 'Unknown',
        likeCount: exhibition.like_count || 0,
        viewingTime: exhibition.viewing_time || 0,
        thumbnailImage:
          mediaItems && mediaItems.length > 0
            ? mediaItems[0].image_url
            : 'https://via.placeholder.com/600x400?text=No+Image',
        images: mediaItems?.map((item) => item.image_url) || [],
        description: exhibition.description || '',
        descriptionEn: exhibition.description,
        boothType: exhibition.category === 'Dream' ? 'dream' : 'gallery',
        featured: true,
        createdAt: exhibition.created_at,
        updatedAt: exhibition.updated_at,
        isPublic: exhibition.is_public,
      }

      results.push(exhibitionData)
    }

    return results
  } catch (error) {
    console.error('fetchFeaturedExhibitions error:', error)
    return []
  }
}