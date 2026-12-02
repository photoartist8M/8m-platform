import { Link } from 'react-router-dom'
import './billingPages.css'

export default function BillingSuccessPage() {
  return (
    <main className="billing-result-page">
      <section className="billing-result-card">
        <p className="billing-eyebrow">8M BILLING</p>
        <h1>お申し込みありがとうございます</h1>
        <p>決済が完了しました。プラン情報は反映まで少し時間がかかる場合があります。</p>
        <Link className="billing-action" to="/my-exhibitions">マイ展示を見る</Link>
      </section>
    </main>
  )
}
