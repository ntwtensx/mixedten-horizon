/**
 * Cozy Ceramic & Magic Procedural Web Audio Synthesizer
 * - Auto-unlock บนมือถือ (iOS/Android) ตั้งแต่แตะหน้าจอครั้งแรก
 * - DynamicsCompressor กันเสียงพีคแตกเมื่อเอฟเฟกต์เล่นซ้อนกัน
 * - สุ่มขยับ Pitch ±4% เพื่อให้เสียงเคาะและเวทมนตร์ดูเป็นธรรมชาติ
 */

const SOUND_STORAGE_KEY = 'phasomsib_sfx_enabled';

let audioCtx = null;
let masterGain = null;
let cachedNoiseBuffer = null;
let unlockedListenersBound = false;

let soundEnabled = (() => {
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
})();

function jitter(value, pct = 0.04) {
  return value * (1 + (Math.random() * 2 - 1) * pct);
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    compressor.knee.setValueAtTime(18, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.14, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(soundEnabled ? 0.36 : 0, audioCtx.currentTime);

    masterGain.connect(compressor);
    compressor.connect(audioCtx.destination);
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function connectWithOptionalPan(ctx, node, pan = 0) {
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    node.connect(panner);
    panner.connect(masterGain);
    return;
  }
  node.connect(masterGain);
}

function playTone({
  freq = 440,
  endFreq = null,
  type = 'sine',
  duration = 0.15,
  delay = 0,
  gain = 0.2,
  attack = 0.008,
  pan = 0,
  filterFreq = null,
  filterType = 'lowpass'
}) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;

  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t);
  if (endFreq !== null && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  }

  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(attack, duration * 0.45));
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  let tail = osc;
  if (filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    tail.connect(filter);
    tail = filter;
  }

  tail.connect(env);
  connectWithOptionalPan(ctx, env, pan);

  osc.start(t);
  osc.stop(t + duration + 0.04);
}

function playNoise({
  duration = 0.18,
  delay = 0,
  gain = 0.14,
  filterType = 'bandpass',
  startFreq = 1400,
  endFreq = 600,
  q = 1.4,
  pan = 0
}) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;

  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, t);
  filter.frequency.setValueAtTime(Math.max(60, startFreq), t);
  if (endFreq && endFreq > 0) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t + duration);
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.02, duration * 0.3));
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  src.connect(filter);
  filter.connect(env);
  connectWithOptionalPan(ctx, env, pan);

  src.start(t);
  src.stop(t + duration + 0.04);
}

export function initAudioUnlock() {
  if (unlockedListenersBound || typeof window === 'undefined') return;
  unlockedListenersBound = true;

  const unlock = () => {
    const ctx = getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(next) {
  soundEnabled = Boolean(next);
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
  } catch {
    // ignore storage errors
  }

  if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(soundEnabled ? 0.36 : 0, audioCtx.currentTime, 0.02);
  }

  if (soundEnabled) {
    playCeramicTap();
  }
  return soundEnabled;
}

/** 1) เคาะเซรามิกอุ่นๆ (แตะไพ่ / ปุ่ม UI / สลับโหมด) */
export function playCeramicTap() {
  playTone({
    freq: jitter(840),
    endFreq: jitter(520),
    type: 'triangle',
    duration: 0.055,
    gain: 0.16,
    attack: 0.003,
    filterFreq: 1800,
    filterType: 'lowpass'
  });
  playTone({
    freq: jitter(1680),
    type: 'sine',
    duration: 0.032,
    gain: 0.06,
    attack: 0.002
  });
}

/** 2) กดพร้อม / ยกเลิกพร้อม */
export function playReadyToggle(isReady) {
  if (isReady) {
    playTone({ freq: 523.25, type: 'triangle', duration: 0.12, gain: 0.18 });
    playTone({ freq: 783.99, type: 'sine', duration: 0.22, delay: 0.06, gain: 0.2 });
  } else {
    playTone({ freq: 587.33, type: 'triangle', duration: 0.11, gain: 0.15 });
    playTone({ freq: 440, type: 'sine', duration: 0.16, delay: 0.055, gain: 0.14 });
  }
}

