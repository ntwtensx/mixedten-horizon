/**
 * Grand Mystical & Arcane Procedural Web Audio Synthesizer
 * - โทนเวทมนตร์ขลัง หวือหวา (Ethereal Chimes + Sweeping Arcane Whooshes + Deep Resonance)
 * - เสียงไฟเผาไหม้ดัง "ฟุ่ม..!" สำหรับไพ่เวทเพลิงสีรุ้ง
 * - ซิงค์เวลาเป๊ะกับแอนิเมชันที่ช้าลงและชัดเจนขึ้นทุกจังหวะ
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

function jitter(value, pct = 0.035) {
  return value * (1 + (Math.random() * 2 - 1) * pct);
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
    compressor.knee.setValueAtTime(16, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(5, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(soundEnabled ? 0.42 : 0, audioCtx.currentTime);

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
  const length = ctx.sampleRate * 2;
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
  duration = 0.25,
  delay = 0,
  gain = 0.2,
  attack = 0.012,
  pan = 0,
  detune = 0,
  filterFreq = null,
  filterEndFreq = null,
  filterType = 'lowpass',
  filterQ = 1.2
}) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;

  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.detune.setValueAtTime(detune, t);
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
    filter.Q.setValueAtTime(filterQ, t);
    filter.frequency.setValueAtTime(filterFreq, t);
    if (filterEndFreq && filterEndFreq > 0) {
      filter.frequency.exponentialRampToValueAtTime(filterEndFreq, t + duration);
    }
    tail.connect(filter);
    tail = filter;
  }

  tail.connect(env);
  connectWithOptionalPan(ctx, env, pan);

  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playNoise({
  duration = 0.35,
  delay = 0,
  gain = 0.16,
  attack = 0.03,
  filterType = 'bandpass',
  startFreq = 1200,
  midFreq = null,
  endFreq = 450,
  q = 1.6,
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
  filter.frequency.setValueAtTime(Math.max(50, startFreq), t);
  if (midFreq && midFreq > 0) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(50, midFreq), t + duration * 0.42);
    filter.frequency.exponentialRampToValueAtTime(Math.max(50, endFreq), t + duration);
  } else if (endFreq && endFreq > 0) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(50, endFreq), t + duration);
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(attack, duration * 0.4));
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  src.connect(filter);
  filter.connect(env);
  connectWithOptionalPan(ctx, env, pan);

  src.start(t);
  src.stop(t + duration + 0.05);
}

/** ระฆังคริสตัลขลังๆ มีกังวานคู่ Harmonic + Shimmer */
function playMysticBell(freq, { delay = 0, duration = 0.72, gain = 0.16, pan = 0 } = {}) {
  playTone({ freq, type: 'sine', duration, delay, gain, attack: 0.006, pan });
  playTone({ freq: freq * 2, type: 'triangle', duration: duration * 0.7, delay: delay + 0.006, gain: gain * 0.36, attack: 0.005, pan, detune: 5 });
  playTone({ freq: freq * 3.01, type: 'sine', duration: duration * 0.45, delay: delay + 0.01, gain: gain * 0.16, attack: 0.004, pan });
}

/** เสียงหวือหวาเวทมนตร์ (Sweeping Arcane Whoosh) */
function playArcaneWhoosh({
  delay = 0,
  duration = 0.65,
  startFreq = 260,
  peakFreq = 2400,
  endFreq = 420,
  gain = 0.18,
  pan = 0
} = {}) {
  playNoise({
    delay,
    duration,
    gain,
    attack: duration * 0.28,
    filterType: 'bandpass',
    startFreq,
    midFreq: peakFreq,
    endFreq,
    q: 2.8,
    pan
  });
  playTone({
    delay,
    duration: duration * 0.9,
    freq: startFreq * 0.75,
    endFreq: peakFreq * 0.36,
    type: 'sine',
    gain: gain * 0.48,
    attack: duration * 0.25,
    pan
  });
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
    masterGain.gain.setTargetAtTime(soundEnabled ? 0.42 : 0, audioCtx.currentTime, 0.02);
  }

  if (soundEnabled) {
    playCeramicTap();
  }
  return soundEnabled;
}

