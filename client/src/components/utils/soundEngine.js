/**
 * Grand Mystical & Arcane Procedural Web Audio Synthesizer
 * - เสียงจี่พลังเวทปะทะกันจริงแบบต่อเนื่องระหว่างดวลลำแสง (Arcane Plasma Sizzle Loop)
 * - เสียงหวือหวาเวทมนตร์ขลัง + เสียงไฟเผาดัง "ฟุ่ม..!"
 * - ซิงค์จังหวะตรงกับแอนิเมชันที่กระชับและชัดเจนขึ้น
 */

const SOUND_STORAGE_KEY = 'phasomsib_sfx_enabled';

let audioCtx = null;
let masterGain = null;
let cachedNoiseBuffer = null;
let unlockedListenersBound = false;

// โหนดเสียงจี่ลำแสงเวทต่อเนื่องขณะดวล
let activeBeamLoop = null;
let beamLoopDesired = false;
let beamLoopBalance = 0;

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

function playMysticBell(freq, { delay = 0, duration = 0.65, gain = 0.16, pan = 0 } = {}) {
  playTone({ freq, type: 'sine', duration, delay, gain, attack: 0.006, pan });
  playTone({ freq: freq * 2, type: 'triangle', duration: duration * 0.68, delay: delay + 0.006, gain: gain * 0.36, attack: 0.005, pan, detune: 5 });
  playTone({ freq: freq * 3.01, type: 'sine', duration: duration * 0.42, delay: delay + 0.01, gain: gain * 0.16, attack: 0.004, pan });
}

function playArcaneWhoosh({
  delay = 0,
  duration = 0.55,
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
    duration: duration * 0.88,
    freq: startFreq * 0.75,
    endFreq: peakFreq * 0.36,
    type: 'sine',
    gain: gain * 0.45,
    attack: duration * 0.25,
    pan
  });
}

// =============================================================================
// เสียงจี่พลังเวทปะทะกันจริงแบบต่อเนื่อง (Continuous Sizzling Wizard Beam Loop)
// =============================================================================
function tearDownBeamLoopImmediate() {
  if (!activeBeamLoop) return;
  const loop = activeBeamLoop;
  activeBeamLoop = null;

  if (loop.crackleTimer) clearInterval(loop.crackleTimer);
  try {
    const now = loop.ctx.currentTime;
    loop.outGain.gain.cancelScheduledValues(now);
    loop.outGain.gain.setTargetAtTime(0.0001, now, 0.04);
    setTimeout(() => {
      loop.nodes.forEach((n) => {
        try {
          if (typeof n.stop === 'function') n.stop();
        } catch {
          // ignore
        }
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      });
    }, 180);
  } catch {
    // ignore
  }
}

