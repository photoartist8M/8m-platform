import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './profilePage.css'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, logout, loading } = useAuth()

  // ログインしていなければリダイレクト
  if (!loading && !user) {
    navigate('/login')
    return null
  }

  if (loading) {
    return (
      <div className="profile-container">
        <div className="loading">読み込み中...</div>
      </div>
    )
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-card">
          {/* ヘッダー */}
          <div className="profile-header">
            <button 
              className="back-button"
              onClick={() => navigate('/')}
              style={{ fontSize: '1.2rem', cursor: 'pointer', border: 'none', background: 'none', color: '#00d9ff', textShadow: '0 0 10px rgba(0, 217, 255, 0.3)' }}
            >
              ← ホームに戻る
            </button>
          </div>

          {/* プロフィール情報 */}
          <div className="profile-content">
            {/* アバター */}
            <div className="profile-avatar">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="プロフィール画像" />
              ) : (
                <div className="avatar-placeholder">👤</div>
              )}
            </div>

            {/* ユーザー情報 */}
            <div className="profile-info">
              <h1 className="profile-username">
                {user?.profile_name || 'ユーザー'}
              </h1>
              
              <div className="profile-detail">
                <span className="label">📧 メールアドレス</span>
                <span className="value">{user?.email}</span>
              </div>

              {user?.bio && (
                <div className="profile-detail">
                  <span className="label">📝 自己紹介</span>
                  <span className="value">{user.bio}</span>
                </div>
              )}

              {user?.status && (
                <div className="profile-detail">
                  <span className="label">🔔 ステータス</span>
                  <span className="value">{user.status}</span>
                </div>
              )}

              {user?.tier && (
                <div className="profile-detail">
                  <span className="label">⭐ プラン</span>
                  <span className="value">{user.tier}</span>
                </div>
              )}
            </div>

            {/* ボタン */}
            <div className="profile-actions">
              <button
                className="primary-button create-button"
                onClick={() => navigate('/create-exhibition')}
              >
                ✨ 展示を作成
              </button>

              <button
                className="primary-button edit-button"
                onClick={() => navigate('/profile/edit')}
              >
                ✎ プロフィール編集
              </button>

              <button
                className="danger-button logout-button"
                onClick={handleLogout}
              >
                🚪 ログアウト
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}