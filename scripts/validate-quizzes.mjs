#!/usr/bin/env node
/**
 * data/quizler/*.json doğrulaması:
 *  - id/başlık/ders/zorluk alanları
 *  - her soruda tam 4 seçenek, boş seçenek yok
 *  - doğru cevap seçeneklerden biri ve tekrar eden seçenek yok
 *  - görsel yolu verilmişse public/ altında dosya var mı
 *  - id'ler benzersiz mi
 * Hatalı dosya varsa çıkış kodu 1 olur.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dir = path.join(root, 'data', 'quizler');
const publicDir = path.join(root, 'public');
const difficulties = new Set(['easy', 'medium', 'hard']);

const errors = [];
const warnings = [];
const ids = new Map();
let quizCount = 0;
let questionCount = 0;
const perSubject = new Map();

const files = fs
  .readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .sort();

for (const file of files) {
  const where = `data/quizler/${file}`;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  } catch (error) {
    errors.push(`${where}: geçersiz JSON (${error.message})`);
    continue;
  }

  const id = String(data.id ?? '').trim();
  if (!id) errors.push(`${where}: "id" eksik`);
  else if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${where}: id yalnızca küçük harf, sayı ve tire içermeli (${id})`);
  else if (id !== file.replace(/\.json$/, '')) warnings.push(`${where}: id dosya adıyla aynı değil (${id})`);
  else if (ids.has(id)) errors.push(`${where}: id tekrar ediyor (${ids.get(id)})`);
  else ids.set(id, where);

  if (!String(data.title ?? '').trim()) errors.push(`${where}: "title" eksik`);
  if (!String(data.subject ?? '').trim()) errors.push(`${where}: "subject" eksik`);
  if (!difficulties.has(data.difficulty)) errors.push(`${where}: "difficulty" easy|medium|hard olmalı`);

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    errors.push(`${where}: soru listesi boş`);
    continue;
  }

  quizCount += 1;
  perSubject.set(data.subject, (perSubject.get(data.subject) ?? 0) + 1);

  data.questions.forEach((row, index) => {
    const label = `${where} #${index + 1}`;
    if (!Array.isArray(row) || row.length < 5) {
      errors.push(`${label}: [soru, doğru, y1, y2, y3, görsel?] biçiminde olmalı`);
      return;
    }
    const [text, correct, ...rest] = row.map((value) => String(value ?? '').trim());
    if (!text) errors.push(`${label}: soru metni boş`);
    if (!correct) errors.push(`${label}: doğru cevap boş`);
    const wrong = rest.slice(0, 3);
    if (wrong.length !== 3 || wrong.some((option) => !option)) {
      errors.push(`${label}: üç çeldirici gerekli`);
    }
    const options = [correct, ...wrong];
    if (new Set(options).size !== options.length) errors.push(`${label}: seçenekler tekrar ediyor`);
    const image = rest[3];
    if (image) {
      if (!image.startsWith('/')) errors.push(`${label}: görsel yolu "/" ile başlamalı (${image})`);
      else if (!fs.existsSync(path.join(publicDir, image))) {
        errors.push(`${label}: görsel dosyası yok -> public${image}`);
      }
    }
    questionCount += 1;
  });
}

for (const warning of warnings) console.warn(`uyarı: ${warning}`);

if (errors.length > 0) {
  console.error(`✖ ${errors.length} hata bulundu:`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`✓ ${quizCount} soru dosyası, ${questionCount} soru doğrulandı.`);
for (const [subject, count] of [...perSubject.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${subject.padEnd(16)} ${count} dosya`);
}