/** 1) แตะไพ่ / ปุ่ม UI: ระฆังแก้วคริสตัลสั้นอุ่นขลัง */
export function playCeramicTap() {
  playMysticBell(jitter(987.77), { duration: 0.18, gain: 0.11 });
  playTone({
    freq: jitter(580),
    endFreq: jitter(390),
    type: 'triangle',
    duration: 0.06,
    gain: 0.12,
    attack: 0.003
  });
}

/** 2) กดพร้อม / ยกเลิกพร้อม: คอร์ดร่ายเวทขลัง */
export function playReadyToggle(isReady) {
  if (isReady) {
    playArcaneWhoosh({ duration: 0.36, startFreq: 320, peakFreq: 1800, endFreq: 700, gain: 0.1 });
    playMysticBell(523.25, { duration: 0.55, gain: 0.14, pan: -0.25 });
    playMysticBell(783.99, { delay: 0.08, duration: 0.65, gain: 0.16, pan: 0.25 });
    playMysticBell(1046.5, { delay: 0.16, duration: 0.72, gain: 0.13, pan: 0 });
  } else {
    playMysticBell(659.25, { duration: 0.35, gain: 0.12 });
    playMysticBell(440, { delay: 0.08, duration: 0.42, gain: 0.11 });
  }
}

/** 3) นับถอยหลัง 3 - 2 - 1: ระฆังวิหารเวทมนตร์กังวาน */
export function playCountdownTick(sec) {
  const noteMap = { 3: 440, 2: 554.37, 1: 659.25 };
  const f = noteMap[sec] || 440;
  playTone({ freq: f * 0.5, type: 'sine', duration: 0.55, gain: 0.14, attack: 0.02 });
  playMysticBell(f, { duration: 0.65, gain: 0.18 });
}

/** 4) แจกไพ่เริ่มต้นรอบใหม่: ลมเวทหวือหวา + ฮาร์ปไล่โน้ตเปิดวงแหวน */
export function playDealFan() {
  playArcaneWhoosh({ duration: 0.9, startFreq: 240, peakFreq: 2200, endFreq: 520, gain: 0.16 });
  playTone({ freq: 146.83, type: 'sine', duration: 1.2, gain: 0.15, attack: 0.12 });
  const notes = [440, 523.25, 659.25, 783.99, 987.77, 1318.51];
  notes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.01), {
      delay: 0.06 + idx * 0.095,
      duration: 0.65,
      gain: 0.11,
      pan: ((idx - 2.5) / 2.5) * 0.5
    });
  });
}

/** 5) จั่วกองกลาง / เก็บไพ่ทิ้ง: แสงวาบขลัง -> หวือหวาวาร์ปยาว 0.85 วิ -> คริสตัลลงมือ (ซิงค์ 1.38 วิ) */
export function playDrawWarp(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  // 1) วาบแสงเริ่มต้น + กังวานวงแหวนบนโต๊ะ
  playTone({ freq: 196, endFreq: 293.66, type: 'sine', duration: 0.75, gain: 0.14 * scale, attack: 0.04 });
  playMysticBell(jitter(1174.66), { duration: 0.55, gain: 0.16 * scale });

  // 2) เสียงหวือหวาลำแสงวาร์ปพุ่งโค้ง (0.08s - 0.88s)
  playArcaneWhoosh({
    delay: 0.08,
    duration: 0.82,
    startFreq: 280,
    peakFreq: 2900,
    endFreq: 680,
    gain: 0.18 * scale
  });
  playTone({
    delay: 0.1,
    duration: 0.76,
    freq: 330,
    endFreq: 1174.66,
    type: 'triangle',
    gain: 0.1 * scale,
    attack: 0.12,
    filterFreq: 2200
  });

  // 3) วาบแสงรวมตัวลงช่องไพ่ในมือ (0.86s)
  playMysticBell(jitter(659.25), { delay: 0.86, duration: 0.62, gain: 0.18 * scale, pan: -0.2 });
  playMysticBell(jitter(987.77), { delay: 0.92, duration: 0.68, gain: 0.16 * scale, pan: 0.2 });
  playMysticBell(jitter(1318.51), { delay: 0.98, duration: 0.72, gain: 0.12 * scale });
}