export function startDuelBeamLoop(initialBalance = 0) {
  beamLoopDesired = true;
  beamLoopBalance = Number(initialBalance) || 0;

  if (!soundEnabled) return;
  if (activeBeamLoop) {
    updateDuelBeamLoop(beamLoopBalance);
    return;
  }

  const ctx = getContext();
  if (!ctx || !masterGain) return;

  const now = ctx.currentTime;
  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(0.0001, now);
  outGain.gain.linearRampToValueAtTime(0.24, now + 0.25);
  outGain.connect(masterGain);

  // Layer 1: เสียงฮัมพลาสมาคู่ (Sawtooth คู่ detune ผ่าน Bandpass สั่นสะเทือน)
  const oscA = ctx.createOscillator();
  oscA.type = 'sawtooth';
  oscA.frequency.setValueAtTime(118, now);

  const oscB = ctx.createOscillator();
  oscB.type = 'sawtooth';
  oscB.frequency.setValueAtTime(177, now);
  oscB.detune.setValueAtTime(16, now);

  const plasmaFilter = ctx.createBiquadFilter();
  plasmaFilter.type = 'bandpass';
  plasmaFilter.frequency.setValueAtTime(760, now);
  plasmaFilter.Q.setValueAtTime(3.2, now);

  // LFO สั่นความถี่ฟิลเตอร์ให้เสียงจี่สั่นระรัวเหมือนลำแสงต้านกัน
  const filterLfo = ctx.createOscillator();
  filterLfo.type = 'sine';
  filterLfo.frequency.setValueAtTime(13.5, now);
  const filterLfoGain = ctx.createGain();
  filterLfoGain.gain.setValueAtTime(280, now);
  filterLfo.connect(filterLfoGain);
  filterLfoGain.connect(plasmaFilter.frequency);

  const plasmaGain = ctx.createGain();
  plasmaGain.gain.setValueAtTime(0.32, now);
  oscA.connect(plasmaFilter);
  oscB.connect(plasmaFilter);
  plasmaFilter.connect(plasmaGain);
  plasmaGain.connect(outGain);

  // Layer 2: เสียงจี่ไฟฟ้าแหลม (AM-Modulated High Buzz 320Hz x 46Hz)
  const buzzCarrier = ctx.createOscillator();
  buzzCarrier.type = 'sawtooth';
  buzzCarrier.frequency.setValueAtTime(320, now);

  const buzzMod = ctx.createOscillator();
  buzzMod.type = 'square';
  buzzMod.frequency.setValueAtTime(46, now);
  const buzzModDepth = ctx.createGain();
  buzzModDepth.gain.setValueAtTime(110, now);
  buzzMod.connect(buzzModDepth);
  buzzModDepth.connect(buzzCarrier.frequency);

  const buzzFilter = ctx.createBiquadFilter();
  buzzFilter.type = 'bandpass';
  buzzFilter.frequency.setValueAtTime(1850, now);
  buzzFilter.Q.setValueAtTime(2.6, now);

  const buzzGain = ctx.createGain();
  buzzGain.gain.setValueAtTime(0.24, now);
  buzzCarrier.connect(buzzFilter);
  buzzFilter.connect(buzzGain);
  buzzGain.connect(outGain);

  // Layer 3: เสียงซ่าประจุเวทมนตร์ (Looped White Noise ผ่าน Bandpass สูง)
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  noiseSrc.loop = true;

  const sizzleFilter = ctx.createBiquadFilter();
  sizzleFilter.type = 'bandpass';
  sizzleFilter.frequency.setValueAtTime(3100, now);
  sizzleFilter.Q.setValueAtTime(2.2, now);

  const sizzleLfo = ctx.createOscillator();
  sizzleLfo.type = 'triangle';
  sizzleLfo.frequency.setValueAtTime(19, now);
  const sizzleLfoGain = ctx.createGain();
  sizzleLfoGain.gain.setValueAtTime(0.11, now);

  const sizzleGain = ctx.createGain();
  sizzleGain.gain.setValueAtTime(0.22, now);
  sizzleLfo.connect(sizzleLfoGain);
  sizzleLfoGain.connect(sizzleGain.gain);

  noiseSrc.connect(sizzleFilter);
  sizzleFilter.connect(sizzleGain);
  sizzleGain.connect(outGain);

  oscA.start(now);
  oscB.start(now);
  filterLfo.start(now);
  buzzCarrier.start(now);
  buzzMod.start(now);
  noiseSrc.start(now);
  sizzleLfo.start(now);

  // เสียงสปาร์กไฟฟ้าเปรี๊ยะๆ จี่สุ่มแทรกเป็นระยะระหว่างปะทะ
  const crackleTimer = setInterval(() => {
    if (!soundEnabled || !activeBeamLoop) return;
    const freq = 1700 + Math.random() * 2400;
    playNoise({
      duration: 0.045 + Math.random() * 0.055,
      gain: 0.13 + Math.random() * 0.08,
      attack: 0.003,
      filterType: 'bandpass',
      startFreq: freq,
      endFreq: freq * 0.6,
      q: 3.8,
      pan: (Math.random() * 2 - 1) * 0.55
    });
    if (Math.random() < 0.55) {
      playTone({
        freq: 920 + Math.random() * 980,
        endFreq: 420 + Math.random() * 480,
        type: 'sawtooth',
        duration: 0.05,
        gain: 0.06,
        attack: 0.002,
        filterFreq: 2600,
        pan: (Math.random() * 2 - 1) * 0.5
      });
    }
  }, 155);

  activeBeamLoop = {
    ctx,
    outGain,
    oscA,
    oscB,
    plasmaFilter,
    buzzCarrier,
    sizzleFilter,
    crackleTimer,
    nodes: [
      oscA,
      oscB,
      filterLfo,
      filterLfoGain,
      plasmaFilter,
      plasmaGain,
      buzzCarrier,
      buzzMod,
      buzzModDepth,
      buzzFilter,
      buzzGain,
      noiseSrc,
      sizzleFilter,
      sizzleLfo,
      sizzleLfoGain,
      sizzleGain,
      outGain
    ]
  };

  updateDuelBeamLoop(beamLoopBalance);
}