/** 3) นับถอยหลัง 3 - 2 - 1 (เสียงมาริมบาใสไล่โน้ตขึ้น) */
export function playCountdownTick(sec) {
  const noteMap = { 3: 523.25, 2: 659.25, 1: 783.99 };
  const f = noteMap[sec] || 523.25;
  playTone({ freq: f, type: 'triangle', duration: 0.18, gain: 0.22, attack: 0.004 });
  playTone({ freq: f * 2, type: 'sine', duration: 0.12, gain: 0.08, attack: 0.004 });
}

/** 4) แจกไพ่เริ่มต้นรอบใหม่ */
export function playDealFan() {
  const freqs = [523.25, 587.33, 659.25, 783.99, 1046.5];
  freqs.forEach((f, idx) => {
    const d = idx * 0.055;
    playNoise({
      duration: 0.05,
      delay: d,
      gain: 0.08,
      filterType: 'highpass',
      startFreq: 1800,
      endFreq: 900
    });
    playTone({
      freq: jitter(f, 0.015),
      type: 'sine',
      duration: 0.14,
      delay: d,
      gain: 0.12,
      pan: (idx - 2) * 0.22
    });
  });
}

/** 5) จั่วกองกลาง / เก็บไพ่ทิ้ง: แสงวาบ -> ลำแสงวาร์ป -> เข้ามือ (ตรงจังหวะ 0.40s) */
export function playDrawWarp(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  // วาบแสงเริ่มต้นที่กองไพ่
  playTone({ freq: jitter(1046.5), endFreq: 1567.98, type: 'sine', duration: 0.16, gain: 0.18 * scale });
  playTone({ freq: jitter(2093), type: 'sine', duration: 0.12, delay: 0.015, gain: 0.08 * scale });

  // ลำแสงวาร์ปพุ่งขึ้น
  playTone({
    freq: 340,
    endFreq: 960,
    type: 'triangle',
    duration: 0.34,
    delay: 0.05,
    gain: 0.12 * scale,
    filterFreq: 1900
  });
  playNoise({
    duration: 0.3,
    delay: 0.06,
    gain: 0.08 * scale,
    filterType: 'bandpass',
    startFreq: 700,
    endFreq: 2400,
    q: 2.2
  });

  // วาบแสงตอนรวมตัวเข้าช่องไพ่ในมือ (405ms)
  playTone({
    freq: jitter(587.33),
    endFreq: 880,
    type: 'triangle',
    duration: 0.13,
    delay: 0.4,
    gain: 0.18 * scale,
    attack: 0.004
  });
  playTone({
    freq: jitter(1174.66),
    type: 'sine',
    duration: 0.22,
    delay: 0.41,
    gain: 0.13 * scale
  });
}

/** 6) ทิ้งไพ่: กะพริบวาบ -> ระเบิดฟุ้งสลาย -> รวมตัวตกลงแท่นทิ้ง 3D (560ms) */
export function playDiscardDissolve(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  // แสงกะพริบวาบที่มือ + เสียงฟู่ละอองฟุ้งกระจาย
  playTone({ freq: jitter(987.77), endFreq: 659.25, type: 'sine', duration: 0.14, gain: 0.16 * scale });
  playNoise({
    duration: 0.32,
    delay: 0.01,
    gain: 0.16 * scale,
    filterType: 'bandpass',
    startFreq: 2200,
    endFreq: 520,
    q: 1.2
  });

  // ละอองลอยหมุนวนกลางอากาศ
  [880, 740, 622].forEach((f, idx) => {
    playTone({
      freq: jitter(f, 0.02),
      type: 'sine',
      duration: 0.14,
      delay: 0.11 + idx * 0.075,
      gain: 0.07 * scale
    });
  });

  // จังหวะรวมตัวก่อรูปไพ่บนแท่นกองทิ้ง (560ms)
  playTone({
    freq: jitter(520),
    endFreq: 240,
    type: 'triangle',
    duration: 0.09,
    delay: 0.56,
    gain: 0.18 * scale,
    attack: 0.003
  });
  playTone({
    freq: jitter(1318.5),
    type: 'sine',
    duration: 0.2,
    delay: 0.57,
    gain: 0.11 * scale
  });
}

