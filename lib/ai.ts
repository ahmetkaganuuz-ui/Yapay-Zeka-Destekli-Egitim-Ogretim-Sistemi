import type { Difficulty, GameMode } from '@/lib/types';
import { analyzeQuestionTime } from '@/lib/questionTime';

/**
 * OpenAI uyumlu herhangi bir sağlayıcıyla konuşan ince istemci.
 * AI_BASE_URL / AI_API_KEY / AI_TEXT_MODEL / AI_IMAGE_MODEL ile yapılandırılır.
 */

export interface GenerateQuestionsInput {
  topic: string;
  subject: string;
  difficulty: Difficulty;
  count: number;
  exampleFormat?: string;
  sourceText?: string;
  gameMode: GameMode;
  language?: 'tr' | 'en';
}

export interface DraftQuestion {
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  timeLimit: number;
  imagePrompt?: string;
}

const difficultyHints: Record<Difficulty, string> = {
  easy: 'ilkokul/ortaokul seviyesi, tek adımlı, doğrudan bilgi soruları',
  medium: 'ortaokul/lise seviyesi, kavramları karşılaştıran sorular',
  hard: 'lise/olimpiyat seviyesi, çok adımlı akıl yürütme gerektiren sorular',
};

function aiConfig() {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  const textModel = process.env.AI_TEXT_MODEL ?? 'gpt-4o-mini';
  return { apiKey, baseUrl, textModel };
}

type ImageProvider = 'gemini' | 'openai';

/**
 * Görsel üretimi ayrı yapılandırılabilir: metin ve görsel farklı sağlayıcılardan
 * gelebilir (ör. metin Groq, görsel Gemini). AI_IMAGE_* tanımlı değilse AI_*
 * değerlerine düşer.
 */
function imageConfig() {
  const baseUrl = (
    process.env.AI_IMAGE_BASE_URL ??
    process.env.AI_BASE_URL ??
    'https://api.openai.com/v1'
  ).replace(/\/$/, '');
  const apiKey = process.env.AI_IMAGE_API_KEY ?? process.env.AI_API_KEY;
  const explicit = (process.env.AI_IMAGE_PROVIDER ?? '').trim().toLowerCase();
  const provider: ImageProvider =
    explicit === 'gemini' || baseUrl.includes('generativelanguage.googleapis.com')
      ? 'gemini'
      : 'openai';
  const model =
    process.env.AI_IMAGE_MODEL ?? (provider === 'gemini' ? 'gemini-2.5-flash-image' : 'gpt-image-1');
  return { provider, baseUrl, apiKey, model };
}

/**
 * Görsel üretiminin neden yapılamadığını söyler; yapılabiliyorsa null döner.
 * Metin sağlayıcısı görsel desteklemiyorsa (Groq gibi) sessizce 404 almak
 * yerine anlaşılır bir mesaj dönmek için kullanılır.
 */
export function imageConfigIssue(): string | null {
  const { provider, baseUrl, apiKey } = imageConfig();
  if (!apiKey) {
    return 'Görsel üretimi için AI_IMAGE_API_KEY (veya AI_API_KEY) tanımlı değil.';
  }
  if (provider === 'openai' && /groq\.com/i.test(baseUrl) && !process.env.AI_IMAGE_BASE_URL) {
    return (
      'Groq görsel üretmiyor. Görsel için AI_IMAGE_PROVIDER=gemini ve Google AI Studio ' +
      'anahtarı (AI_IMAGE_API_KEY) ekleyin veya görsel destekli bir sağlayıcı seçin.'
    );
  }
  return null;
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY);
}