/** 6) ทิ้งไพ่: กะพริบวาบ -> หวือหวาสลายฟุ้ง + วงแหวนหมุนกลับ -> ผนึกไพ่ลงแท่น (ซิงค์ 1.65 วิ) */
export function playDiscardDissolve(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  // 1) กะพริบวาบ + ระเบิดฟุ้งที่มือ
  playMysticBell(jitter(1046.5), { duration: 0.42, gain: 0.14 * scale });
  playArcaneWhoosh({
    delay: 0.02,
    duration: 0.95,
    startFreq: 2400,
    peakFreq: 900,
    endFreq: 240,
    gain: 0.2 * scale
  });

  // 2) ละอองหมุนวนทวนเข็มกลางอากาศ
  [987.77, 830.61, 659.25, 523.25].forEach((f, idx) => {
    playMysticBell(jitter(f, 0.015), {
      delay: 0.16 + idx * 0.15,
      duration: 0.45,
      gain: 0.08 * scale,
      pan: ((idx % 2 === 0 ? -1 : 1) * 0.4)
    });
  });

  // 3) จังหวะรวมตัวก่อรูปไพ่บนกองทิ้ง 3D (1.02s)
  playTone({
    freq: 360,
    endFreq: 130,
    type: 'triangle',
    duration: 0.22,
    delay: 1.02,
    gain: 0.18 * scale,
    attack: 0.008
  });
  playMysticBell(jitter(1318.51), { delay: 1.04, duration: 0.65, gain: 0.15 * scale });
  playMysticBell(jitter(1567.98), { delay: 1.12, duration: 0.58, gain: 0.11 * scale });
}

/** 7) จับคู่ในมือติดออร่าเพลิงเวทมนตร์ (ฮาร์ปคริสตัลขลังไล่ระดับ 1 -> 2 -> 3) */
export function playPairSparkle(pairCount = 1) {
  const chords = {
    1: [523.25, 659.25, 783.99, 1046.5],
    2: [587.33, 739.99, 880, 1174.66, 1479.98],
    3: [659.25, 830.61, 987.77, 1318.51, 1661.22, 1975.53]
  };
  const notes = chords[Math.max(1, Math.min(3, pairCount))] || chords[1];
  playArcaneWhoosh({ duration: 0.55, startFreq: 420, peakFreq: 2600, endFreq: 900, gain: 0.1 });
  notes.forEach((f, i) => {
    playMysticBell(f, {
      delay: i * 0.075,
      duration: 0.72,
      gain: 0.13,
      pan: ((i - (notes.length - 1) / 2) / Math.max(1, notes.length)) * 0.8
    });
  });
}

/** 8) เปิดศึกดวลพลังเวท: เสียงร่ายมหาเวทขลัง + หวือหวาแรงอัด */
export function playDuelStart() {
  playTone({ freq: 110, endFreq: 220, type: 'sawtooth', duration: 0.85, gain: 0.14, attack: 0.06, filterFreq: 420, filterEndFreq: 1800 });
  playTone({ freq: 164.81, endFreq: 329.63, type: 'triangle', duration: 0.9, delay: 0.06, gain: 0.16, attack: 0.06 });
  playArcaneWhoosh({ duration: 0.85, startFreq: 220, peakFreq: 2800, endFreq: 600, gain: 0.22 });
  playMysticBell(880, { delay: 0.22, duration: 0.8, gain: 0.16 });
}

