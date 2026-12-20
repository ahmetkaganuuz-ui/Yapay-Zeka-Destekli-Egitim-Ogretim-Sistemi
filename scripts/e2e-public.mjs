// Genel URL üzerinden uçtan uca oyun testi: iki ayrı istemci (telefon + bilgisayar)
// aynı PIN ile katılır, oyun başlatılır, sorular cevaplanır, sıralama doğrulanır.
//
//   bun scripts/e2e-public.mjs https://<proje>.vercel.app
//
const base = (process.argv[2] ?? 'https://yorunge-mu.vercel.app').replace(/\/$/, '');

const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const PC_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let failures = 0;
function check(label, ok, extra = '') {
  console.log(`${ok ? '✓' : '✗'} ${label}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failures += 1;
}

async function call(path, { method = 'GET', body, ua = PC_UA } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'User-Agent': ua },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* HTML veya boş */ }
  return { status: res.status, data, text };
}

const started = Date.now();

// 0) Site ve katalog erişilebilir mi?
const home = await call('/');
check('Ana sayfa erişilebilir (genel URL)', home.status === 200 && /yörünge|tübitak/i.test(home.text), `HTTP ${home.status}`);

const catalog = await call('/api/catalog?id=gunes-sistemi');
check('Katalog oyunu okundu', catalog.status === 200 && Boolean(catalog.data?.questions?.length), `${catalog.data?.questions?.length} soru`);

const quiz = catalog.data;
const questions = quiz.questions.slice(0, 3);

// 1) Öğretmen paneli akışı: testi kaydet → PIN
const created = await call('/api/quizzes', {
  method: 'POST',
  body: {
    teacherEmail: 'ogretmen@tubitak.local',
    title: quiz.title,
    subject: quiz.subject,
    difficulty: quiz.difficulty,
    gameMode: 'tower',
    questions: questions.map((q) => ({
      questionText: q.questionText,
      options: q.options,
      correctOptionIndex: q.correctOptionIndex,
      timeLimit: q.timeLimit,
    })),
  },
});
check('Oyun kuruldu (PIN üretildi)', created.status === 201 && Boolean(created.data?.pinCode), `PIN ${created.data?.pinCode} • store ${created.data?.store}`);
const pin = created.data?.pinCode;
const hostToken = created.data?.hostToken;

// 2) İki farklı cihaz aynı PIN ile katılır
const phone = await call(`/api/games/${pin}`, {
  method: 'POST',
  ua: PHONE_UA,
  body: { action: 'join', nickname: 'Telefon', realName: 'Deneme Telefon', skin: 'astro' },
});
const pc = await call(`/api/games/${pin}`, {
  method: 'POST',
  ua: PC_UA,
  body: { action: 'join', nickname: 'Bilgisayar', realName: 'Deneme Bilgisayar', skin: 'astro' },
});
check('Telefon katıldı', phone.status === 201 && Boolean(phone.data?.playerId), `HTTP ${phone.status}`);
check('Bilgisayar katıldı', pc.status === 201 && Boolean(pc.data?.playerId), `HTTP ${pc.status}`);

// Aynı adla gelen başkası jeton olmadan oyuncunun yerine geçememeli.
const hijack = await call(`/api/games/${pin}`, {
  method: 'POST',
  body: { action: 'join', nickname: 'Telefon', realName: 'Deneme Telefon', skin: 'astro' },
});
check('Jeton olmadan aynı adla giriş reddedildi', hijack.status === 409, `HTTP ${hijack.status}`);

const lobby = await call(`/api/games/${pin}?hostToken=${hostToken}`, { body: undefined });
check('Lobide iki oyuncu görünüyor', lobby.data?.players?.length === 2, (lobby.data?.players ?? []).map((p) => p.nickname).join(', '));

// 3) Oyunu başlat
const startRes = await call(`/api/games/${pin}`, { method: 'POST', body: { action: 'start', hostToken } });
check('Oyun başladı', startRes.status === 200 && startRes.data?.session?.status === 'active', startRes.data?.session?.status);

// 4) Sorular: telefon tümüne doğru, bilgisayar ilkine doğru + diğerlerine yanlış
for (let i = 0; i < questions.length; i += 1) {
  const q = questions[i];
  const wrong = (q.correctOptionIndex + 1) % q.options.length;

  const a1 = await call(`/api/games/${pin}`, { method: 'POST', ua: PHONE_UA, body: { action: 'answer', playerId: phone.data.playerId, playerToken: phone.data.playerToken, optionIndex: q.correctOptionIndex } });
  const a2 = await call(`/api/games/${pin}`, { method: 'POST', ua: PC_UA, body: { action: 'answer', playerId: pc.data.playerId, playerToken: pc.data.playerToken, optionIndex: i === 0 ? q.correctOptionIndex : wrong } });
  check(`Soru ${i + 1}: cevaplar kabul edildi`, a1.status === 200 && a2.status === 200,
    `telefon ${a1.data?.correct ? 'doğru' : 'yanlış'} ${a1.data?.gained ?? 0}p • bilgisayar ${a2.data?.correct ? 'doğru' : 'yanlış'} ${a2.data?.gained ?? 0}p`);

  const next = await call(`/api/games/${pin}`, { method: 'POST', body: { action: 'next', hostToken } });
  check(`Soru ${i + 1} sonrası ilerleme`, next.status === 200,
    i === questions.length - 1 ? `durum ${next.data?.session?.status}` : `soru ${(next.data?.session?.currentQuestionIndex ?? 0) + 1}`);
}

// 5) Final: sıralama / podyum
const final = await call(`/api/games/${pin}?hostToken=${hostToken}`);
const players = [...(final.data?.players ?? [])].sort((a, b) => b.score - a.score);
check('Oyun bitti', final.data?.session?.status === 'finished', final.data?.session?.status);
check('Telefon en yüksek puanla birinci', players[0]?.nickname === 'Telefon', players.map((p) => `${p.nickname}: ${p.score}p (${p.correctCount} doğru)`).join(' | '));
check('Puanlar sunucuda hesaplandı', players.every((p) => p.score > 0), players.map((p) => p.score).join(' / '));

// 6) Tekrar cevap reddedilmeli (oyun bitti)
const late = await call(`/api/games/${pin}`, { method: 'POST', body: { action: 'answer', playerId: phone.data.playerId, playerToken: phone.data.playerToken, optionIndex: 0 } });
check('Bitmiş oyuna cevap reddedildi', late.status === 409, `HTTP ${late.status}`);

console.log(`\n${failures === 0 ? '✓ TÜM ADIMLAR GEÇTİ' : `✗ ${failures} adım başarısız`} — ${base} (${Date.now() - started} ms)`);
process.exit(failures === 0 ? 0 : 1);
