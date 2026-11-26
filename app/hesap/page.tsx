import Link from 'next/link';
import { AccountPanel } from '@/components/account/AccountPanel';

export const dynamic = 'force-dynamic';

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← Ana sayfa
          </Link>
          <h1 className="mt-1 text-3xl font-black">Hesabım</h1>
          <p className="mt-1 text-sm text-white/55">
            Kazandığın oyunlar, çizdiğin karakter ve tüm cihazlarda aynı kimlik.
          </p>
        </div>
        <nav className="flex gap-2">
          <Link href="/ayarlar" className="btn-secondary">
            Ayarlar
          </Link>
          <Link href="/play" className="btn-primary">
            Oyuna Katıl
          </Link>
        </nav>
      </header>

      <div className="mt-6">
        <AccountPanel />
      </div>
    </main>
  );
}