/** 9) กดเลือกเป่ายิ้งฉุบ: ร่ายผนึกอักขระ */
export function playDuelChoiceLock() {
  playArcaneWhoosh({ duration: 0.28, startFreq: 500, peakFreq: 2200, endFreq: 900, gain: 0.1 });
  playMysticBell(783.99, { duration: 0.36, gain: 0.15 });
  playMysticBell(1174.66, { delay: 0.05, duration: 0.42, gain: 0.12 });
}

/** 10) ลำแสงปะทะกันแต่ละยก: เสียงปะทะพลังหวือหวาหนักแน่น */
export function playBeamClash(outcome = 'draw') {
  playArcaneWhoosh({ duration: 0.65, startFreq: 300, peakFreq: 2600, endFreq: 380, gain: 0.22 });
  playTone({ freq: 140, endFreq: 68, type: 'sine', duration: 0.48, gain: 0.22, attack: 0.01 });
  if (outcome === 'draw') {
    playMysticBell(587.33, { duration: 0.55, gain: 0.14, pan: -0.35 });
    playMysticBell(622.25, { duration: 0.55, gain: 0.14, pan: 0.35 });
  } else {
    playTone({ freq: 330, endFreq: 880, type: 'sawtooth', duration: 0.52, gain: 0.12, filterFreq: 1800 });
    playMysticBell(783.99, { delay: 0.06, duration: 0.65, gain: 0.16 });
    playMysticBell(1174.66, { delay: 0.14, duration: 0.72, gain: 0.14 });
  }
}

/** 11) พลังเวทพุ่งระเบิดใส่คู่อริ */
export function playDuelExplosion() {
  playTone({ freq: 160, endFreq: 30, type: 'sine', duration: 0.95, gain: 0.38, attack: 0.008 });
  playTone({ freq: 240, endFreq: 48, type: 'triangle', duration: 0.72, gain: 0.24, attack: 0.008 });
  playNoise({ duration: 0.9, gain: 0.28, attack: 0.015, filterType: 'lowpass', startFreq: 2800, endFreq: 200, q: 0.9 });
  playArcaneWhoosh({ delay: 0.1, duration: 0.9, startFreq: 1800, peakFreq: 650, endFreq: 180, gain: 0.18 });
  [1046.5, 1318.5, 1568, 2093].forEach((f, idx) => {
    playMysticBell(jitter(f), {
      delay: 0.14 + idx * 0.08,
      duration: 0.62,
      gain: 0.1,
      pan: (idx - 1.5) * 0.45
    });
  });
}

/** 12) โล่แก้วป้องกันสำเร็จ */
export function playShieldDeflect() {
  playArcaneWhoosh({ duration: 0.55, startFreq: 800, peakFreq: 3200, endFreq: 1200, gain: 0.16 });
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, { delay: idx * 0.065, duration: 0.75, gain: 0.14 });
  });
}

/** 13) สลับไพ่ข้ามโต๊ะแบบสเตอริโอหวือหวา */
export function playCardSwap() {
  playArcaneWhoosh({ duration: 0.9, startFreq: 320, peakFreq: 2400, endFreq: 480, gain: 0.18, pan: -0.65 });
  playArcaneWhoosh({ delay: 0.12, duration: 0.9, startFreq: 2400, peakFreq: 750, endFreq: 320, gain: 0.18, pan: 0.65 });
  playMysticBell(659.25, { delay: 0.15, duration: 0.7, gain: 0.14, pan: -0.5 });
  playMysticBell(987.77, { delay: 0.35, duration: 0.7, gain: 0.14, pan: 0.5 });
  playMysticBell(1318.51, { delay: 0.72, duration: 0.85, gain: 0.16, pan: 0 });
}