/** 7) จับคู่ในมือติดออร่าเพลิงเวทมนตร์ (สูงและสว่างขึ้นตามจำนวนคู่ 1 -> 2 -> 3) */
export function playPairSparkle(pairCount = 1) {
  const chords = {
    1: [523.25, 659.25, 783.99],
    2: [587.33, 739.99, 880, 1174.66],
    3: [659.25, 830.61, 987.77, 1318.51, 1661.22]
  };
  const notes = chords[Math.max(1, Math.min(3, pairCount))] || chords[1];
  notes.forEach((f, i) => {
    playTone({
      freq: f,
      type: 'sine',
      duration: 0.34,
      delay: i * 0.055,
      gain: 0.14,
      pan: (i - (notes.length - 1) / 2) * 0.2
    });
    playTone({
      freq: f * 2,
      type: 'triangle',
      duration: 0.2,
      delay: i * 0.055 + 0.01,
      gain: 0.045
    });
  });
}

/** 8) เปิดศึกดวลพลังเวท (วางหน้าไพ่ทับกัน) */
export function playDuelStart() {
  playTone({ freq: 220, endFreq: 554.37, type: 'sawtooth', duration: 0.36, gain: 0.13, filterFreq: 1300 });
  playTone({ freq: 330, endFreq: 880, type: 'triangle', duration: 0.42, delay: 0.05, gain: 0.16 });
  playNoise({ duration: 0.38, delay: 0.04, gain: 0.12, filterType: 'bandpass', startFreq: 500, endFreq: 2600, q: 1.8 });
}

/** 9) กดเลือก ค้อน / กรรไกร / กระดาษ ในศึกดวล */
export function playDuelChoiceLock() {
  playTone({ freq: 698.46, endFreq: 1046.5, type: 'triangle', duration: 0.11, gain: 0.18, attack: 0.004 });
  playTone({ freq: 1396.91, type: 'sine', duration: 0.14, delay: 0.03, gain: 0.09 });
}

/** 10) ลำแสงปะทะกันแต่ละยก */
export function playBeamClash(outcome = 'draw') {
  playNoise({ duration: 0.28, gain: 0.16, filterType: 'bandpass', startFreq: 900, endFreq: 1800, q: 1.5 });
  if (outcome === 'draw') {
    playTone({ freq: 440, endFreq: 466.16, type: 'triangle', duration: 0.24, gain: 0.16 });
    playTone({ freq: 659.25, endFreq: 622.25, type: 'sine', duration: 0.24, gain: 0.12 });
  } else {
    playTone({ freq: 392, endFreq: 783.99, type: 'sawtooth', duration: 0.28, gain: 0.13, filterFreq: 1600 });
    playTone({ freq: 587.33, endFreq: 1174.66, type: 'triangle', duration: 0.3, delay: 0.04, gain: 0.17 });
  }
}

/** 11) พลังเวทพุ่งระเบิดใส่คู่อริ */
export function playDuelExplosion() {
  // Sub-bass impact drop
  playTone({ freq: 155, endFreq: 36, type: 'sine', duration: 0.52, gain: 0.34, attack: 0.005 });
  playTone({ freq: 240, endFreq: 58, type: 'triangle', duration: 0.38, gain: 0.2, attack: 0.005 });
  // Noise blast
  playNoise({ duration: 0.48, gain: 0.24, filterType: 'lowpass', startFreq: 2600, endFreq: 260, q: 0.9 });
  // Sparkle scatter
  [1046.5, 1318.5, 1568, 2093].forEach((f, idx) => {
    playTone({
      freq: jitter(f),
      type: 'sine',
      duration: 0.26,
      delay: 0.08 + idx * 0.05,
      gain: 0.09,
      pan: (idx - 1.5) * 0.45
    });
  });
}

