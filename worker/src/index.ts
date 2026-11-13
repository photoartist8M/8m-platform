import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export interface Env {
  CLOUDFLARE_ACCOUNT_ID: string
  R2_ACCESS_KEY_ID: string
  R2_SECRET_ACCESS_KEY: string
  SUPABASE_URL: string
  CORS_ALLOWED_ORIGINS: string
}

const MAX_FILE_SIZE = 10 * 1024 * 1024
const SIGNED_URL_EXPIRY_SECONDS = 15 * 60

function getAllowedOrigins(value: string | undefined): string[] | null {
  if (!value?.trim()) return null

  const origins = value.split(',').map((origin) => origin.trim())
  if (origins.some((origin) => {
    try {
      const parsed = new URL(origin)
      return (
        parsed.origin !== origin ||
        (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
      )
    } catch {
      return true
    }
  })) {
    return null
  }
  return origins
}

function getCorsHeaders(origin?: string): Headers {
  const headers = new Headers({ Vary: 'Origin' })
  if (origin) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, apikey')
  }
  return headers
}

function jsonResponse(body: unknown, status: number, origin?: string): Response {
  const headers = getCorsHeaders(origin)
  headers.set('Content-Type', 'application/json')
  return new Response(JSON.stringify(body), { status, headers })
}

export default {
  async fetch(request, env, _ctx): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin') ?? undefined
    const allowedOrigins = getAllowedOrigins(env.CORS_ALLOWED_ORIGINS)

    if (!allowedOrigins) {
      return jsonResponse({ error: 'Worker CORS origins are not configured correctly' }, 500)
    }

    if (origin && !allowedOrigins.includes(origin)) {
      return jsonResponse({ error: 'Origin is not allowed' }, 403)
    }

    if (request.method === 'OPTIONS') {
      if (!origin) {
        return jsonResponse({ error: 'Origin is required for CORS preflight' }, 400)
      }
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(origin),
      })
    }

    if (url.pathname === '/api/upload-presigned-url' && request.method === 'POST') {
      try {
        const authorization = request.headers.get('Authorization')
        const apiKey = request.headers.get('apikey')
        if (!authorization?.startsWith('Bearer ') || !apiKey) {
          return jsonResponse({ error: 'Authentication required' }, 401, origin)
        }

        let supabaseUrl: URL
        try {
          supabaseUrl = new URL(env.SUPABASE_URL)
        } catch {
          return jsonResponse({ error: 'Worker Supabase URL is not configured' }, 500, origin)
        }
        if (supabaseUrl.protocol !== 'https:') {
          return jsonResponse({ error: 'Worker Supabase URL must use HTTPS' }, 500, origin)
        }

        let authResponse: Response
        try {
          authResponse = await fetch(new URL('/auth/v1/user', supabaseUrl), {
            headers: {
              Authorization: authorization,
              apikey: apiKey,
            },
          })
        } catch (error) {
          console.error('Supabase token verification request failed:', error)
          return jsonResponse({ error: 'Unable to verify authentication' }, 502, origin)
        }
        if (!authResponse.ok) {
          return jsonResponse({ error: 'Invalid or expired access token' }, 401, origin)
        }

        let authenticatedUser: { id?: unknown }
        try {
          authenticatedUser = await authResponse.json() as { id?: unknown }
        } catch {
          return jsonResponse({ error: 'Invalid authentication response' }, 502, origin)
        }
        if (typeof authenticatedUser.id !== 'string' || !authenticatedUser.id) {
          return jsonResponse({ error: 'Invalid authentication response' }, 502, origin)
        }

        let body: unknown
        try {
          body = await request.json()
        } catch {
          return jsonResponse({ error: 'Invalid JSON body' }, 400, origin)
        }
        if (typeof body !== 'object' || body === null) {
          return jsonResponse({ error: 'Invalid request body' }, 400, origin)
        }

        const { filename, contentType, fileSize } = body as {
          filename?: unknown
          contentType?: unknown
          fileSize?: unknown
        }
        if (
          typeof filename !== 'string' ||
          !filename.trim() ||
          typeof contentType !== 'string' ||
          !contentType.startsWith('image/') ||
          typeof fileSize !== 'number' ||
          !Number.isSafeInteger(fileSize) ||
          fileSize <= 0 ||
          fileSize > MAX_FILE_SIZE
        ) {
          // Both values are client declarations; direct PUT does not let this Worker inspect object bytes.
          return jsonResponse(
            { error: 'Invalid image metadata or declared file size exceeds 10 MB' },
            400,
            origin,
          )
        }

        const missingSecrets = (['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'] as const)
          .filter((key) => !env[key]?.trim())
        if (missingSecrets.length > 0) {
          return jsonResponse(
            { error: `Missing Worker secrets: ${missingSecrets.join(', ')}` },
            500,
            origin,
          )
        }

        const s3Client = new S3Client({
          region: 'auto',
          credentials: {
            accessKeyId: env.R2_ACCESS_KEY_ID,
            secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          },
          endpoint: `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          requestChecksumCalculation: 'WHEN_REQUIRED',
        })

        const fileKey = `users/${encodeURIComponent(authenticatedUser.id)}/exhibitions/${crypto.randomUUID()}`

        const putCommand = new PutObjectCommand({
          Bucket: '8m-exhibitions',
          Key: fileKey,
          ContentType: contentType,
          ContentLength: fileSize,
        })

        const presignedUrl = await getSignedUrl(s3Client, putCommand, {
          expiresIn: SIGNED_URL_EXPIRY_SECONDS,
          // These bind request headers, not the actual file format or bytes.
          signableHeaders: new Set(['content-type', 'content-length']),
        })

        return jsonResponse({
            presignedUrl,
            fileKey,
            bucketName: '8m-exhibitions',
          }, 200, origin)
      } catch (error) {
        console.error('Error generating presigned URL:', error)
        return jsonResponse({ error: 'Failed to generate presigned URL' }, 500, origin)
      }
    }

    // その他のルート
    return new Response('Not Found', {
      status: 404,
      headers: getCorsHeaders(origin),
    })
  },
} satisfies ExportedHandler<Env>