// Yük testi: tek seferde onlarca öğrenciyle oyun akışını dener.
// Kapasite ve gecikmeyi ölçer; gerçek sınıf provası öncesi yerel sunucuda çalıştırılır.
//
//   bun scripts/load-test.mjs [taban-adres] [oyuncu-sayisi]
//   Örnek: bun scripts/load-test.mjs http://127.0.0.1:3234 50
// Varsayılan 50 oyuncudur; kapasite sınırı 150 oyuncudur.
//
// Bellek deposuyla denemek için sunucuyu şöyle başlat:
//   DATA_BACKEND=memory PORT=3234 bun run start
const base = (process.argv[2] ?? 'http://127.0.0.1:3234').replace(/\/$/, '');
const playerCount = Math.max(2, Number(process.argv[3]) || 50);

let failures = 0;
function check(label, ok, extra = '') {
  console.log(`${ok ? '✓' : '✗'} ${label}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failures += 1;
}

const latencies = [];
async function call(path, { method = 'GET', body } = {}) {
  const started = performance.now();
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // HTML veya boş
  }
  latencies.push(performance.now() - started);
  return { status: res.status, data };
}

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index];
}

async function timed(label, work) {
  const started = performance.now();
  const result = await work();
  console.log(`  ${label}: ${Math.round(performance.now() - started)} ms`);
  return result;
}

const quiz = await call('/api/quizzes', {
  method: 'POST',
  body: {
    teacherEmail: 'deneme@tubitak.local',
    title: `Yük Testi (${playerCount} oyuncu)`,
    subject: 'Fen',
    difficulty: 'easy',
    gameMode: 'tower',
    questions: [1, 2, 3].map((n) => ({
      questionText: `Test sorusu ${n}: Doğru seçenek hangisi?`,
      options: ['Doğru', 'Yanlış A', 'Yanlış B', 'Yanlış C'],
      correctOptionIndex: 0,
      timeLimit: 20,
    })),
  },
});
check('Test ve oturum oluşturuldu', quiz.status === 201 && Boolean(quiz.data?.pinCode));
const { pinCode: pin, hostToken } = quiz.data ?? {};

// Tüm oyuncular aynı anda katılır (okul ağında aynı IP'yi taklit eder).
const joins = await timed(`${playerCount} oyuncu katılıyor`, () =>
  Promise.all(
    Array.from({ length: playerCount }, (_, i) =>
      call(`/api/games/${pin}`, {
        method: 'POST',
        body: {
          action: 'join',
          nickname: `Oyuncu${String(i + 1).padStart(3, '0')}`,
          realName: `Öğrenci ${i + 1}`,
          skin: 'astro',
        },
      }),
    ),
  ),
);
const joined = joins.filter((r) => r.status === 201 && r.data?.playerId);
check('Tüm oyuncular katıldı', joined.length === playerCount, `${joined.length}/${playerCount}`);
check(
  'Her oyuncuya özel jeton verildi',
  joined.every((r) => typeof r.data?.playerToken === 'string' && r.data.playerToken.length === 64),
);

const start = await call(`/api/games/${pin}`, { method: 'POST', body: { action: 'start', hostToken } });
check('Oyun başladı', start.status === 200 && start.data?.session?.status === 'active');

for (let q = 0; q < 3; q += 1) {
  const answers = await timed(`${playerCount} oyuncu soru ${q + 1}'i cevaplıyor`, () =>
    Promise.all(
      joined.map((player, i) =>
        call(`/api/games/${pin}`, {
          method: 'POST',
          body: {
            action: 'answer',
            playerId: player.data.playerId,
            playerToken: player.data.playerToken,
            optionIndex: q === 2 && i % 3 === 0 ? 1 : 0,
          },
        }),
      ),
    ),
  );
  const okAnswers = answers.filter((r) => r.status === 200);
  check(
    `Soru ${q + 1}: cevaplar kabul edildi`,
    okAnswers.length === playerCount,
    `${okAnswers.length}/${playerCount}`,
  );
  const next = await call(`/api/games/${pin}`, { method: 'POST', body: { action: 'next', hostToken } });
  check(`Soru ${q + 1} sonrası ilerleme`, next.status === 200);
}

const final = await call(`/api/games/${pin}?hostToken=${hostToken}`);
check('Oyun bitti', final.data?.session?.status === 'finished', final.data?.session?.status);
check('Oyuncu sayısı korundu', final.data?.players?.length === playerCount, `${final.data?.players?.length}`);
check('Rapor üretildi', Boolean(final.data?.report), final.data?.report?.feedback?.length ? 'geri bildirim var' : '');

console.log(
  `\nGecikme: ort. ${Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)} ms · ` +
    `p95 ${Math.round(percentile(latencies, 95))} ms · en yavaş ${Math.round(Math.max(...latencies))} ms ` +
    `(${latencies.length} istek)`,
);
console.log(`\n${failures === 0 ? '✓ TÜM ADIMLAR GEÇTİ' : `✗ ${failures} adım başarısız`}`);
process.exit(failures === 0 ? 0 : 1);