export function updateDuelBeamLoop(balance = 0) {
  beamLoopBalance = Number(balance) || 0;
  if (!activeBeamLoop) return;

  const { ctx, oscA, oscB, plasmaFilter, buzzCarrier, sizzleFilter } = activeBeamLoop;
  const intensity = Math.min(1, Math.abs(beamLoopBalance) / 100);
  const now = ctx.currentTime;

  // ยิ่งดันลำแสงใกล้ชนะ เสียงจี่จะยิ่งแหลมตึงและสั่นแรงขึ้น
  oscA.frequency.setTargetAtTime(118 + intensity * 38, now, 0.08);
  oscB.frequency.setTargetAtTime(177 + intensity * 56, now, 0.08);
  plasmaFilter.frequency.setTargetAtTime(760 + intensity * 620, now, 0.08);
  buzzCarrier.frequency.setTargetAtTime(320 + intensity * 145, now, 0.08);
  sizzleFilter.frequency.setTargetAtTime(3100 + intensity * 1200, now, 0.08);
}

export function stopDuelBeamLoop() {
  beamLoopDesired = false;
  tearDownBeamLoopImmediate();
}

export function initAudioUnlock() {
  if (unlockedListenersBound || typeof window === 'undefined') return;
  unlockedListenersBound = true;

  const unlock = () => {
    const ctx = getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (beamLoopDesired && soundEnabled && !activeBeamLoop) {
      startDuelBeamLoop(beamLoopBalance);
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

  if (!soundEnabled) {
    tearDownBeamLoopImmediate();
  } else {
    playCeramicTap();
    if (beamLoopDesired) {
      startDuelBeamLoop(beamLoopBalance);
    }
  }
  return soundEnabled;
}

/** 1) แตะไพ่ / ปุ่ม UI */
export function playCeramicTap() {
  playMysticBell(jitter(987.77), { duration: 0.16, gain: 0.11 });
  playTone({
    freq: jitter(580),
    endFreq: jitter(390),
    type: 'triangle',
    duration: 0.055,
    gain: 0.12,
    attack: 0.003
  });
}

/** 2) กดพร้อม / ยกเลิกพร้อม */
export function playReadyToggle(isReady) {
  if (isReady) {
    playArcaneWhoosh({ duration: 0.34, startFreq: 320, peakFreq: 1800, endFreq: 700, gain: 0.1 });
    playMysticBell(523.25, { duration: 0.5, gain: 0.14, pan: -0.25 });
    playMysticBell(783.99, { delay: 0.075, duration: 0.58, gain: 0.16, pan: 0.25 });
    playMysticBell(1046.5, { delay: 0.15, duration: 0.65, gain: 0.13, pan: 0 });
  } else {
    playMysticBell(659.25, { duration: 0.32, gain: 0.12 });
    playMysticBell(440, { delay: 0.075, duration: 0.38, gain: 0.11 });
  }
}

/** 3) นับถอยหลัง 3 - 2 - 1 */
export function playCountdownTick(sec) {
  const noteMap = { 3: 440, 2: 554.37, 1: 659.25 };
  const f = noteMap[sec] || 440;
  playTone({ freq: f * 0.5, type: 'sine', duration: 0.5, gain: 0.14, attack: 0.02 });
  playMysticBell(f, { duration: 0.6, gain: 0.18 });
}

/** 4) แจกไพ่เริ่มต้นรอบใหม่ */
export function playDealFan() {
  playArcaneWhoosh({ duration: 0.8, startFreq: 240, peakFreq: 2200, endFreq: 520, gain: 0.16 });
  playTone({ freq: 146.83, type: 'sine', duration: 1.0, gain: 0.15, attack: 0.1 });
  const notes = [440, 523.25, 659.25, 783.99, 987.77, 1318.51];
  notes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.01), {
      delay: 0.05 + idx * 0.08,
      duration: 0.58,
      gain: 0.11,
      pan: ((idx - 2.5) / 2.5) * 0.5
    });
  });
}

