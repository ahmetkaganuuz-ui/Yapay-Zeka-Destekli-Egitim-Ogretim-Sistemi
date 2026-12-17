'use client';

import { useEffect, useState } from 'react';

/**
 * Ses efektleri — harici dosya indirilmez, Web Audio API ile anlık üretilir.
 *  - doğru cevap: alkış + neşeli üçlü akor
 *  - yanlış cevap: kısa, düşen "ağğ" sesi
 *  - oyun sonu: yükselen zafer arpeji
 * Kullanıcı Ayarlar'dan kapatabilir (varsayılan açık).
 */

const SOUND_KEY = 'yorunge:sound';
const SOUND_EVENT = 'yorunge:sound';
let audioContext: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SOUND_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // depolama kapalıysa oturum boyunca geçerli olur
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

export function useSoundEnabled() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    const sync = () => setEnabled(isSoundEnabled());
    sync();
    window.addEventListener(SOUND_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SOUND_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return { enabled, setEnabled: setSoundEnabled };
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioContext) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audioContext = new Ctor();
    }
    if (audioContext.state === 'suspended') void audioContext.resume();
    return audioContext;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  endFreq?: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Birkaç elin çırpılması gibi kısa gürültü patlamaları. */
function playApplause(ctx: AudioContext, start: number, duration: number, volume: number) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const clapTimes: number[] = [];
  for (let t = 0; t < duration - 0.02; t += 0.035 + Math.random() * 0.03) clapTimes.push(t);
  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    let env = 0;
    for (const tc of clapTimes) {
      const d = (t - tc) / 0.009;
      if (d > -1 && d < 3) env += Math.exp(-d * d);
    }
    // Yavaşça azalan genel zarf
    env *= Math.max(0, 1 - t / duration);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1700;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** Doğru cevap: alkış + neşeli üçlü akor. */
export function playCorrect() {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  playApplause(ctx, now, 0.85, 0.5);
  playTone(ctx, 523.25, now, 0.16, 'triangle', 0.12);
  playTone(ctx, 659.25, now + 0.08, 0.16, 'triangle', 0.12);
  playTone(ctx, 783.99, now + 0.16, 0.28, 'triangle', 0.14);
}

/** Yanlış cevap: kısa, düşen "ağğ" sesi. */
export function playWrong() {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;

  // İki hafif detone testere dişi dalga insan sesine benzer bir "ağğ" verir.
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  oscA.type = 'sawtooth';
  oscB.type = 'sawtooth';
  oscA.frequency.setValueAtTime(210, now);
  oscA.frequency.exponentialRampToValueAtTime(115, now + 0.42);
  oscB.frequency.setValueAtTime(216, now);
  oscB.frequency.exponentialRampToValueAtTime(105, now + 0.46);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + 0.45);
  filter.Q.value = 2;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

  oscA.connect(filter);
  oscB.connect(filter);
  filter.connect(gain).connect(ctx.destination);
  oscA.start(now);
  oscB.start(now);
  oscA.stop(now + 0.5);
  oscB.stop(now + 0.5);
}

/** Oyun sonu: yükselen zafer arpeji + alkış. */
export function playWin() {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, index) => {
    playTone(ctx, freq, now + index * 0.12, 0.3, 'triangle', 0.13);
  });
  playApplause(ctx, now + 0.35, 1.1, 0.4);
}
