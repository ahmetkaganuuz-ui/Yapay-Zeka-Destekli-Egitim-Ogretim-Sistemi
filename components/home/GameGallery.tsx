'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startDemoGame } from '@/lib/demoGame';
import { useI18n } from '@/lib/i18n';
import type { Difficulty } from '@/lib/types';

/**
 * Galeride gösterilecek oyun sayısı.
 * 50 → 100 (2 katı) + 5 yeni oyun + 5 oyun testi = 110 + 5 yeni oyun = 115
 * + 5 yeni oyun = 120 + 5 yeni oyun = 125 + 5 yeni oyun = 130
 * + 5 yeni oyun (lise ve üniversite testleri) = 135
 * + 5 yeni oyun (basit bilgi testleri) = 140
 * + 5 yeni oyun (görsel bilgi testleri) = 145
 * + 5 yeni oyun (telif hakları ve bilişim hukuku testleri) = 150
 * + 5 yeni oyun (yazılım korsanlığı, e-ticaret, yapay zekâ etiği, veri ve siber zorbalık) = 155
 * + 5 yeni oyun (Almanca, Fransızca, İspanyolca günlük ifadeler, hentbol, müzik türleri) = 160
 * + 5 yeni oyun (Death Note, Jujutsu Kaisen, Attack on Titan, yazılım dilleri, genel kültür) = 165
 * + 5 yeni oyun (ergenlik sağlığı, genetik, bağışıklık, duyu organları, hormonlar) = 170
 * + 5 yeni oyun (Büyük Patlama, dünya dağları, elektrikli araçlar, veritabanı, atasözleri) = 175
 * + 5 yeni oyun (elektromanyetik dalgalar, organik bileşikler, dünya nehirleri, işletim sistemleri, destanlar) = 180
 * + 5 yeni oyun (dünya çölleri, Anadolu uygarlıkları, ışık ve renkler, düzensiz fiiller, kuşlar ve balıklar) = 185.
 * Kullanıcı her mesajda 5 oyun daha ister; bu sayıyı 5 artır.
 */
export const GALLERY_LIMIT = 185;

interface CatalogSummary {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  questionCount: number;
}

interface SubjectStyle {
  emoji: string;
  cover: string;
  desc: string;
}