/** 5) จั่วกองกลาง / เก็บไพ่ทิ้ง: แสงวาบ -> หวือหวาวาร์ปไวขึ้น -> คริสตัลลงมือ (ซิงค์ 0.46s) */
export function playDrawWarp(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  playTone({ freq: 210, endFreq: 310, type: 'sine', duration: 0.46, gain: 0.14 * scale, attack: 0.02 });
  playMysticBell(jitter(1174.66), { duration: 0.42, gain: 0.16 * scale });

  playArcaneWhoosh({
    delay: 0.04,
    duration: 0.48,
    startFreq: 300,
    peakFreq: 3000,
    endFreq: 740,
    gain: 0.18 * scale
  });
  playTone({
    delay: 0.06,
    duration: 0.42,
    freq: 360,
    endFreq: 1244,
    type: 'triangle',
    gain: 0.1 * scale,
    attack: 0.06,
    filterFreq: 2400
  });

  // จังหวะไพ่เข้ามือ (460ms)
  playMysticBell(jitter(659.25), { delay: 0.45, duration: 0.52, gain: 0.18 * scale, pan: -0.2 });
  playMysticBell(jitter(987.77), { delay: 0.5, duration: 0.58, gain: 0.16 * scale, pan: 0.2 });
  playMysticBell(jitter(1318.51), { delay: 0.55, duration: 0.62, gain: 0.12 * scale });
}

/** 6) ทิ้งไพ่: กะพริบวาบ -> ฟุ้งทั่วโต๊ะหมุนวน -> ผนึกลงกองทิ้ง (ซิงค์ 0.68s) */
export function playDiscardDissolve(isOtherPlayer = false) {
  const scale = isOtherPlayer ? 0.55 : 1;

  playMysticBell(jitter(1046.5), { duration: 0.36, gain: 0.14 * scale });
  playArcaneWhoosh({
    delay: 0.02,
    duration: 0.72,
    startFreq: 2500,
    peakFreq: 1050,
    endFreq: 260,
    gain: 0.2 * scale
  });

  [987.77, 830.61, 659.25].forEach((f, idx) => {
    playMysticBell(jitter(f, 0.015), {
      delay: 0.12 + idx * 0.13,
      duration: 0.4,
      gain: 0.08 * scale,
      pan: ((idx % 2 === 0 ? -1 : 1) * 0.45)
    });
  });

  // จังหวะอนุภาคหมุนวนรวมตัวเป็นไพ่ที่กองทิ้ง (680ms)
  playTone({
    freq: 380,
    endFreq: 140,
    type: 'triangle',
    duration: 0.2,
    delay: 0.68,
    gain: 0.18 * scale,
    attack: 0.008
  });
  playMysticBell(jitter(1318.51), { delay: 0.69, duration: 0.58, gain: 0.15 * scale });
  playMysticBell(jitter(1567.98), { delay: 0.76, duration: 0.52, gain: 0.11 * scale });
}

