import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { AiNotConfiguredError, generateImage, imageConfigIssue } from '@/lib/ai';
import { currentAccountId } from '@/lib/auth';
import { getAccount } from '@/lib/accountStore';
import { getStore, isDatabaseConfigured } from '@/lib/store';
import { IMAGE_CONTENT_TYPES, isStorageConfigured, uploadQuizAsset } from '@/lib/storage';
import { consumeQuota, quotaIdentities, quotaLimitFromEnv } from '@/lib/quota';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export function OPTIONS() {
  return preflight();
}

/**
 * ÜCRETLİ / PRO özellik: sorulara yapay zekâ ile görsel üretimi.
 *
 * Yetki kontrolü sunucuda yapılır: öğretmenin users.is_pro_member alanı
 * false ise 402 döner. Arayüzdeki kilit ikonu sadece bilgilendirmedir.
 * Üretilen görsel quiz-assets bucket'ına yüklenir ve herkese açık URL döner;
 * base64 data URL veritabanına yazılmaz.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const prompt = String(body.prompt ?? '').trim().slice(0, 1000);
  if (!prompt) return errorJson('Görsel istemi (prompt) gerekli.');

  // Pro üyelik kontrolü: veritabanı açıkken oturumdaki hesabın e-postası kullanılır.
  // İstemcinin gönderdiği e-postaya güvenilmez; boş e-postayla kontrol atlanamaz.
  let quotaEmail: string | undefined;
  if (isDatabaseConfigured()) {
    const accountId = currentAccountId();
    if (!accountId) {
      return errorJson('Bu özellik için hesabına giriş yapmalısın.', 401);
    }
    const account = await getAccount(accountId);
    if (!account) {
      return errorJson('Hesap bulunamadı. Lütfen yeniden giriş yap.', 401);
    }
    quotaEmail = account.email;
    const isPro = await getStore().isProMember(account.email);
    if (!isPro) {
      return errorJson('Yapay zekâ ile görsel üretimi Pro üyelere özeldir.', 402);
    }
  } else {
    quotaEmail = String(body.teacherEmail ?? '').trim().toLowerCase() || undefined;
  }

  // Görsel sağlayıcı yoksa kotadan düşmeden yapılandırma uyarısı dön.
  const imageIssue = imageConfigIssue();
  if (imageIssue) return errorJson(imageIssue, 501);

  if (!isStorageConfigured()) {
    return errorJson('Görsel deposu yapılandırılmamış. Supabase anahtarlarını .env dosyasına ekleyin.', 501);
  }

  const quota = consumeQuota(
    quotaIdentities(request, 'ai-image', quotaEmail),
    quotaLimitFromEnv('AI_QUOTA_IMAGES_PER_HOUR', 10),
  );
  if (!quota.ok) {
    return errorJson(
      `Görsel üretim kotası doldu (saatte ${quota.limit} istek). ${quota.retryAfterSeconds} saniye sonra tekrar deneyin.`,
      429,
      { 'Retry-After': String(quota.retryAfterSeconds), 'X-RateLimit-Remaining': '0' },
    );
  }

  try {
    const image = await generateImage(prompt);
    const contentType = IMAGE_CONTENT_TYPES[image.contentType] ? image.contentType : 'image/png';
    const url = await uploadQuizAsset({
      bytes: image.bytes,
      contentType,
      folder: 'ai-images',
    });
    return json({ url }, 200, {
      'X-RateLimit-Remaining': String(quota.remaining),
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return errorJson(error.message, 501);
    const message = error instanceof Error ? error.message : 'Görsel üretilemedi.';
    return errorJson(message, 502);
  }
}