/** Ders bazlı kapak görünümü ve kısa açıklama (sıralı derslerden seçilir). */
const SUBJECT_STYLE: Record<string, SubjectStyle> = {
  Astronomi: {
    emoji: '🪐',
    cover: 'from-indigo-500/70 via-purple-700/50 to-slate-900',
    desc: 'Gezegenler, yıldızlar ve uzayın sırları.',
  },
  Biyoloji: {
    emoji: '🧬',
    cover: 'from-emerald-500/70 via-teal-700/50 to-slate-900',
    desc: 'Hücreden ekosisteme canlıların dünyası.',
  },
  Matematik: {
    emoji: '➗',
    cover: 'from-sky-500/70 via-blue-700/50 to-slate-900',
    desc: 'Sayılar, işlemler ve problemlerle pratik.',
  },
  Coğrafya: {
    emoji: '🌍',
    cover: 'from-teal-500/70 via-emerald-700/50 to-slate-900',
    desc: 'Kıtalar, iklimler ve Türkiye’nin doğası.',
  },
  Fizik: {
    emoji: '⚡',
    cover: 'from-amber-500/70 via-orange-700/50 to-slate-900',
    desc: 'Kuvvet, hareket, ışık ve enerji.',
  },
  Kimya: {
    emoji: '🧪',
    cover: 'from-pink-500/70 via-rose-700/50 to-slate-900',
    desc: 'Elementler, bileşikler ve tepkimeler.',
  },
  Tarih: {
    emoji: '🏛️',
    cover: 'from-yellow-600/70 via-amber-800/50 to-slate-900',
    desc: 'Uygarlıklar, savaşlar ve önemli olaylar.',
  },
  'Çevre ve Afet': {
    emoji: '🌱',
    cover: 'from-lime-500/70 via-green-700/50 to-slate-900',
    desc: 'Doğa olayları, çevre ve güvenli yaşam.',
  },
  'Beden Eğitimi': {
    emoji: '⚽',
    cover: 'from-orange-500/70 via-red-700/50 to-slate-900',
    desc: 'Spor dalları, sağlık ve fair play.',
  },
  Bilişim: {
    emoji: '💻',
    cover: 'from-cyan-500/70 via-blue-800/50 to-slate-900',
    desc: 'Kodlama, güvenlik ve dijital dünya.',
  },
  Demokrasi: {
    emoji: '🗳️',
    cover: 'from-rose-500/70 via-indigo-700/50 to-slate-900',
    desc: 'Haklar, seçim ve katılım.',
  },
  'Din Kültürü': {
    emoji: '🕌',
    cover: 'from-emerald-600/70 via-teal-800/50 to-slate-900',
    desc: 'İnanç, ibadet ve ahlak bilgileri.',
  },
  'Din Bilgisi': {
    emoji: '🕌',
    cover: 'from-emerald-600/70 via-teal-800/50 to-slate-900',
    desc: 'İnanç, ibadet ve ahlak bilgileri.',
  },
  Felsefe: {
    emoji: '💭',
    cover: 'from-violet-500/70 via-purple-800/50 to-slate-900',
    desc: 'Düşünürler, sorular ve fikirler.',
  },
  'Görsel Beceriler': {
    emoji: '🧩',
    cover: 'from-fuchsia-500/70 via-purple-800/50 to-slate-900',
    desc: 'Görsel düşünme ve dikkat soruları.',
  },
  'Görsel Sanatlar': {
    emoji: '🎨',
    cover: 'from-pink-500/70 via-amber-700/50 to-slate-900',
    desc: 'Renkler, sanat akımları ve eserler.',
  },
  'Hayat Bilgisi': {
    emoji: '🏡',
    cover: 'from-lime-500/70 via-emerald-700/50 to-slate-900',
    desc: 'Günlük yaşam ve çevremiz.',
  },
  Müzik: {
    emoji: '🎵',
    cover: 'from-purple-500/70 via-pink-700/50 to-slate-900',
    desc: 'Notalar, enstrümanlar ve müzik türleri.',
  },
  Oyunlar: {
    emoji: '🎮',
    cover: 'from-indigo-500/70 via-fuchsia-700/50 to-slate-900',
    desc: 'Popüler oyunların dünyası ve kuralları.',
  },
  Teknoloji: {
    emoji: '🤖',
    cover: 'from-cyan-500/70 via-slate-700/50 to-slate-900',
    desc: 'Teknoloji, icatlar ve yenilikler.',
  },
  Türkçe: {
    emoji: '📚',
    cover: 'from-red-500/70 via-orange-700/50 to-slate-900',
    desc: 'Dil bilgisi, sözcükler ve anlam.',
  },
  Edebiyat: {
    emoji: '✍️',
    cover: 'from-amber-500/70 via-rose-800/50 to-slate-900',
    desc: 'Yazarlar, türler ve edebi eserler.',
  },
  'Fen Bilimleri': {
    emoji: '🔬',
    cover: 'from-teal-500/70 via-cyan-800/50 to-slate-900',
    desc: 'Deneyler, madde ve yaşam.',
  },
  'Genel Kültür': {
    emoji: '🧠',
    cover: 'from-blue-500/70 via-violet-800/50 to-slate-900',
    desc: 'Farklı alanlardan keyifli bilgiler.',
  },
  Almanca: {
    emoji: '🥨',
    cover: 'from-slate-500/70 via-yellow-800/50 to-slate-900',
    desc: 'Temel Almanca sözcük ve ifadeler.',
  },
  Fransızca: {
    emoji: '🥐',
    cover: 'from-blue-500/70 via-rose-800/50 to-slate-900',
    desc: 'Temel Fransızca sözcük ve ifadeler.',
  },
  İngilizce: {
    emoji: '🔤',
    cover: 'from-indigo-500/70 via-red-800/50 to-slate-900',
    desc: 'Temel İngilizce sözcük ve ifadeler.',
  },
  İspanyolca: {
    emoji: '💃',
    cover: 'from-red-500/70 via-amber-800/50 to-slate-900',
    desc: 'Temel İspanyolca sözcük ve ifadeler.',
  },
  'Sosyal Bilgiler': {
    emoji: '🧭',
    cover: 'from-green-500/70 via-sky-800/50 to-slate-900',
    desc: 'Toplum, kültür ve yurttaşlık.',
  },
  'T.C. İnkılap Tarihi': {
    emoji: '🇹🇷',
    cover: 'from-red-500/70 via-rose-800/50 to-slate-900',
    desc: 'Kurtuluş Savaşı, inkılaplar ve Atatürk ilkeleri.',
  },
  Psikoloji: {
    emoji: '🧠',
    cover: 'from-fuchsia-500/70 via-purple-800/50 to-slate-900',
    desc: 'Davranış, öğrenme ve zihinsel süreçler.',
  },
  Sosyoloji: {
    emoji: '👥',
    cover: 'from-teal-500/70 via-cyan-800/50 to-slate-900',
    desc: 'Toplum, kurumlar ve sosyalleşme.',
  },
  Ekonomi: {
    emoji: '📈',
    cover: 'from-emerald-500/70 via-green-800/50 to-slate-900',
    desc: 'Üretim, enflasyon ve temel ekonomi.',
  },
  Girişimcilik: {
    emoji: '🚀',
    cover: 'from-orange-500/70 via-amber-800/50 to-slate-900',
    desc: 'İş fikri, risk ve yenilikçilik.',
  },
  'Sağlık Bilgisi': {
    emoji: '🩺',
    cover: 'from-rose-500/70 via-pink-800/50 to-slate-900',
    desc: 'Sağlıklı yaşam ve ilk yardım bilgileri.',
  },
  'Trafik ve İlk Yardım': {
    emoji: '🚦',
    cover: 'from-amber-500/70 via-red-800/50 to-slate-900',
    desc: 'Trafik kuralları ve ilk yardım.',
  },
  Medya: {
    emoji: '📰',
    cover: 'from-sky-500/70 via-indigo-800/50 to-slate-900',
    desc: 'Medya okuryazarlığı ve bilgi kontrolü.',
  },
  Kariyer: {
    emoji: '🧭',
    cover: 'from-amber-500/70 via-teal-800/50 to-slate-900',
    desc: 'Meslek seçimi ve kariyer planlama.',
  },
  'Lise Matematik': {
    emoji: '📐',
    cover: 'from-sky-500/70 via-indigo-700/50 to-slate-900',
    desc: 'Türev, integral ve ileri matematik.',
  },
  'Lise Fizik': {
    emoji: '🔌',
    cover: 'from-amber-500/70 via-orange-800/50 to-slate-900',
    desc: 'Elektrik, devreler ve manyetizma.',
  },
  'Lise Kimya': {
    emoji: '⚗️',
    cover: 'from-pink-500/70 via-rose-800/50 to-slate-900',
    desc: 'Organik bileşikler ve tepkimeler.',
  },
  'Lise Biyoloji': {
    emoji: '🧬',
    cover: 'from-emerald-500/70 via-green-800/50 to-slate-900',
    desc: 'Genetik, DNA ve kalıtım.',
  },
  'Lise Türk Dili ve Edebiyatı': {
    emoji: '📖',
    cover: 'from-amber-500/70 via-rose-800/50 to-slate-900',
    desc: 'Divan, Tanzimat ve Cumhuriyet edebiyatı.',
  },
  'Lise Tarih': {
    emoji: '🏯',
    cover: 'from-yellow-600/70 via-amber-800/50 to-slate-900',
    desc: 'Osmanlı ve Türkiye tarihi.',
  },
  'Lise Coğrafya': {
    emoji: '🗺️',
    cover: 'from-teal-500/70 via-emerald-800/50 to-slate-900',
    desc: 'Doğal ve beşerî coğrafya.',
  },
  'Lise Felsefe': {
    emoji: '💡',
    cover: 'from-violet-500/70 via-purple-800/50 to-slate-900',
    desc: 'Bilgi kuramı ve filozoflar.',
  },
  'Lise İngilizce': {
    emoji: '🔤',
    cover: 'from-indigo-500/70 via-red-800/50 to-slate-900',
    desc: 'İngilizce dil bilgisi ve zamanlar.',
  },
  'Lise Bilgisayar': {
    emoji: '👨‍💻',
    cover: 'from-cyan-500/70 via-blue-800/50 to-slate-900',
    desc: 'Algoritma ve programlamaya giriş.',
  },
  'Üniversite Matematik': {
    emoji: '🧮',
    cover: 'from-sky-500/70 via-violet-700/50 to-slate-900',
    desc: 'Lineer cebir ve matrisler.',
  },
  'Üniversite Fizik': {
    emoji: '⚛️',
    cover: 'from-amber-500/70 via-fuchsia-800/50 to-slate-900',
    desc: 'Kuantum fiziği ve modern fizik.',
  },
  'Üniversite Kimya': {
    emoji: '🧪',
    cover: 'from-pink-500/70 via-purple-800/50 to-slate-900',
    desc: 'Kimyasal termodinamik ve denge.',
  },
  'Üniversite Biyoloji': {
    emoji: '🔬',
    cover: 'from-emerald-500/70 via-teal-800/50 to-slate-900',
    desc: 'Moleküler biyoloji ve genetik.',
  },
  'Üniversite Hukuk': {
    emoji: '⚖️',
    cover: 'from-yellow-600/70 via-rose-800/50 to-slate-900',
    desc: 'Anayasa hukuku ve temel ilkeler.',
  },
  'Üniversite Ekonomi': {
    emoji: '📊',
    cover: 'from-emerald-500/70 via-green-800/50 to-slate-900',
    desc: 'Mikroekonomi ve piyasa dengesi.',
  },
  'Üniversite Psikoloji': {
    emoji: '🧠',
    cover: 'from-fuchsia-500/70 via-purple-800/50 to-slate-900',
    desc: 'Psikolojiye giriş ve kuramlar.',
  },
  'Üniversite Mühendislik': {
    emoji: '🛠️',
    cover: 'from-cyan-500/70 via-slate-700/50 to-slate-900',
    desc: 'Malzeme, mekanik ve temel mühendislik.',
  },
  'Üniversite Tıp': {
    emoji: '🩺',
    cover: 'from-rose-500/70 via-pink-800/50 to-slate-900',
    desc: 'Anatomi ve tıp temelleri.',
  },
  'Üniversite Bilgisayar': {
    emoji: '🖥️',
    cover: 'from-cyan-500/70 via-indigo-800/50 to-slate-900',
    desc: 'Veri yapıları ve algoritmalar.',
  },
  'Basit Bilgi': {
    emoji: '🧸',
    cover: 'from-lime-500/70 via-yellow-700/50 to-slate-900',
    desc: 'Hayvanlar, renkler ve günlük yaşamdan kolay sorular.',
  },
  'Görsel Bilgi': {
    emoji: '🖼️',
    cover: 'from-orange-500/70 via-pink-700/50 to-slate-900',
    desc: 'Görsele bakarak cevaplanan kolay sorular.',
  },
  Anime: {
    emoji: '🎌',
    cover: 'from-rose-500/70 via-purple-800/50 to-slate-900',
    desc: 'Sevilen animelerin karakterleri ve hikâyeleri.',
  },
  'Yazılım Dilleri': {
    emoji: '⌨️',
    cover: 'from-emerald-500/70 via-cyan-800/50 to-slate-900',
    desc: 'Programlama dilleri, kod ve araçlar.',
  },
};