/** 7) จับคู่ในมือติดออร่าเพลิงเวทมนตร์ */
export function playPairSparkle(pairCount = 1) {
  const chords = {
    1: [523.25, 659.25, 783.99, 1046.5],
    2: [587.33, 739.99, 880, 1174.66, 1479.98],
    3: [659.25, 830.61, 987.77, 1318.51, 1661.22, 1975.53]
  };
  const notes = chords[Math.max(1, Math.min(3, pairCount))] || chords[1];
  playArcaneWhoosh({ duration: 0.48, startFreq: 420, peakFreq: 2600, endFreq: 900, gain: 0.1 });
  notes.forEach((f, i) => {
    playMysticBell(f, {
      delay: i * 0.065,
      duration: 0.65,
      gain: 0.13,
      pan: ((i - (notes.length - 1) / 2) / Math.max(1, notes.length)) * 0.8
    });
  });
}


/** 8a) ชาร์จพลังก่อนดวลเวท (1.35 วิ): ดูดอนูเวทเข้าปลายคทา + เสียงวุบวาบเร่งจังหวะก่อนยิง */
export function playDuelCharge() {
  // เสียงฮัมเวทมนตร์ไต่ระดับขึ้นเรื่อยๆ ตลอด 1.3 วิ
  playTone({
    freq: 110,
    endFreq: 420,
    type: 'sine',
    duration: 1.32,
    gain: 0.2,
    attack: 0.14
  });
  playTone({
    freq: 165,
    endFreq: 660,
    type: 'triangle',
    duration: 1.28,
    delay: 0.04,
    gain: 0.14,
    attack: 0.16,
    filterFreq: 480,
    filterEndFreq: 2800
  });

  // ลมเวทดูดอนูแสงเข้าปลายคทา
  playArcaneWhoosh({
    delay: 0.05,
    duration: 1.22,
    startFreq: 220,
    peakFreq: 1900,
    endFreq: 3200,
    gain: 0.2
  });

  // เสียงแสงวุบวาบ + ประกายไฟฟ้ารอบปลายไม้ที่ถี่ขึ้นเรื่อยๆ ก่อนยิง
  [0.14, 0.36, 0.56, 0.74, 0.9, 1.04, 1.15, 1.24].forEach((d, idx) => {
    const pitch = 680 + idx * 145;
    playMysticBell(pitch, {
      delay: d,
      duration: 0.24,
      gain: 0.08 + idx * 0.01,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.42
    });
    playNoise({
      delay: d,
      duration: 0.045,
      gain: 0.08 + idx * 0.012,
      attack: 0.003,
      filterType: 'bandpass',
      startFreq: 1800 + idx * 240,
      endFreq: 950,
      q: 3.2
    });
  });
}
/** 8b) ยิงลำแสงออกจากปลายคทาแล้วพุ่งชนกันตรงกลาง! */
export function playDuelStart() {
  // ยิงลำแสงพุ่งออกจากปลายคทาทั้งสองข้าง (0.00s - 0.26s)
  playArcaneWhoosh({ duration: 0.34, startFreq: 360, peakFreq: 3400, endFreq: 1200, gain: 0.26 });
  playTone({ freq: 260, endFreq: 880, type: 'sawtooth', duration: 0.26, gain: 0.16, attack: 0.01, filterFreq: 1400, filterEndFreq: 3200 });
  // ชนกันเปรี้ยงกลางโต๊ะ (0.25s)!
  playTone({ freq: 155, endFreq: 42, type: 'sine', duration: 0.48, delay: 0.25, gain: 0.34, attack: 0.006 });
  playNoise({ duration: 0.44, delay: 0.25, gain: 0.28, attack: 0.01, filterType: 'bandpass', startFreq: 3200, midFreq: 1500, endFreq: 680, q: 1.8 });
  playMysticBell(1046.5, { delay: 0.26, duration: 0.55, gain: 0.15 });
}

/** 9) กดเลือกเป่ายิ้งฉุบ */
export function playDuelChoiceLock() {
  playArcaneWhoosh({ duration: 0.25, startFreq: 550, peakFreq: 2400, endFreq: 950, gain: 0.11 });
  playMysticBell(783.99, { duration: 0.32, gain: 0.15 });
  playMysticBell(1174.66, { delay: 0.04, duration: 0.36, gain: 0.12 });
}

