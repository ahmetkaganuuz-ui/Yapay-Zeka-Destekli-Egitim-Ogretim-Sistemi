import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { isStorageConfigured, uploadQuizAsset } from '@/lib/storage';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';
import { PNG_SKIN_MAX_DATA_LENGTH, encodePngSkin } from '@/lib/skins';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_PNG_BYTES = 300 * 1024;

export function OPTIONS() {
  return preflight();
}

function isPng(bytes: Uint8Array): boolean {
  return (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

/**
 * Öğrencinin PNG karakterini yükler. Supabase Storage varsa dosya depoya gider
 * ve kısa bir HTTPS adresi döner; depo yoksa (demo) küçük data URL döner.
 * İstemci görseli önce 128x128 PNG'ye küçültür, bu yüzden dosya küçüktür.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`skin-upload:${clientKey(request)}`, 60, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla yükleme. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorJson('Geçersiz form verisi.');
  }

  const file = form.get('file');
  if (!(file instanceof File)) return errorJson('PNG dosyası gerekli.');
  if (file.type !== 'image/png') return errorJson('Yalnızca PNG dosyası yüklenebilir.', 415);
  if (file.size === 0) return errorJson('Dosya boş.');
  if (file.size > MAX_PNG_BYTES) return errorJson('PNG en fazla 300 KB olabilir.', 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isPng(bytes)) return errorJson('Dosya geçerli bir PNG değil.', 415);

  try {
    if (isStorageConfigured()) {
      const url = await uploadQuizAsset({ bytes, contentType: 'image/png', folder: 'player-skins' });
      return json({ skin: encodePngSkin(url) }, 201);
    }
    const dataUrl = `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`;
    const skin = encodePngSkin(dataUrl);
    if (skin.length > PNG_SKIN_MAX_DATA_LENGTH) {
      return errorJson('PNG çok büyük. Daha küçük bir görsel seç.', 413);
    }
    return json({ skin }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Karakter yüklenemedi.';
    return errorJson(message, 502);
  }
}