const FALLBACK_STYLE: SubjectStyle = {
  emoji: '✨',
  cover: 'from-neon-cyan/60 via-indigo-700/50 to-slate-900',
  desc: 'Bu oyunla bilgini sına.',
};

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

/** Son eklenen testler; galeride her zaman görünmeleri için önce seçilir. */
const FEATURED_IDS = [
  'cografya-dunya-colleri',
  'tarih-anadolu-uygarliklari',
  'fizik-isik-renkler',
  'ingilizce-duzensiz-fiiller',
  'basit-hayvanlar-kuslar-baliklar',
];

/** Dersleri sırayla dolaşıp ilk `limit` oyunu seçer; böylece galeri konu bakımından çeşitli olur. */
function pickDiverse(quizzes: CatalogSummary[], limit: number): CatalogSummary[] {
  const groups: CatalogSummary[][] = [];
  const bySubject = new Map<string, CatalogSummary[]>();
  for (const quiz of quizzes) {
    let group = bySubject.get(quiz.subject);
    if (!group) {
      group = [];
      bySubject.set(quiz.subject, group);
      groups.push(group);
    }
    group.push(quiz);
  }
  const picked: CatalogSummary[] = [];
  for (const id of FEATURED_IDS) {
    const quiz = quizzes.find((item) => item.id === id);
    if (quiz && picked.length < limit) picked.push(quiz);
  }
  for (let round = 0; picked.length < limit; round += 1) {
    let added = false;
    for (const group of groups) {
      const quiz = group[round];
      if (!quiz || FEATURED_IDS.includes(quiz.id)) continue;
      picked.push(quiz);
      added = true;
      if (picked.length >= limit) break;
    }
    if (!added) break;
  }
  return picked;
}

