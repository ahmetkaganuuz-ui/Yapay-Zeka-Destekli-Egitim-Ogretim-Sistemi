import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase Storage istemcisi.
 *
 * Veritabanı işlemleri `lib/store.ts` içinde doğrudan Postgres bağlantısıyla
 * (DATABASE_URL) yapılır. Storage yüklemesi için service_role anahtarı
 * gerekir; bu anahtar yalnızca sunucuda kalır, tarayıcıya sızmaz.
 */
let cached: SupabaseClient | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.startsWith('http') && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function getSupabaseStorageClient(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Supabase Storage yapılandırılmamış. .env dosyasına SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY ekleyin.',
    );
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

/** Storage bucket adı (schema.sql içinde oluşturulur). */
export function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'quiz-assets';
}

export interface PublicSupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * Tarayıcıya verilebilecek genel Supabase yapılandırması (Realtime aboneliği).
 * Yalnızca anon (publishable) anahtar döner; service_role asla dönmez.
 */
export function getPublicSupabaseConfig(): PublicSupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey || !url.startsWith('http')) return null;
  return { url, anonKey };
}
