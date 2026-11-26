import { NextResponse } from 'next/server';
import { CORS_HEADERS, preflight } from '@/lib/api';
import { getPublicSupabaseConfig } from '@/lib/supabase/server';
import { isDatabaseConfigured } from '@/lib/store';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

/**
 * Tarayıcının Realtime aboneliği kurabilmesi için genel Supabase bilgisi.
 *
 * Yalnızca anon anahtar döner (RLS ile sınırlı, herkese açık anahtar);
 * service_role anahtarı asla istemciye gönderilmez.
 */
export function GET() {
  // Yalnızca uygulama gerçekten Supabase'i kullanıyorsa Realtime yapılandırması
  // verilir; aksi hâlde tarayıcı boş bir veritabanına abone olurdu.
  const config = isDatabaseConfigured() ? getPublicSupabaseConfig() : null;
  return NextResponse.json(
    {
      supabaseUrl: config?.url ?? null,
      supabaseAnonKey: config?.anonKey ?? null,
    },
    {
      headers: {
        ...CORS_HEADERS,
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  );
}
