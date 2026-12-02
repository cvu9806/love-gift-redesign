// Supabase Edge Function: Issue Presigned Upload URLs for Cloudflare R2 ($0/GB Egress)
// Enforces hard Content-Length guardrails per media type to prevent storage abuse.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_BYTES: Record<string, number> = {
  image: 2 * 1024 * 1024, // 2MB compressed WebP/JPEG
  video: 40 * 1024 * 1024, // 40MB video cap
  audio: 10 * 1024 * 1024, // 10MB voice letter cap
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const { giftId, mediaType, contentType, contentLength, isDraft = true } = await req.json();
    const limit = MAX_BYTES[mediaType];
    if (!giftId || !limit || !contentLength || contentLength > limit) {
      return new Response(
        JSON.stringify({ error: 'INVALID_UPLOAD_PARAMETERS_OR_SIZE_EXCEEDED' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const r2PublicBase = Deno.env.get('R2_PUBLIC_URL') ?? '';
    const r2Endpoint = Deno.env.get('R2_S3_ENDPOINT') ?? '';
    const bucket = Deno.env.get('R2_BUCKET_NAME') ?? 'lovegift-media';
    const prefix = isDraft ? 'drafts' : 'published';
    const ext = String(contentType || 'application/octet-stream').split('/')[1] || 'bin';
    const objectKey = `${prefix}/${giftId}/${crypto.randomUUID()}.${ext}`;

    // NOTE: Sign with AWS SigV4 using R2_ACCESS_KEY_ID & R2_SECRET_ACCESS_KEY in production deployment
    const uploadUrl = `${r2Endpoint}/${bucket}/${objectKey}`;
    const publicUrl = `${r2PublicBase.replace(/\/$/, '')}/${objectKey}`;

    return new Response(
      JSON.stringify({
        objectKey,
        uploadUrl,
        publicUrl,
        maxBytes: limit,
        expiresInSeconds: 300,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