async function callAi(path: string, body: unknown): Promise<unknown> {
  const { apiKey, baseUrl } = aiConfig();
  if (!apiKey) {
    throw new AiNotConfiguredError();
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`AI sağlayıcı hatası (${response.status}): ${detail.slice(0, 400)}`);
  }

  return response.json();
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      'AI API anahtarı tanımlı değil. .env dosyasına AI_API_KEY (ve gerekirse AI_BASE_URL) ekleyin.',
    );
    this.name = 'AiNotConfiguredError';
  }
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();
  const start = candidate.search(/[[{]/);
  if (start === -1) throw new Error('AI yanıtında JSON bulunamadı.');
  const end = Math.max(candidate.lastIndexOf(']'), candidate.lastIndexOf('}'));
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function generateQuestions(input: GenerateQuestionsInput): Promise<DraftQuestion[]> {
  const { textModel } = aiConfig();
  const count = Math.max(1, Math.min(30, Math.round(input.count)));
  const language = input.language === 'en' ? 'English' : 'Türkçe';

  const system = [
    'Sen deneyimli bir öğretmensin ve çoktan seçmeli sınav soruları hazırlıyorsun.',
    `Soruları ${language} dilinde yaz.`,
    'Kurallar:',
    '- Her soru tam olarak 4 seçenekli olmalı (A, B, C, D).',
    '- Yalnızca tek bir doğru cevap olmalı, çeldiriciler mantıklı ama yanlış olmalı.',
    '- Sorular kesin bilgiye dayanmalı; "şans", "tahmin" veya öznel ifade içermemeli.',
    '- Görsel gerektiren sorularda imagePrompt alanına İngilizce, kısa bir görsel istemi yaz.',
    'Yanıtını SADECE şu JSON şemasıyla ver:',
    '{"questions":[{"questionText":"...","options":["...","...","...","..."],"correctOptionIndex":0,"timeLimit":20,"imagePrompt":"..."}]}',
  ].join('\n');

  const userParts: string[] = [
    `Konu: ${input.topic || input.subject}`,
    `Ders: ${input.subject}`,
    `Zorluk: ${input.difficulty} (${difficultyHints[input.difficulty]})`,
    `Soru sayısı: ${count}`,
  ];

  if (input.exampleFormat?.trim()) {
    userParts.push(
      `Öğretmenin istediği örnek soru formatı (buna benzemesine dikkat et):\n${input.exampleFormat.trim()}`,
    );
  }

  if (input.sourceText?.trim()) {
    const trimmed = input.sourceText.trim().slice(0, 20000);
    userParts.push(`Aşağıdaki kaynak dokümandan sorular üret:\n---\n${trimmed}\n---`);
  }

  const payload = (await callAi('/chat/completions', {
    model: textModel,
    temperature: 0.4,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: userParts.join('\n\n') },
    ],
  })) as { choices?: Array<{ message?: { content?: string } }> };

  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI boş yanıt döndürdü.');

  const parsed = extractJson(content) as { questions?: unknown };
  const list = Array.isArray(parsed.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [];
  if (list.length === 0) throw new Error('AI geçerli soru üretmedi.');

  return (list as Array<Record<string, unknown>>).slice(0, count).map((raw) => {
    const options = Array.isArray(raw.options)
      ? (raw.options as unknown[]).map((o) => String(o)).slice(0, 4)
      : [];
    while (options.length < 4) options.push(`Seçenek ${options.length + 1}`);
    const idx = Number(raw.correctOptionIndex);
    const questionText = String(raw.questionText ?? 'Soru');
    return {
      questionText,
      options,
      correctOptionIndex: Number.isInteger(idx) && idx >= 0 && idx < 4 ? idx : 0,
      timeLimit: analyzeQuestionTime({
        text: questionText,
        options,
        difficulty: input.difficulty,
        subject: input.subject,
      }),
      imagePrompt: typeof raw.imagePrompt === 'string' ? raw.imagePrompt : undefined,
    };
  });
}

export interface GeneratedImage {
  bytes: Uint8Array;
  contentType: string;
}

/**
 * Görseli üretir ve ham baytlarını döndürür; böylece çağıran katman onu
 * Supabase Storage'a yükleyebilir (base64 data URL veritabanına yazılmaz).
 */
export async function generateImage(prompt: string): Promise<GeneratedImage> {
  const { provider, baseUrl, apiKey, model } = imageConfig();
  const fullPrompt = `${prompt}. Eğitim materyali için temiz, renkli, düşük detaylı illüstrasyon; metin içermesin.`;

  if (!apiKey) throw new AiNotConfiguredError();

  if (provider === 'gemini') {
    const root = baseUrl.replace(/\/(v1beta|v1|openai)\/?$/i, '');
    const url = `${root}/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`AI sağlayıcı hatası (${response.status}): ${detail.slice(0, 400)}`);
    }
    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
      }>;
    };
    const part = payload.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part?.inlineData?.data) throw new Error('Görsel modeli görsel döndürmedi.');
    return {
      bytes: new Uint8Array(Buffer.from(part.inlineData.data, 'base64')),
      contentType: part.inlineData.mimeType || 'image/png',
    };
  }

  const payload = (await callAi('/images/generations', {
    model,
    prompt: fullPrompt,
    size: '1024x1024',
    n: 1,
  })) as { data?: Array<{ url?: string; b64_json?: string }> };

  const first = payload.data?.[0];
  if (first?.url) {
    const response = await fetch(first.url);
    if (!response.ok) throw new Error('Üretilen görsel indirilemedi.');
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() || 'image/png';
    return {
      bytes: new Uint8Array(await response.arrayBuffer()),
      contentType,
    };
  }
  if (first?.b64_json) {
    return {
      bytes: new Uint8Array(Buffer.from(first.b64_json, 'base64')),
      contentType: 'image/png',
    };
  }
  throw new Error('Görsel üretilemedi.');
}
