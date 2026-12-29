import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';
import {
  IMAGE_CONTENT_TYPES,
  MAX_IMAGE_BYTES,
  isStorageConfigured,
  uploadQuizAsset,
} from '@/lib/storage';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export function OPTIONS() {
  return preflight();
}

/**
 * Manuel görsel yükleme: dosya quiz-assets bucket'ına gider, istemciye
 * kalıcı herkese açık URL döner. Storage yoksa 501 döner ve arayüz demo
 * modunda tarayıcı içi data URL'e düşer.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`image-upload:${clientKey(request)}`, 30, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla görsel yükleme. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  if (!isStorageConfigured()) {
    return errorJson(
      'Görsel deposu yapılandırılmamış. .env dosyasına Supabase anahtarlarını ekleyin (quiz-assets bucket).',
      501,
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorJson('Geçersiz form verisi.');
  }

  const file = form.get('file');
  if (!(file instanceof File)) return errorJson('Yüklenecek görsel dosyası gerekli.');
  if (!IMAGE_CONTENT_TYPES[file.type]) {
    return errorJson('Yalnızca PNG, JPEG, WEBP veya GIF görselleri yüklenebilir.', 415);
  }
  if (file.size === 0) return errorJson('Dosya boş.');
  if (file.size > MAX_IMAGE_BYTES) {
    return errorJson(`Görsel en fazla ${MAX_IMAGE_BYTES / (1024 * 1024)} MB olabilir.`, 413);
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const url = await uploadQuizAsset({
      bytes,
      contentType: file.type,
      folder: 'question-images',
    });
    return json({ url }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Görsel yüklenemedi.';
    return errorJson(message, 502);
  }
}
