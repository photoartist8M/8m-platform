import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

interface Env {
  CLOUDFLARE_ACCOUNT_ID: string
  R2_ACCESS_KEY_ID: string
  R2_SECRET_ACCESS_KEY: string
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url)

    // CORS対応
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      })
    }

    // Presigned URL 生成エンドポイント
    if (url.pathname === '/api/upload-presigned-url' && request.method === 'POST') {
      try {
        const body = await request.json() as {
          filename: string
          contentType: string
          fileSize: number
        }

        const { filename, contentType, fileSize } = body

        // バリデーション
        if (!filename || !contentType || !fileSize) {
          return new Response(
            JSON.stringify({ error: 'Missing required fields' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          )
        }

        const missingSecrets = (['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'] as const)
          .filter((key) => !env[key]?.trim())
        if (missingSecrets.length > 0) {
          return new Response(
            JSON.stringify({ error: `Missing Worker secrets: ${missingSecrets.join(', ')}` }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          )
        }

        // R2 クライアント初期化
        const s3Client = new S3Client({
          region: 'auto',
          credentials: {
            accessKeyId: env.R2_ACCESS_KEY_ID,
            secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          },
          endpoint: `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          requestChecksumCalculation: 'WHEN_REQUIRED',
        })

        // ファイルキーを生成（タイムスタンプ + ランダム）
        const timestamp = Date.now()
        const random = Math.random().toString(36).substring(2, 15)
        const fileKey = `exhibitions/${timestamp}-${random}/${filename}`

        // PutObject コマンド
        const putCommand = new PutObjectCommand({
          Bucket: '8m-exhibitions',
          Key: fileKey,
          ContentType: contentType,
        })

        // Presigned URL を生成（1時間有効）
        const presignedUrl = await getSignedUrl(s3Client, putCommand, { expiresIn: 3600 })

        return new Response(
          JSON.stringify({
            presignedUrl,
            fileKey,
            bucketName: '8m-exhibitions',
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        )
      } catch (error) {
        console.error('Error generating presigned URL:', error)
        return new Response(
          JSON.stringify({ error: 'Failed to generate presigned URL' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
      }
    }

    // その他のルート
    return new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>