/** 10) ลำแสงปะทะกันแต่ละยก: เสียงจี่ไฟฟ้าพลังเวทซัดใส่กัน "จี๊ดดด-ซ่าาา!" */
export function playBeamClash(outcome = 'draw') {
  // คลื่นจี่ไฟฟ้าแรงสูง + พลาสมาซัด
  playTone({ freq: 290, endFreq: outcome === 'draw' ? 310 : 620, type: 'sawtooth', duration: 0.55, gain: 0.18, filterFreq: 2200, filterEndFreq: 3600, filterQ: 3 });
  playTone({ freq: 145, endFreq: outcome === 'draw' ? 140 : 280, type: 'sawtooth', duration: 0.55, gain: 0.16, detune: 18, filterFreq: 1400 });
  playNoise({ duration: 0.58, gain: 0.28, attack: 0.015, filterType: 'bandpass', startFreq: 3600, midFreq: 1900, endFreq: 900, q: 2.2 });

  // เสียงสปาร์กจี่รัว 4 จังหวะ
  [0.02, 0.11, 0.21, 0.33].forEach((d, idx) => {
    playTone({
      delay: d,
      freq: 1480 + idx * 180,
      endFreq: 680,
      type: 'sawtooth',
      duration: 0.075,
      gain: 0.11,
      attack: 0.003,
      filterFreq: 3200,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.55
    });
  });

  if (outcome !== 'draw') {
    playMysticBell(987.77, { delay: 0.14, duration: 0.52, gain: 0.14 });
  }
}

/** 11) พลังเวทพุ่งระเบิดใส่คู่อริ */
export function playDuelExplosion() {
  stopDuelBeamLoop();
  playTone({ freq: 160, endFreq: 30, type: 'sine', duration: 0.88, gain: 0.38, attack: 0.008 });
  playTone({ freq: 240, endFreq: 48, type: 'triangle', duration: 0.68, gain: 0.24, attack: 0.008 });
  playNoise({ duration: 0.82, gain: 0.28, attack: 0.015, filterType: 'lowpass', startFreq: 2800, endFreq: 200, q: 0.9 });
  playArcaneWhoosh({ delay: 0.08, duration: 0.8, startFreq: 1800, peakFreq: 650, endFreq: 180, gain: 0.18 });
  [1046.5, 1318.5, 1568, 2093].forEach((f, idx) => {
    playMysticBell(jitter(f), {
      delay: 0.12 + idx * 0.07,
      duration: 0.58,
      gain: 0.1,
      pan: (idx - 1.5) * 0.45
    });
  });
}

/** 12) โล่แก้วป้องกันสำเร็จ */
export function playShieldDeflect() {
  stopDuelBeamLoop();
  playArcaneWhoosh({ duration: 0.52, startFreq: 800, peakFreq: 3200, endFreq: 1200, gain: 0.16 });
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, { delay: idx * 0.06, duration: 0.7, gain: 0.14 });
  });
}

/** 13) สลับไพ่ข้ามโต๊ะ */
export function playCardSwap() {
  playArcaneWhoosh({ duration: 0.82, startFreq: 320, peakFreq: 2400, endFreq: 480, gain: 0.18, pan: -0.65 });
  playArcaneWhoosh({ delay: 0.1, duration: 0.82, startFreq: 2400, peakFreq: 750, endFreq: 320, gain: 0.18, pan: 0.65 });
  playMysticBell(659.25, { delay: 0.14, duration: 0.65, gain: 0.14, pan: -0.5 });
  playMysticBell(987.77, { delay: 0.3, duration: 0.65, gain: 0.14, pan: 0.5 });
  playMysticBell(1318.51, { delay: 0.64, duration: 0.78, gain: 0.16, pan: 0 });
}

/** 14) เมโลดี้ฉลองประกาศน็อก 3 คู่ */
export function playKnockFanfare() {
  stopDuelBeamLoop();
  playArcaneWhoosh({ duration: 0.95, startFreq: 260, peakFreq: 3000, endFreq: 900, gain: 0.18 });
  playTone({ freq: 130.81, type: 'sine', duration: 1.7, gain: 0.18, attack: 0.08 });
  playTone({ freq: 196.0, type: 'sine', duration: 1.6, delay: 0.08, gain: 0.14, attack: 0.08 });
  const melody = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0];
  melody.forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.06 + idx * 0.095,
      duration: 0.9,
      gain: 0.15,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.32
    });
  });
}