/**
 * Ana sayfadaki oyun galerisi: sağa doğru yatay kaydırılan kapaklı oyun kartları.
 * Kartlara tıklayınca oyun katalogdan anında kurulur ve demo oyuncuyla açılır.
 */
export function GameGallery() {
  const { t } = useI18n();
  const router = useRouter();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [quizzes, setQuizzes] = useState<CatalogSummary[] | null>(null);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/catalog?limit=500&files=1')
      .then((response) => response.json())
      .then((data: { quizzes?: CatalogSummary[] } | null) => {
        if (!alive) return;
        setQuizzes(Array.isArray(data?.quizzes) ? data.quizzes : []);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const games = useMemo(
    () => (quizzes ? pickDiverse(quizzes, GALLERY_LIMIT) : []),
    [quizzes],
  );

  const scrollBy = useCallback((direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(240, Math.round(el.clientWidth * 0.8)),
      behavior: 'smooth',
    });
  }, []);

  async function play(game: CatalogSummary) {
    if (busyId) return;
    setBusyId(game.id);
    setError(false);
    try {
      const { pinCode, hostToken } = await startDemoGame(game.id, 'tower');
      router.push(`/play/${pinCode}?host=${hostToken}`);
    } catch {
      setBusyId(null);
      setError(true);
    }
  }

  // Galerideki oyunlardan rastgele birini seçip başlatır.
  function playRandom() {
    if (busyId || games.length === 0) return;
    const game = games[Math.floor(Math.random() * games.length)];
    void play(game);
  }

  return (
    <section className="mt-10 animate-fade-up" aria-label={t('home.gallery')}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/45">
            {t('home.gallery')}
            <span className="badge">{t('home.galleryCount', { n: games.length || GALLERY_LIMIT })}</span>
          </p>
          <p className="mt-1 text-sm text-white/55">{t('home.galleryHint')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            onClick={playRandom}
            disabled={busyId !== null || games.length === 0}
          >
            🎲 {t('home.random')}
          </button>
          <button
            type="button"
            className="btn-secondary h-9 w-9 px-0 py-0 text-base"
            onClick={() => scrollBy(-1)}
            aria-label={t('home.galleryPrev')}
          >
            ←
          </button>
          <button
            type="button"
            className="btn-secondary h-9 w-9 px-0 py-0 text-base"
            onClick={() => scrollBy(1)}
            aria-label={t('home.galleryNext')}
          >
            →
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-xs text-neon-pink">{t('home.galleryError')}</p>}

      <div
        ref={scrollerRef}
        className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href="/teacher"
          className="flex w-[190px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[22px] border border-white/10 bg-gradient-to-br from-white/10 via-indigo-500/25 to-space-900/80 p-5 text-center transition duration-300 hover:-translate-y-1 hover:border-neon-cyan/40 sm:w-[210px]"
        >
          <span className="animate-float-y text-3xl">🪐</span>
          <span className="text-lg font-black leading-snug text-white">{t('home.galleryStart')}</span>
          <span className="text-[13px] leading-relaxed text-white/55">{t('home.galleryStartSub')}</span>
        </Link>

        {quizzes === null &&
          !error &&
          Array.from({ length: 5 }, (_, index) => (
            <div key={`skeleton-${index}`} className="w-[190px] shrink-0 sm:w-[210px]">
              <div className="animate-pulse aspect-[3/4] rounded-[22px] border border-white/10 bg-white/5" />
              <div className="animate-pulse mt-2.5 h-4 w-3/4 rounded bg-white/10" />
              <div className="animate-pulse mt-1.5 h-3 w-full rounded bg-white/5" />
            </div>
          ))}

        {games.map((game) => {
          const style = SUBJECT_STYLE[game.subject] ?? FALLBACK_STYLE;
          const busy = busyId === game.id;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => void play(game)}
              disabled={busyId !== null}
              className="group w-[190px] shrink-0 snap-start text-left transition disabled:opacity-60 sm:w-[210px]"
            >
              <div
                className={`relative aspect-[3/4] overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br transition duration-300 group-hover:-translate-y-1 group-hover:brightness-110 ${style.cover}`}
              >
                <span
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: '14px 14px',
                  }}
                />
                <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1 truncate rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                  {style.emoji} {game.subject}
                </span>
                <span className="absolute inset-0 flex items-center justify-center text-6xl drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition duration-300 group-hover:scale-110">
                  {style.emoji}
                </span>
                <span className="absolute bottom-3 left-3 inline-flex items-center rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-semibold text-white/85 backdrop-blur-sm">
                  {busy
                    ? t('home.preparing')
                    : `${game.questionCount} soru · ${DIFFICULTY_LABEL[game.difficulty]}`}
                </span>
              </div>
              <p className="mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-white/90">
                {game.title}
              </p>
              <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-white/50">{style.desc}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