/** 12) โล่แก้วป้องกันสำเร็จ (ผู้เปิดศึกดวลแพ้ ไม่สลับไพ่) */
export function playShieldDeflect() {
  [880, 1108.73, 1318.51, 1760].forEach((f, idx) => {
    playTone({
      freq: f,
      type: 'sine',
      duration: 0.35,
      delay: idx * 0.04,
      gain: 0.14
    });
  });
  playNoise({ duration: 0.2, gain: 0.09, filterType: 'highpass', startFreq: 2400, endFreq: 1200 });
}

/** 13) ไพ่สองใบลอยสลับข้ามโต๊ะ (Stereo Panner ซ้าย <-> ขวา) */
export function playCardSwap() {
  playTone({ freq: 523.25, endFreq: 1046.5, type: 'sine', duration: 0.45, gain: 0.16, pan: -0.75 });
  playTone({ freq: 1046.5, endFreq: 587.33, type: 'triangle', duration: 0.45, delay: 0.06, gain: 0.15, pan: 0.75 });
  playTone({ freq: 1318.51, type: 'sine', duration: 0.28, delay: 0.42, gain: 0.15, pan: 0 });
}

/** 14) เมโลดี้ฉลองประกาศน็อก 3 คู่ (Cozy Harp + Celesta Fanfare) */
export function playKnockFanfare() {
  const melody = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
  melody.forEach((f, idx) => {
    const d = idx * 0.075;
    playTone({
      freq: f,
      type: 'triangle',
      duration: 0.48,
      delay: d,
      gain: 0.17,
      pan: ((idx % 2 === 0 ? -1 : 1) * 0.25)
    });
    playTone({
      freq: f * 2,
      type: 'sine',
      duration: 0.32,
      delay: d + 0.015,
      gain: 0.06
    });
  });
  // Warm bass chord underneath
  playTone({ freq: 261.63, type: 'sine', duration: 0.9, delay: 0.05, gain: 0.15 });
  playTone({ freq: 392.0, type: 'sine', duration: 0.85, delay: 0.12, gain: 0.12 });
}

/** 15) ไพ่เวทเพลิงสีรุ้งเผาการ์ด: เปลวไฟคำราม + ระฆังสีรุ้งไล่เสียง + สับเปลี่ยนไพ่คืนทุกคน */
export function playRainbowBurn() {
  // เปลวเพลิงเวทลุกโชน
  playNoise({
    duration: 0.72,
    delay: 0.02,
    gain: 0.24,
    filterType: 'bandpass',
    startFreq: 380,
    endFreq: 2600,
    q: 1.1
  });
  playTone({ freq: 185, endFreq: 52, type: 'sine', duration: 0.45, gain: 0.26, attack: 0.006 });

  // ไล่โน้ตสีรุ้งพราวขึ้น (Prismatic Arpeggio)
  const prismNotes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.51];
  prismNotes.forEach((f, idx) => {
    playTone({
      freq: f,
      type: 'sine',
      duration: 0.34,
      delay: 0.08 + idx * 0.055,
      gain: 0.13,
      pan: ((idx - 3) / 3) * 0.65
    });
  });

  // จังหวะไพ่ใหม่ถูกแจกกลับมาเข้ามือทุกคน (880ms)
  playNoise({
    duration: 0.26,
    delay: 0.82,
    gain: 0.12,
    filterType: 'highpass',
    startFreq: 1900,
    endFreq: 850
  });
  [659.25, 987.77, 1318.51].forEach((f, idx) => {
    playTone({
      freq: f,
      type: 'triangle',
      duration: 0.24,
      delay: 0.88 + idx * 0.06,
      gain: 0.14
    });
  });
}