/**
 * 15) ไพ่เวทเพลิงสีรุ้งเผาการ์ด — เสียงไฟดัง "ฟุ่ม..!" + ระฆังสีรุ้งพราว + คืนไพ่ใหม่ (ซิงค์ 1.42s)
 */
export function playRainbowBurn() {
  playTone({ freq: 128, endFreq: 34, type: 'sine', duration: 0.72, gain: 0.44, attack: 0.015 });
  playTone({ freq: 195, endFreq: 50, type: 'triangle', duration: 0.58, delay: 0.02, gain: 0.25, attack: 0.016 });

  // เสียง "ฟุ่มมม..." เปลวไฟพวยพุ่ง
  playNoise({
    delay: 0.0,
    duration: 1.22,
    gain: 0.42,
    attack: 0.07,
    filterType: 'bandpass',
    startFreq: 185,
    midFreq: 1020,
    endFreq: 210,
    q: 0.85
  });
  playNoise({
    delay: 0.04,
    duration: 1.05,
    gain: 0.23,
    attack: 0.08,
    filterType: 'lowpass',
    startFreq: 2700,
    endFreq: 340,
    q: 0.7
  });

  // เสียงไฟปะทุเปรี๊ยะๆ บนการ์ด
  [0.22, 0.37, 0.52, 0.68, 0.84, 1.0].forEach((d, idx) => {
    playNoise({
      delay: d,
      duration: 0.05,
      gain: 0.15,
      attack: 0.004,
      filterType: 'highpass',
      startFreq: 2500 + (idx % 3) * 650,
      endFreq: 1400,
      q: 1.4,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.45
    });
  });

  // คอร์ดคริสตัลสีรุ้งพราวขึ้น
  [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.1 + idx * 0.09,
      duration: 0.76,
      gain: 0.1,
      pan: ((idx - 2.5) / 2.5) * 0.65
    });
  });

  // ดูดเถ้าสีรุ้งคืนกอง (0.98s) + แจกไพ่ใหม่ลงมือ (1.40s)
  playArcaneWhoosh({
    delay: 0.98,
    duration: 0.58,
    startFreq: 1650,
    peakFreq: 480,
    endFreq: 2300,
    gain: 0.19
  });

  playMysticBell(659.25, { delay: 1.4, duration: 0.62, gain: 0.17, pan: -0.3 });
  playMysticBell(987.77, { delay: 1.48, duration: 0.68, gain: 0.17, pan: 0.3 });
  playMysticBell(1318.51, { delay: 1.56, duration: 0.76, gain: 0.15, pan: 0 });
}

/** 16) คอมโบพายุเบอร์รี่ (3 เทิร์นติด): ลมพายุหมุนดูดไพ่ใบบนสุดกลืนกลับลงก้นกองจั่ว */
export function playBerryStorm() {
  playArcaneWhoosh({
    delay: 0,
    duration: 0.95,
    startFreq: 380,
    peakFreq: 2600,
    endFreq: 220,
    gain: 0.24
  });
  playNoise({
    delay: 0.08,
    duration: 0.85,
    gain: 0.2,
    attack: 0.1,
    filterType: 'bandpass',
    startFreq: 1800,
    midFreq: 650,
    endFreq: 240,
    q: 2.4
  });
  // โน้ตหมุนวนลงก้นกอง
  [1174.66, 987.77, 783.99, 587.33, 392.0].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.08 + idx * 0.09,
      duration: 0.45,
      gain: 0.12,
      pan: ((idx % 2 === 0 ? -1 : 1) * 0.55)
    });
  });
  // เสียงดูดกลืนลงก้นกองจั่ว
  playTone({ freq: 340, endFreq: 85, type: 'sine', duration: 0.34, delay: 0.58, gain: 0.24, attack: 0.01 });
}