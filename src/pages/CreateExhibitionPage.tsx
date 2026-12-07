import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useEntitlements } from '../hooks/useEntitlements'
import { supabase } from '../lib/supabase'
import GalleryViewer from '../three/gallery/GalleryViewer'
import GalleryLookPanel from '../three/gallery/GalleryLookPanel'
import { DEFAULT_LOOK, toLookV1, type GalleryLook } from '../three/gallery/galleryLook'
import '../styles/pages/createExhibitionPage.css'

interface ExhibitionFormData {
  title: string
  description: string
  templateType: 'Gallery' | 'Dream'
  images: File[]
}

const MAX_FILE_SIZE = 10 * 1024 * 1024

export default function CreateExhibitionPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { user } = useAuth()
  const userId = user?.id
  const {
    plan,
    loading: entitlementsLoading,
    error: entitlementsError,
  } = useEntitlements()

  const [formData, setFormData] = useState<ExhibitionFormData>({
    title: '',
    description: '',
    templateType: 'Gallery',
    images: [],
  })

  const [previews, setPreviews] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [existingBoothCount, setExistingBoothCount] = useState<number | null>(null)
  const [boothCountError, setBoothCountError] = useState<string | null>(null)
  const [step, setStep] = useState<1 | 2 | 3>(1)

  // 空間の見た目（壁・額縁・マット・照明）。3Dプレビューに即時反映される
  const [look, setLook] = useState<GalleryLook>(DEFAULT_LOOK)
  const previewLook = useMemo(() => toLookV1(look), [look])
  const previewArtworkTitles = useMemo(
    () => formData.images.map((image) => image.name.replace(/\.[^.]+$/, '')),
    [formData.images],
  )

  useEffect(() => {
    let cancelled = false

    const loadBoothCount = async () => {
      if (!userId) {
        setExistingBoothCount(null)
        return
      }

      const { count, error: countError } = await supabase
        .from('exhibition_spaces')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)

      if (cancelled) return
      if (countError) {
        setBoothCountError(countError.message)
      } else {
        setExistingBoothCount(count ?? 0)
      }
    }

    void loadBoothCount()
    return () => {
      cancelled = true
    }
  }, [userId])

  // ハンドラー: テキスト入力
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  // ハンドラー: テンプレート選択
  const handleTemplateChange = (template: 'Gallery' | 'Dream') => {
    setFormData(prev => ({ ...prev, templateType: template }))
  }

  // ハンドラー: 画像選択
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (!files) return

    const newImages = Array.from(files)
    setFormData(prev => ({ ...prev, images: [...prev.images, ...newImages] }))

    // プレビュー生成
    newImages.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          setPreviews(prev => [...prev, event.target!.result as string])
        }
      }
      reader.readAsDataURL(file)
    })
  }

  // ハンドラー: 画像削除
  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }))
    setPreviews(prev => prev.filter((_, i) => i !== index))
  }

  const validateDetailsAndImages = () => {
    if (!formData.title.trim()) {
      setError('タイトルを入力してください')
      return false
    }

    if (formData.images.length === 0) {
      setError('少なくとも1つの画像を選択してください')
      return false
    }

    if (!plan) {
      setError(entitlementsError || 'プラン情報を読み込めませんでした')
      return false
    }

    if (formData.images.length > plan.max_images) {
      setError(`画像は最大${plan.max_images}枚までです`)
      return false
    }

    if (formData.images.some((file) => !file.type.startsWith('image/'))) {
      setError('画像ファイルを選択してください')
      return false
    }

    if (formData.images.some((file) => file.size > MAX_FILE_SIZE)) {
      setError('画像は1枚あたり10MB以下にしてください')
      return false
    }

    setError('')
    return true
  }

  const handleNext = () => {
    setError('')
    if (step === 1) {
      if (!plan || entitlementsLoading) {
        setError(entitlementsError || 'プラン情報を読み込み中です')
        return
      }
      if (boothCountError) {
        setError(boothCountError)
        return
      }
      if (existingBoothCount === null) {
        setError('ブース数を確認できませんでした')
        return
      }
      if (existingBoothCount >= plan.max_booths) {
        setError(`このプランで作成できるブースは${plan.max_booths}件までです`)
        return
      }
      setStep(2)
    } else if (step === 2 && validateDetailsAndImages()) {
      setStep(3)
    }
  }

  const handlePrevious = () => {
    setError('')
    setStep(step === 3 ? 2 : 1)
  }

  // ハンドラー: 展示作成
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      setError('ログインが必要です')
      return
    }

    if (!validateDetailsAndImages()) return

    setLoading(true)
    setError('')

    try {
      if (!plan) throw new Error(entitlementsError || 'プラン情報を読み込めませんでした')

      const { count: currentBoothCount, error: countError } = await supabase
        .from('exhibition_spaces')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)

      if (countError) throw countError
      if ((currentBoothCount ?? 0) >= plan.max_booths) {
        throw new Error(`このプランで作成できるブースは${plan.max_booths}件までです`)
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!session) throw new Error('ログインが必要です')

      // 画像を R2 にアップロード
      const uploadedImages: Array<{ url: string; filename: string }> = []

      for (const file of formData.images) {
        // Worker に presigned URL をリクエスト
        const presignedResponse = await fetch('/api/upload-presigned-url', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            filename: file.name,
            contentType: file.type,
            fileSize: file.size,
          }),
        })

        if (!presignedResponse.ok) {
          const responseBody = await presignedResponse.json() as { error?: string }
          throw new Error(responseBody.error || 'Presigned URL 取得に失敗しました')
        }

        const { presignedUrl, fileKey } = await presignedResponse.json() as {
          presignedUrl: string
          fileKey: string
        }

        // R2 に直接アップロード
        const uploadResponse = await fetch(presignedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        })

        if (!uploadResponse.ok) {
          throw new Error(`画像アップロードに失敗しました: ${file.name}`)
        }

        // R2 の公開 URL を構築
        const r2Url = `${import.meta.env.VITE_R2_PUBLIC_BASE_URL}/${fileKey}`
        uploadedImages.push({ url: r2Url, filename: file.name })
      }

      // Supabase に exhibition_spaces を作成
      const { data: exhibition, error: exhibitionError } = await supabase
        .from('exhibition_spaces')
        .insert({
          user_id: user.id,
          space_name: formData.title,
          title: formData.title,
          description: formData.description,
          template_type: formData.templateType,
          category: formData.templateType,
          is_public: false,
          country: 'JAPAN', // デフォルト
        })
        .select()
        .single()

      if (exhibitionError) throw exhibitionError
      if (!exhibition) throw new Error('展示の作成に失敗しました')

      // Supabase に media を作成
      const mediaInserts = uploadedImages.map((img, index) => ({
        exhibition_id: exhibition.id,
        image_url: img.url,
        title: img.filename,
        order_index: index,
      }))

      const { error: mediaError } = await supabase
        .from('media')
        .insert(mediaInserts)

      if (mediaError) throw mediaError

      const { data: publishedExhibition, error: publishError } = await supabase
        .from('exhibition_spaces')
        .update({ is_public: true })
        .eq('id', exhibition.id)
        .select('id')
        .single()

      if (publishError) throw publishError
      if (!publishedExhibition) throw new Error('展示の公開に失敗しました')

      // 成功時は詳細ページへ移動
      navigate(`/exhibition/${exhibition.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '予期しないエラーが発生しました')
      console.error('Exhibition creation error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="create-exhibition-page">
      <div className="create-exhibition-container">
        <h1>{t('createExhibition.title', '展示を作成')}</h1>

        <p>ステップ {step} / 3</p>
        {(error || entitlementsError || boothCountError) && (
          <div className="error-message">{error || entitlementsError || boothCountError}</div>
        )}

        <form onSubmit={handleSubmit} className="create-exhibition-form">
          {step === 1 && (
            <>
              <div className="form-group">
                <label>{t('createExhibition.template', 'テンプレート')}</label>
                {plan && (
                  <p>
                    現在の展示数: {existingBoothCount ?? '読み込み中'} / {plan.max_booths} 件
                  </p>
                )}
                <div className="template-selection">
                  <button
                    type="button"
                    className={`template-btn ${formData.templateType === 'Gallery' ? 'active' : ''}`}
                    onClick={() => handleTemplateChange('Gallery')}
                    disabled={loading}
                  >
                    Gallery
                  </button>
                  <button
                    type="button"
                    className={`template-btn ${formData.templateType === 'Dream' ? 'active' : ''}`}
                    onClick={() => handleTemplateChange('Dream')}
                    disabled={loading}
                  >
                    Dream
                  </button>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
                  {t('common.cancel', 'キャンセル')}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={entitlementsLoading || existingBoothCount === null || !plan}
                  className="btn-primary"
                >
                  次へ
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="form-group">
                <label htmlFor="title">{t('common.title', 'タイトル')}</label>
                <input
                  id="title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="展示のタイトルを入力"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">{t('common.description', '説明')}</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="展示の説明を入力"
                  disabled={loading}
                  rows={4}
                />
              </div>

              <div className="form-group">
                <label htmlFor="images">{t('createExhibition.images', '画像を選択')}</label>
                <input
                  id="images"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={loading}
                />
                <p className="hint">
                  1枚あたり最大10MB、最大{plan?.max_images ?? '...'}枚
                </p>
              </div>

              {previews.length > 0 && (
                <div className="preview-gallery">
                  <h3>プレビュー</h3>
                  <div className="preview-grid">
                    {previews.map((preview, index) => (
                      <div key={index} className="preview-item">
                        <img src={preview} alt={`Preview ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          disabled={loading}
                          className="remove-btn"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {previews.length > 0 && (
                <div className="form-group">
                  <h3>空間の見た目</h3>
                  <GalleryLookPanel look={look} onChange={setLook} />
                  <GalleryViewer
                    images={previews}
                    look={previewLook}
                    title={formData.title}
                    artist={user?.profile_name ?? ''}
                    captions={previewArtworkTitles}
                  />
                </div>
              )}

              <div className="form-actions">
                <button type="button" onClick={handlePrevious} disabled={loading} className="btn-secondary">
                  戻る
                </button>
                <button type="button" onClick={handleNext} disabled={loading} className="btn-primary">
                  次へ
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <section className="form-group" aria-label="公開内容の確認">
                <h2>内容を確認して公開</h2>
                <p><strong>テンプレート:</strong> {formData.templateType}</p>
                <p><strong>タイトル:</strong> {formData.title}</p>
                <p><strong>説明:</strong> {formData.description || '（未入力）'}</p>
                <p><strong>画像:</strong> {formData.images.length}枚</p>
                <div className="preview-grid">
                  {previews.map((preview, index) => (
                    <div key={index} className="preview-item">
                      <img src={preview} alt={`公開する画像 ${index + 1}`} />
                    </div>
                  ))}
                </div>
              </section>

              <div className="form-actions">
                <button type="button" onClick={handlePrevious} disabled={loading} className="btn-secondary">
                  戻る
                </button>
                <button type="submit" disabled={loading} className="btn-primary">
                  {loading ? '公開中...' : '確認して公開'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}