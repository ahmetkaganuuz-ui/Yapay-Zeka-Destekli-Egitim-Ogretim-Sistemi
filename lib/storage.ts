import {
  getStorageBucket,
  getSupabaseStorageClient,
  isStorageConfigured,
} from '@/lib/supabase/server';

export { isStorageConfigured };

/** Görsellerin kabul edilen MIME türleri ve dosya uzantıları. */
export const IMAGE_CONTENT_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function extensionForContentType(contentType: string): string {
  return IMAGE_CONTENT_TYPES[contentType] ?? 'png';
}

interface UploadInput {
  bytes: Uint8Array;
  contentType: string;
  /** quiz-assets içindeki klasör: question-images | ai-images */
  folder: string;
}

/**
 * Görseli Supabase Storage'daki quiz-assets bucket'ına yükler ve
 * herkese açık URL'ini döndürür. Base64 data URL veritabanına yazılmaz.
 */
export async function uploadQuizAsset({ bytes, contentType, folder }: UploadInput): Promise<string> {
  const supabase = getSupabaseStorageClient();
  const bucket = getStorageBucket();
  const extension = extensionForContentType(contentType);
  const day = new Date().toISOString().slice(0, 10);
  const path = `${folder}/${day}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw new Error(`Görsel depoya yüklenemedi: ${error.message}`);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('Görselin herkese açık adresi alınamadı.');
  return data.publicUrl;
}
