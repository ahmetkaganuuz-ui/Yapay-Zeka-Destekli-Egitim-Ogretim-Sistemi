import { json, preflight } from '@/lib/api';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

/** Video HUD için gecikme (ping) ölçümü: en küçük yanıt, önbelleğe alınmaz. */
export function GET() {
  return json({ ok: true, at: Date.now() }, 200, { 'Cache-Control': 'no-store, max-age=0' });
}
