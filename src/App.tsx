import { useState, useEffect } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import './App.css'

function App() {
  const [boothCount, setBoothCount] = useState(1)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    // URL から session_id を取得（決済完了時の確認用）
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    
    if (sessionId) {
      setMessage(`✅ 決済が完了しました！Session ID: ${sessionId}`)
      // 3秒後にクエリを削除
      setTimeout(() => {
        window.history.replaceState({}, document.title, window.location.pathname)
      }, 3000)
    }
  }, [])

  const handleCheckout = async () => {
    setLoading(true)
    setMessage('')

    try {
      // Supabase Auth からユーザートークンを取得
      // 注：実装には Supabase useAuth() などが必要
      const token = localStorage.getItem('supabase_auth_token')
      
      if (!token) {
        setMessage('❌ ユーザーが認証されていません')
        setLoading(false)
        return
      }

      // Edge Function を呼び出し
      const response = await fetch(
        'https://mqmftewxndygkvapxrmv.supabase.co/functions/v1/create-checkout-session',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            booth_count: boothCount,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setMessage(`❌ エラー: ${data.error || 'チェックアウト作成失敗'}`)
        setLoading(false)
        return
      }

      // Stripe Checkout にリダイレクト
      const stripe = await loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
      if (stripe && data.url) {
        window.location.href = data.url
      } else {
        setMessage('❌ Stripe チェックアウト URL の生成に失敗しました')
      }
    } catch (error) {
      console.error('Error:', error)
      setMessage('❌ エラーが発生しました')
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '40px' }}>
      <h1>📸 8M - Photo Artist Platform</h1>
      <p>フォトアーティスト向け3D展示プラットフォーム</p>

      <section style={{ marginTop: '40px', padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
        <h2>➕ 追加ブース購入</h2>
        <p>¥1,200 / ブース</p>

        <div style={{ marginBottom: '20px' }}>
          <label>
            購入ブース数：
            <input
              type="number"
              min="1"
              max="10"
              value={boothCount}
              onChange={(e) => setBoothCount(parseInt(e.target.value))}
              style={{ marginLeft: '10px', padding: '5px' }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <p>合計金額: ¥{(1200 * boothCount).toLocaleString()}</p>
        </div>

        <button
          onClick={handleCheckout}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#6366f1',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.5 : 1,
          }}
        >
          {loading ? '処理中...' : 'Stripe で支払う'}
        </button>

        {message && (
          <p
            style={{
              marginTop: '20px',
              padding: '10px',
              backgroundColor: message.includes('✅') ? '#d1fae5' : '#fee2e2',
              borderRadius: '4px',
            }}
          >
            {message}
          </p>
        )}
      </section>

      <section style={{ marginTop: '40px', padding: '20px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
        <h2>📝 開発情報</h2>
        <ul>
          <li>React + Vite + TypeScript</li>
          <li>Supabase Edge Functions</li>
          <li>Stripe Checkout Integration</li>
        </ul>
      </section>
    </div>
  )
}

export default App