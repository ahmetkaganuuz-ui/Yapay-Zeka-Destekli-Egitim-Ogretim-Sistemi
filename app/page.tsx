import Link from 'next/link';
import { TestGameButtons } from '@/components/home/TestGameButtons';
import { GAME_MODE_LABELS } from '@/lib/types';

const MODES = [
  {
    key: 'tower' as const,
    icon: '🏗️',
    description:
      'Her doğru cevap ve hız, karakterini bir basamak yukarı taşır. Zirveye en hızlı ve doğru bilen ulaşır.',
    accent: 'from-neon-cyan/20 to-transparent border-neon-cyan/30',
  },
  {
    key: 'race' as const,
    icon: '🚀',
    description:
      'Doğru cevap sabit hız takviyesi verir, yanlış cevap yavaşlatır. Pistte bilgi konuşur.',
    accent: 'from-neon-pink/20 to-transparent border-neon-pink/30',
  },
  {
    key: 'defense' as const,
    icon: '🏰',
    description:
      'Doğru cevaplarla kendi adandaki kale bloklarını yükselt, en güçlü savunmayı kur.',
    accent: 'from-neon-lime/20 to-transparent border-neon-lime/30',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-cyan to-neon-lime text-lg font-black text-space-900">
            Y
          </span>
          <div>
            <p className="text-sm font-black tracking-widest text-white">YÖRÜNGE</p>
            <p className="text-[11px] text-white/50">TÜBİTAK · 3D Bilgi Yarışması</p>
          </div>
        </div>
        <nav className="flex items-center gap-2">
          <Link href="/oyunlar" className="btn-secondary">
            Oyunlar
          </Link>
          <Link href="/ayarlar" className="btn-secondary hidden sm:inline-flex">
            Ayarlar
          </Link>
          <Link href="/hesap" className="btn-secondary">
            Hesabım
          </Link>
          <Link href="/teacher" className="btn-secondary">
            Öğretmen
          </Link>
          <Link href="/play" className="btn-primary">
            Oyuna Katıl
          </Link>
        </nav>
      </header>

      <section className="mt-14 grid flex-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <span className="badge">Yapay zekâ destekli soru üretimi</span>
          <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
            Bilgi yarışması,
            <span className="bg-gradient-to-r from-neon-cyan via-white to-neon-pink bg-clip-text text-transparent">
              {' '}
              3D sahnede
            </span>
            .
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/65">
            Öğretmen konuyu veya dokümanı yükler, yapay zekâ soruları hazırlar. Öğrenciler PIN ile
            lobiye girer, sevimli karakterini seçer ve kule tırmanışı, uzay yarışı ya da kale
            savunmasında yarışır.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/teacher" className="btn-primary px-6 py-3 text-base">
              Yarışma Oluştur
            </Link>
            <Link href="/play" className="btn-secondary px-6 py-3 text-base">
              6 Haneli PIN ile Katıl
            </Link>
          </div>

          <TestGameButtons />

          <p className="mt-6 text-sm text-white/45">
            <strong className="text-white/70">Şans faktörü yok:</strong> puanlar yalnızca doğru cevap,
            seri ve cevaplama hızından gelir. Rastgele sandık, puan çalma veya yer değiştirme yoktur.
          </p>
        </div>

        <div className="relative">
          <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-neon-cyan/20 via-transparent to-neon-pink/20 blur-2xl" />
          <div className="relative card space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">Oyun Modları</p>
            {MODES.map((mode) => (
              <div
                key={mode.key}
                className={`rounded-xl border bg-gradient-to-r p-4 ${mode.accent}`}
              >
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <span className="text-lg">{mode.icon}</span>
                  {GAME_MODE_LABELS[mode.key]}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-white/35">
        <span>Yörünge · Next.js + React Three Fiber + Supabase</span>
        <span>Öğretmen paneli · Öğrenci lobisi · 3D podyum</span>
      </footer>
    </main>
  );
}
