'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DIFFICULTY_LABELS, GAME_MODE_LABELS, LOBBY_STYLE_LABELS } from '@/lib/types';
import type { Difficulty, GameMode, LobbyStyle } from '@/lib/types';
import { ACCEPTED_DOCUMENT_TYPES, extractDocumentText } from '@/lib/extractText';
import { AutocompleteInput, type AutocompleteSuggestion } from '@/components/teacher/TopicAutocomplete';
import { ReportArchive } from '@/components/teacher/ReportArchive';

interface Draft {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  timeLimit: number;
  imageUrl: string | null;
  imagePrompt: string;
}

interface CatalogEntry {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  questionCount: number;
}

const LETTERS = ['A', 'B', 'C', 'D'];

/** Arama için Türkçe karakterleri sadeleştirir ("gunes" → "güneş"). */
function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

function emptyQuestion(): Draft {
  return {
    id: crypto.randomUUID(),
    questionText: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
    timeLimit: 20,
    imageUrl: null,
    imagePrompt: '',
  };
}

export default function TeacherPage() {
  const router = useRouter();

  const [teacherEmail, setTeacherEmail] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [gameMode, setGameMode] = useState<GameMode>('tower');
  const [lobbyStyle, setLobbyStyle] = useState<LobbyStyle>('solar');

  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [exampleFormat, setExampleFormat] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [readingDocument, setReadingDocument] = useState(false);

  const [questions, setQuestions] = useState<Draft[]>([emptyQuestion()]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageLoadingId, setImageLoadingId] = useState<string | null>(null);
  const [imageUploadingId, setImageUploadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogQuestionTotal, setCatalogQuestionTotal] = useState(0);
  const [catalogSubjects, setCatalogSubjects] = useState<string[]>([]);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogSubject, setCatalogSubject] = useState('all');
  const [catalogBusyId, setCatalogBusyId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem('tubitak:teacherEmail');
    // Eski varsayılan adres kayıtlıysa göstermeyelim.
    if (stored && stored !== 'ogretmen@tubitak.local') setTeacherEmail(stored);
  }, []);

  useEffect(() => {
    window.localStorage.setItem('tubitak:teacherEmail', teacherEmail);
  }, [teacherEmail]);

  useEffect(() => {
    fetch('/api/ai/questions')
      .then((r) => r.json())
      .then((data) => setAiConfigured(Boolean(data.configured)))
      .catch(() => setAiConfigured(false));
  }, []);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      params.set('limit', '80');
      if (catalogQuery.trim()) params.set('q', catalogQuery.trim());
      if (catalogSubject !== 'all') params.set('subject', catalogSubject);
      fetch(`/api/catalog?${params.toString()}`)
        .then((r) => r.json())
        .then((data) => {
          if (!alive) return;
          setCatalog(Array.isArray(data.quizzes) ? (data.quizzes as CatalogEntry[]) : []);
          setCatalogTotal(Number(data.total) || 0);
          setCatalogQuestionTotal(Number(data.questionTotal) || 0);
          if (Array.isArray(data.subjects)) setCatalogSubjects(data.subjects as string[]);
        })
        .catch(() => {
          if (alive) setCatalog([]);
        });
    }, 200);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [catalogQuery, catalogSubject]);

  const totalTime = useMemo(
    () => questions.reduce((sum, q) => sum + q.timeLimit, 0),
    [questions],
  );

  const updateQuestion = useCallback((id: string, patch: Partial<Draft>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }, []);

  const updateOption = useCallback((id: string, index: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id ? { ...q, options: q.options.map((o, i) => (i === index ? value : o)) } : q,
      ),
    );
  }, []);

  async function handleDocument(file: File) {
    setReadingDocument(true);
    setMessage(null);
    try {
      const text = await extractDocumentText(file);
      if (!text.trim()) throw new Error('Dosyadan metin çıkarılamadı.');
      setSourceText(text.slice(0, 30000));
      setDocumentName(`${file.name} · ${text.length.toLocaleString('tr-TR')} karakter`);
      if (!subject) setSubject(file.name.replace(/\.[^.]+$/, ''));
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Dosya okunamadı.',
      });
    } finally {
      setReadingDocument(false);
    }
  }

  async function handleGenerate() {
    if (!topic.trim() && !sourceText.trim()) {
      setMessage({ type: 'error', text: 'Konu başlığı girin veya bir doküman yükleyin.' });
      return;
    }
    setGenerating(true);
    setMessage(null);
    try {
      const response = await fetch('/api/ai/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherEmail,
          title,
          topic,
          subject: subject || 'Genel',
          difficulty,
          count,
          exampleFormat,
          sourceText,
          gameMode,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? 'Sorular üretilemedi.');

      const generated: Draft[] = (payload.questions as Array<{
        questionText: string;
        options: string[];
        correctOptionIndex: number;
        timeLimit: number;
        imagePrompt?: string;
      }>).map((q) => ({
        id: crypto.randomUUID(),
        questionText: q.questionText,
        options: [...q.options, '', '', '', ''].slice(0, 4),
        correctOptionIndex: q.correctOptionIndex,
        timeLimit: q.timeLimit,
        imageUrl: null,
        imagePrompt: q.imagePrompt ?? '',
      }));

      setQuestions(generated);
      if (!title.trim()) setTitle(topic.trim() || subject || 'Yeni Yarışma');
      setMessage({ type: 'info', text: `${generated.length} soru üretildi. Düzenleyip oyunu başlatabilirsin.` });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Sorular üretilemedi.',
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleAiImage(question: Draft) {
    const prompt = question.imagePrompt || question.questionText;
    if (!prompt.trim()) {
      setMessage({ type: 'error', text: 'Önce soru metni veya görsel istemi girin.' });
      return;
    }
    setImageLoadingId(question.id);
    setMessage(null);
    try {
      const response = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, teacherEmail }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? 'Görsel üretilemedi.');
      updateQuestion(question.id, { imageUrl: payload.url });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Görsel üretilemedi.',
      });
    } finally {
      setImageLoadingId(null);
    }
  }

  async function handleManualImage(question: Draft, file: File) {
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Görsel en fazla 5 MB olabilir.' });
      return;
    }
    setImageUploadingId(question.id);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/uploads', { method: 'POST', body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.url) throw new Error(payload?.error ?? 'Görsel yüklenemedi.');
      updateQuestion(question.id, { imageUrl: payload.url });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Görsel yüklenemedi.',
      });
    } finally {
      setImageUploadingId(null);
    }
  }

  async function startGame(input: {
    title: string;
    subject: string;
    difficulty: Difficulty;
    questions: Draft[];
  }) {
    if (!input.title.trim()) {
      setMessage({ type: 'error', text: 'Yarışma başlığı gerekli.' });
      return;
    }
    const invalid = input.questions.findIndex(
      (q) => !q.questionText.trim() || q.options.filter((o) => o.trim()).length < 2,
    );
    if (invalid !== -1) {
      setMessage({ type: 'error', text: `${invalid + 1}. soru eksik. Soru metni ve en az iki seçenek girin.` });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherEmail,
          title: input.title,
          subject: input.subject || 'Genel',
          difficulty: input.difficulty,
          gameMode,
          lobbyStyle,
          questions: input.questions.map((q) => {
            // Boş seçenekler atılırken doğru cevabın indeksi kaymamalı.
            const kept = q.options
              .map((text, index) => ({ text: text.trim(), index }))
              .filter((option) => option.text.length > 0);
            const correct = kept.findIndex((option) => option.index === q.correctOptionIndex);
            return {
              questionText: q.questionText,
              imageUrl: q.imageUrl,
              options: kept.map((option) => option.text),
              correctOptionIndex: correct < 0 ? 0 : correct,
              timeLimit: q.timeLimit,
            };
          }),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? 'Yarışma kaydedilemedi.');
      router.push(`/host/${payload.pinCode}?host=${payload.hostToken}`);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Yarışma kaydedilemedi.',
      });
      setSaving(false);
    }
  }

  function handleSaveAndStart() {
    return startGame({ title, subject, difficulty, questions });
  }

  async function handleCatalog(entry: CatalogEntry, start: boolean) {
    setCatalogBusyId(entry.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/catalog?id=${encodeURIComponent(entry.id)}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error ?? 'Oyun yüklenemedi.');

      const drafts: Draft[] = (payload.questions as Array<{
        questionText: string;
        options: string[];
        correctOptionIndex: number;
        timeLimit: number;
        imageUrl?: string | null;
      }>).map((q) => ({
        id: crypto.randomUUID(),
        questionText: q.questionText,
        options: [...q.options, '', '', '', ''].slice(0, 4),
        correctOptionIndex: q.correctOptionIndex,
        timeLimit: q.timeLimit,
        imageUrl: q.imageUrl ?? null,
        imagePrompt: '',
      }));

      setQuestions(drafts);
      setCount(drafts.length);
      setTitle(payload.title);
      setSubject(payload.subject);
      setDifficulty(payload.difficulty as Difficulty);
      setMessage({
        type: 'info',
        text: `“${payload.title}” yüklendi (${drafts.length} soru). Mod: ${GAME_MODE_LABELS[gameMode]}.`,
      });

      if (start) {
        await startGame({
          title: String(payload.title),
          subject: String(payload.subject),
          difficulty: payload.difficulty as Difficulty,
          questions: drafts,
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Oyun yüklenemedi.',
      });
    } finally {
      setCatalogBusyId(null);
    }
  }

  const filteredCatalog = useMemo(() => {
    const needle = normalizeSearch(catalogQuery.trim());
    return catalog.filter((entry) => {
      if (catalogSubject !== 'all' && entry.subject !== catalogSubject) return false;
      if (!needle) return true;
      return normalizeSearch(`${entry.title} ${entry.subject}`).includes(needle);
    });
  }, [catalog, catalogQuery, catalogSubject]);

  // Konu başlığı için kütüphaneden otomatik tamamlama önerileri.
  const topicSuggestions = useMemo<AutocompleteSuggestion[]>(() => {
    const needle = normalizeSearch(topic.trim());
    if (!needle) return [];
    const seen = new Set<string>();
    const out: AutocompleteSuggestion[] = [];
    for (const entry of catalog) {
      if (out.length >= 7) break;
      if (seen.has(entry.title)) continue;
      if (normalizeSearch(entry.title).includes(needle)) {
        seen.add(entry.title);
        out.push({ label: entry.title, hint: entry.subject });
      }
    }
    for (const subject of catalogSubjects) {
      if (out.length >= 9) break;
      if (seen.has(subject)) continue;
      if (normalizeSearch(subject).includes(needle)) {
        seen.add(subject);
        out.push({ label: subject, hint: 'Ders' });
      }
    }
    return out;
  }, [catalog, catalogSubjects, topic]);

  // Kütüphane arama kutusu için oyun adı önerileri.
  const catalogSuggestions = useMemo<AutocompleteSuggestion[]>(() => {
    const needle = normalizeSearch(catalogQuery.trim());
    if (!needle) return [];
    const out: AutocompleteSuggestion[] = [];
    for (const entry of catalog) {
      if (out.length >= 8) break;
      if (catalogSubject !== 'all' && entry.subject !== catalogSubject) continue;
      if (normalizeSearch(`${entry.title} ${entry.subject}`).includes(needle)) {
        out.push({ label: entry.title, hint: entry.subject });
      }
    }
    return out;
  }, [catalog, catalogQuery, catalogSubject]);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← Ana sayfa
          </Link>
          <h1 className="mt-1 text-2xl font-black">Öğretmen Paneli</h1>
          <p className="text-sm text-white/50">Yapay zekâ ile soru üret, 3D oyun modunu seç ve başlat.</p>
        </div>
        <div className="w-full max-w-xs">
          <label className="label">Öğretmen e-postası (Pro kontrolü)</label>
          <input
            className="input"
            value={teacherEmail}
            onChange={(event) => setTeacherEmail(event.target.value)}
            placeholder="example@gmail.com"
          />
        </div>
      </header>

      <ReportArchive />

      {aiConfigured === false && (
        <div className="mt-5 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3 text-sm text-neon-amber">
          Yapay zekâ anahtarı yok — sorun değil: konu hazır oyun kütüphanesinde varsa sorular AI
          olmadan gelir. Kütüphane dışı bir konu için <code className="font-mono">.env</code>{' '}
          dosyasına <code className="font-mono">AI_API_KEY</code> eklenmeli.
        </div>
      )}

      {message && (
        <div
          className={`mt-4 rounded-xl border p-3 text-sm ${
            message.type === 'error'
              ? 'border-neon-pink/40 bg-neon-pink/10 text-neon-pink'
              : 'border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[400px_1fr]">
        {/* ---------------------- Sol: üretici ayarları ---------------------- */}
        <section className="space-y-4">
          <div className="card space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              1 · Yarışma Bilgileri
            </p>
            <div>
              <label className="label">Başlık</label>
              <input
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Genel Bilgi Yarışması"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Ders / Konu</label>
                <input
                  className="input"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Fen Bilimleri"
                />
              </div>
              <div>
                <label className="label">Zorluk</label>
                <select
                  className="input"
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                >
                  {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Oyun modu</label>
              <select
                className="input"
                value={gameMode}
                onChange={(event) => setGameMode(event.target.value as GameMode)}
              >
                {Object.entries(GAME_MODE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Lobi</label>
              <select
                className="input"
                value={lobbyStyle}
                onChange={(event) => setLobbyStyle(event.target.value as LobbyStyle)}
              >
                <option value="solar">🪐 {LOBBY_STYLE_LABELS.solar}</option>
                <option value="classic">Normal (eski lobi)</option>
              </select>
            </div>
          </div>

          <div className="card space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              2 · Soru Üretici (hazır kütüphane + AI)
            </p>
            <div>
              <label className="label">Konu başlığı</label>
              <AutocompleteInput
                value={topic}
                onChange={setTopic}
                suggestions={topicSuggestions}
                placeholder="Güneş Sistemi ve Gezegenler"
                ariaLabel="Konu başlığı"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Soru sayısı</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="input"
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                />
              </div>
              <div>
                <label className="label">Süre (sn/soru)</label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  className="input"
                  value={questions[0]?.timeLimit ?? 20}
                  onChange={(event) =>
                    setQuestions((prev) =>
                      prev.map((q) => ({ ...q, timeLimit: Math.min(120, Math.max(5, Number(event.target.value))) })),
                    )
                  }
                />
              </div>
            </div>
            <div>
              <label className="label">Örnek soru formatı (isteğe bağlı)</label>
              <textarea
                className="input min-h-[70px]"
                value={exampleFormat}
                onChange={(event) => setExampleFormat(event.target.value)}
                placeholder="Örnek: 'X gezegeni Güneş'e kaç km uzaklıktadır?' biçiminde sayısal sorular..."
              />
            </div>

            <div>
              <label className="label">Dokümandan üret (PDF / DOCX / TXT)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_DOCUMENT_TYPES}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleDocument(file);
                  event.target.value = '';
                }}
              />
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => fileInputRef.current?.click()}
                disabled={readingDocument}
              >
                {readingDocument ? 'Dosya okunuyor…' : '📄 Dosya Seç'}
              </button>
              {documentName && <p className="mt-2 text-[11px] text-neon-lime">{documentName}</p>}
              {sourceText && (
                <p className="mt-1 text-[11px] text-white/40">
                  Kaynak metin hazır ({sourceText.length.toLocaleString('tr-TR')} karakter).
                </p>
              )}
            </div>

            <button
              type="button"
              className="btn-primary w-full py-3"
              onClick={handleGenerate}
              disabled={generating || readingDocument}
            >
              {generating ? 'Sorular üretiliyor…' : '✨ Soruları Üret'}
            </button>
          </div>
        </section>

        {/* ---------------------- Sağ: sorular ---------------------- */}
        <section className="space-y-4">
          <div className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                📚 Hazır Oyun Kütüphanesi · {catalogTotal.toLocaleString('tr-TR')} test ·{' '}
                {catalogQuestionTotal.toLocaleString('tr-TR')} soru
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="input h-9 max-w-[180px] py-1 text-xs"
                  value={catalogSubject}
                  onChange={(event) => setCatalogSubject(event.target.value)}
                >
                  <option value="all">Tüm dersler</option>
                  {catalogSubjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
                <div className="w-[220px]">
                  <AutocompleteInput
                    className="input h-9 w-full py-1 text-xs"
                    value={catalogQuery}
                    onChange={setCatalogQuery}
                    suggestions={catalogSuggestions}
                    placeholder="Oyun ara: güneş, çarpım…"
                    ariaLabel="Oyun ara"
                  />
                </div>
                <span className="text-[11px] text-white/40">{filteredCatalog.length} oyun</span>
              </div>
            </div>
            <p className="text-[11px] text-white/40">
              Yapay zekâ gerekmez. “Başlat” seçili oyun modunu kullanır:{' '}
              <span className="text-neon-cyan">{GAME_MODE_LABELS[gameMode]}</span>
            </p>
            <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
              {filteredCatalog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-space-900/40 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white/85">{entry.title}</p>
                    <p className="text-[11px] text-white/40">
                      {entry.subject} · {entry.questionCount} soru · {DIFFICULTY_LABELS[entry.difficulty]}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary px-3 py-1 text-xs"
                    onClick={() => handleCatalog(entry, false)}
                    disabled={catalogBusyId === entry.id}
                  >
                    Yükle
                  </button>
                  <button
                    type="button"
                    className="btn-primary px-3 py-1 text-xs"
                    onClick={() => handleCatalog(entry, true)}
                    disabled={catalogBusyId === entry.id}
                  >
                    {catalogBusyId === entry.id ? '…' : 'Başlat'}
                  </button>
                </div>
              ))}
              {filteredCatalog.length === 0 && (
                <p className="py-3 text-center text-xs text-white/35">Eşleşen oyun yok.</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              3 · Sorular ({questions.length}) · {Math.round(totalTime / 60)} dk
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
              >
                + Soru Ekle
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveAndStart}
                disabled={saving}
              >
                {saving ? 'Kaydediliyor…' : '🚀 Oyunu Başlat'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((question, index) => (
              <div key={question.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neon-cyan/15 text-xs font-black text-neon-cyan">
                    {index + 1}
                  </span>
                  <textarea
                    className="input min-h-[62px] flex-1"
                    value={question.questionText}
                    onChange={(event) =>
                      updateQuestion(question.id, { questionText: event.target.value })
                    }
                    placeholder="Soru metni"
                  />
                  <button
                    type="button"
                    className="text-xs font-semibold text-white/35 hover:text-neon-pink"
                    onClick={() =>
                      setQuestions((prev) =>
                        prev.length === 1 ? prev : prev.filter((q) => q.id !== question.id),
                      )
                    }
                  >
                    Sil
                  </button>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {question.options.map((option, optionIndex) => (
                    <label
                      key={optionIndex}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                        question.correctOptionIndex === optionIndex
                          ? 'border-neon-lime/60 bg-neon-lime/10'
                          : 'border-white/10 bg-space-900/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`correct-${question.id}`}
                        checked={question.correctOptionIndex === optionIndex}
                        onChange={() =>
                          updateQuestion(question.id, { correctOptionIndex: optionIndex })
                        }
                        className="accent-neon-lime"
                      />
                      <span className="text-[11px] font-black text-white/50">
                        {LETTERS[optionIndex]}
                      </span>
                      <input
                        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/25"
                        value={option}
                        onChange={(event) => updateOption(question.id, optionIndex, event.target.value)}
                        placeholder={`${LETTERS[optionIndex]} seçeneği`}
                      />
                    </label>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => handleAiImage(question)}
                    disabled={imageLoadingId === question.id}
                  >
                    <span>👑</span>
                    {imageLoadingId === question.id ? 'Görsel üretiliyor…' : 'AI Görsel Üret'}
                    <span className="pro-badge">PRO</span>
                  </button>

                  <label className="btn-secondary cursor-pointer text-xs">
                    {imageUploadingId === question.id ? 'Görsel yükleniyor…' : '🖼️ Görsel Yükle'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      disabled={imageUploadingId === question.id}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void handleManualImage(question, file);
                        event.target.value = '';
                      }}
                    />
                  </label>

                  <input
                    className="input h-9 max-w-[220px] py-1 text-xs"
                    value={question.imagePrompt}
                    onChange={(event) =>
                      updateQuestion(question.id, { imagePrompt: event.target.value })
                    }
                    placeholder="Görsel istemi (AI için)"
                  />

                  {question.imageUrl && (
                    <button
                      type="button"
                      className="text-xs font-semibold text-white/35 hover:text-neon-pink"
                      onClick={() => updateQuestion(question.id, { imageUrl: null })}
                    >
                      Görseli kaldır
                    </button>
                  )}
                </div>

                {question.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={question.imageUrl}
                    alt={`Soru ${index + 1} görseli`}
                    className="mt-3 max-h-44 rounded-xl border border-white/10 object-cover"
                  />
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary w-full py-3"
            onClick={handleSaveAndStart}
            disabled={saving}
          >
            {saving ? 'Kaydediliyor…' : '🚀 Kaydet ve Oyunu Başlat'}
          </button>
        </section>
      </div>
    </main>
  );
}