/** 14) เมโลดี้ฉลองประกาศน็อก 3 คู่: มหาเวทฮาร์ป + ระฆังวิหารขลัง */
export function playKnockFanfare() {
  playArcaneWhoosh({ duration: 1.0, startFreq: 260, peakFreq: 3000, endFreq: 900, gain: 0.18 });
  playTone({ freq: 130.81, type: 'sine', duration: 1.8, gain: 0.18, attack: 0.08 });
  playTone({ freq: 196.0, type: 'sine', duration: 1.7, delay: 0.08, gain: 0.14, attack: 0.08 });
  const melody = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0];
  melody.forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.06 + idx * 0.1,
      duration: 0.95,
      gain: 0.15,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.32
    });
  });
}

/**
 * 15) ไพ่เวทเพลิงสีรุ้งเผาการ์ด — เสียงไฟลุกโชนดัง "ฟุ่ม..!" เต็มพลัง + เสียงไฟปะทุ + คืนไพ่ใหม่
 */
export function playRainbowBurn() {
  // 1) "ฟุ่ม..!" — แรงอัดเบสจุดระเบิดเปลวไฟ + ลมไฟโหมลุกพรึ่บ (0.00s - 1.35s)
  playTone({
    freq: 125,
    endFreq: 34,
    type: 'sine',
    duration: 0.78,
    gain: 0.44,
    attack: 0.015
  });
  playTone({
    freq: 190,
    endFreq: 48,
    type: 'triangle',
    duration: 0.62,
    delay: 0.02,
    gain: 0.26,
    attack: 0.018
  });

  // เสียง "ฟุ่มมมมม..." เปลวไฟพวยพุ่งหลัก (Low-mid bandpass noise swell)
  playNoise({
    delay: 0.0,
    duration: 1.45,
    gain: 0.42,
    attack: 0.075,
    filterType: 'bandpass',
    startFreq: 180,
    midFreq: 980,
    endFreq: 190,
    q: 0.85
  });
  // ชั้นเปลวไฟสูงฟู่แรงทับเพิ่มมิติไฟไหม้จริง
  playNoise({
    delay: 0.05,
    duration: 1.25,
    gain: 0.24,
    attack: 0.09,
    filterType: 'lowpass',
    startFreq: 2600,
    endFreq: 320,
    q: 0.7
  });

  // 2) เสียงไฟปะทุแตกเปรี๊ยะๆ บนหน้าไพ่ (0.25s - 1.35s)
  [0.26, 0.42, 0.58, 0.76, 0.94, 1.12, 1.28].forEach((d, idx) => {
    playNoise({
      delay: d,
      duration: 0.055,
      gain: 0.16,
      attack: 0.004,
      filterType: 'highpass',
      startFreq: 2400 + (idx % 3) * 700,
      endFreq: 1400,
      q: 1.4,
      pan: ((idx % 2 === 0 ? -1 : 1) * 0.45)
    });
  });

  // 3) เสียงกังวานเวทสีรุ้งลึกลับคลอเปลวไฟ
  [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.14 + idx * 0.12,
      duration: 0.85,
      gain: 0.09,
      pan: ((idx - 2) / 2) * 0.6
    });
  });

  // 4) เสียงหวือหวาดูดเถ้าไฟกลับเข้ากองจั่ว (1.28s) และแจกไพ่ใหม่ลงมือ (1.85s)
  playArcaneWhoosh({
    delay: 1.28,
    duration: 0.75,
    startFreq: 1600,
    peakFreq: 420,
    endFreq: 2200,
    gain: 0.2
  });

  playMysticBell(659.25, { delay: 1.85, duration: 0.7, gain: 0.17, pan: -0.3 });
  playMysticBell(987.77, { delay: 1.94, duration: 0.75, gain: 0.17, pan: 0.3 });
  playMysticBell(1318.51, { delay: 2.04, duration: 0.85, gain: 0.15, pan: 0 });
}