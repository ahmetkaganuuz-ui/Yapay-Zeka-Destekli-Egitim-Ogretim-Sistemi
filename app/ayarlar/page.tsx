import Link from 'next/link';
import { KeybindMenu } from '@/components/settings/KeybindMenu';

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← Ana sayfa
          </Link>
          <h1 className="mt-1 text-3xl font-black">Ayarlar</h1>
          <p className="mt-1 text-sm text-white/55">
            Tuş atamalarını ve fare hassasiyetini kendi oyun tarzına göre ayarla.
          </p>
        </div>
        <Link href="/hesap" className="btn-secondary">
          Hesabım
        </Link>
      </header>

      <div className="mt-6 space-y-4">
        <KeybindMenu />

        <section className="card">
          <h2 className="text-sm font-bold text-white/80">Nasıl oynanır?</h2>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-white/55">
            <li>• Oyun sahnesine tıkladığında fare kilidi açılır ve 1. şahıs bakış başlar.</li>
            <li>• Fare ile etrafına bak, atadığın tuşlarla yürü, koş tuşuyla hızlan.</li>
            <li>• ESC tuşu fare kilidini bırakır; sayfa normal kullanıma döner.</li>
            <li>• Mobil cihazlarda fare kilidi olmadığı için sahne sabit açıdan görünür.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
