/**
 * Grand Mystical & Arcane Procedural Web Audio Synthesizer
 * - เสียงจี่พลังเวทปะทะกันจริงแบบต่อเนื่องระหว่างดวลลำแสง
 * - เสียงชาร์จพลัง + เสียงไฟเผาดัง "ฟุ่ม..!" + เสียงพายุหมุนเบอร์รี่ 3 จังหวะ
 */

const SOUND_STORAGE_KEY = 'phasomsib_sfx_enabled';
const SOUND_VOLUME_KEY = 'phasomsib_sfx_volume';
const MAX_MASTER_GAIN = 0.56;

let audioCtx = null;
let masterGain = null;
let cachedNoiseBuffer = null;
let unlockedListenersBound = false;

let activeBeamLoop = null;
let beamLoopDesired = false;
let beamLoopBalance = 0;

let soundVolume = (() => {
  try {
    const raw = Number(localStorage.getItem(SOUND_VOLUME_KEY));
    if (Number.isFinite(raw)) return Math.max(0, Math.min(1, raw));
    return 0.75;
  } catch {
    return 0.75;
  }
})();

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

let audioErrorWarned = false;
function reportAudioError(err) {
  if (audioErrorWarned) return;
  audioErrorWarned = true;
  console.warn('[SoundEngine] Web Audio error (ข้ามเสียงไป ไม่กระทบการเล่นเกม):', err?.message || err);
}

/**
 * ห่อฟังก์ชันเสียงด้วย try/catch เพื่อให้ Audio error (เช่น Android WebView/อุปกรณ์เสียงไม่พร้อม)
 * ไม่ลามไปทำให้ onClick ของปุ่มเกมทำงานไม่ครบ
 */
function safeAudioFn(fn) {
  return function safeAudioWrapper(...args) {
    try {
      return fn(...args);
    } catch (err) {
      reportAudioError(err);
      return undefined;
    }
  };
}

function safeDisconnect(...nodes) {
  for (const n of nodes) {
    try {
      n?.disconnect?.();
    } catch {
      // ignore
    }
  }
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  try {
    if (!audioCtx) {
      audioCtx = new Ctx();
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
      compressor.knee.setValueAtTime(16, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(5, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(soundEnabled ? soundVolume * MAX_MASTER_GAIN : 0, audioCtx.currentTime);

      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  } catch (err) {
    // สร้าง AudioContext ไม่ได้/ต่อกราฟไม่สำเร็จ -> เลิกใช้เสียงเซสชันนี้แทนที่จะทำเกมพัง
    reportAudioError(err);
    audioCtx = null;
    masterGain = null;
    return null;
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
    return panner;
  }
  node.connect(masterGain);
  return null;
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
  try {
    const ctx = getContext();
    if (!ctx || !masterGain) return;

    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    let filterNode = null;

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
      filterNode = filter;
    }

    tail.connect(env);
    const panner = connectWithOptionalPan(ctx, env, pan);

    // ครบเสียงแล้วตัดการเชื่อมต่อทิ้ง ไม่ให้ node ค้างใน graph สะสมจนเครื่อง Android สะดุด
    osc.onended = () => safeDisconnect(osc, filterNode, env, panner);

    osc.start(t);
    osc.stop(t + duration + 0.05);
  } catch (err) {
    reportAudioError(err);
  }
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
  try {
    const ctx = getContext();
    if (!ctx || !masterGain) return;

    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    // บัฟเฟอร์ไซร์ยาวแค่ 2 วิ ถ้าไม่วนลูป เสียงพายุ/หลุมดำที่ยาวกว่า 2 วิจะขาดกลางคัน
    src.loop = true;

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
    const panner = connectWithOptionalPan(ctx, env, pan);

    src.onended = () => safeDisconnect(src, filter, env, panner);

    src.start(t);
    src.stop(t + duration + 0.05);
  } catch (err) {
    reportAudioError(err);
  }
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

export const startDuelBeamLoop = safeAudioFn(function startDuelBeamLoop(initialBalance = 0) {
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
});

export const updateDuelBeamLoop = safeAudioFn(function updateDuelBeamLoop(balance = 0) {
  beamLoopBalance = Number(balance) || 0;
  if (!activeBeamLoop) return;

  const { ctx, oscA, oscB, plasmaFilter, buzzCarrier, sizzleFilter } = activeBeamLoop;
  const intensity = Math.min(1, Math.abs(beamLoopBalance) / 100);
  const now = ctx.currentTime;

  oscA.frequency.setTargetAtTime(118 + intensity * 38, now, 0.08);
  oscB.frequency.setTargetAtTime(177 + intensity * 56, now, 0.08);
  plasmaFilter.frequency.setTargetAtTime(760 + intensity * 620, now, 0.08);
  buzzCarrier.frequency.setTargetAtTime(320 + intensity * 145, now, 0.08);
  sizzleFilter.frequency.setTargetAtTime(3100 + intensity * 1200, now, 0.08);
});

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
    masterGain.gain.setTargetAtTime(soundEnabled ? soundVolume * MAX_MASTER_GAIN : 0, audioCtx.currentTime, 0.02);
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

export const playCeramicTap = safeAudioFn(function playCeramicTap() {
  playMysticBell(jitter(987.77), { duration: 0.16, gain: 0.11 });
  playTone({
    freq: jitter(580),
    endFreq: jitter(390),
    type: 'triangle',
    duration: 0.055,
    gain: 0.12,
    attack: 0.003
  });
});

export const playReadyToggle = safeAudioFn(function playReadyToggle(isReady) {
  if (isReady) {
    playArcaneWhoosh({ duration: 0.34, startFreq: 320, peakFreq: 1800, endFreq: 700, gain: 0.1 });
    playMysticBell(523.25, { duration: 0.5, gain: 0.14, pan: -0.25 });
    playMysticBell(783.99, { delay: 0.075, duration: 0.58, gain: 0.16, pan: 0.25 });
    playMysticBell(1046.5, { delay: 0.15, duration: 0.65, gain: 0.13, pan: 0 });
  } else {
    playMysticBell(659.25, { duration: 0.32, gain: 0.12 });
    playMysticBell(440, { delay: 0.075, duration: 0.38, gain: 0.11 });
  }
});

export const playCountdownTick = safeAudioFn(function playCountdownTick(sec) {
  const noteMap = { 3: 440, 2: 554.37, 1: 659.25 };
  const f = noteMap[sec] || 440;
  playTone({ freq: f * 0.5, type: 'sine', duration: 0.5, gain: 0.14, attack: 0.02 });
  playMysticBell(f, { duration: 0.6, gain: 0.18 });
});

export const playDealFan = safeAudioFn(function playDealFan() {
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
});

export const playDrawWarp = safeAudioFn(function playDrawWarp(isOtherPlayer = false) {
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

  playMysticBell(jitter(659.25), { delay: 0.4, duration: 0.52, gain: 0.18 * scale, pan: -0.2 });
  playMysticBell(jitter(987.77), { delay: 0.45, duration: 0.58, gain: 0.16 * scale, pan: 0.2 });
  playMysticBell(jitter(1318.51), { delay: 0.5, duration: 0.62, gain: 0.12 * scale });
});

export const playDiscardDissolve = safeAudioFn(function playDiscardDissolve(isOtherPlayer = false) {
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

  playTone({
    freq: 380,
    endFreq: 140,
    type: 'triangle',
    duration: 0.2,
    delay: 0.62,
    gain: 0.18 * scale,
    attack: 0.008
  });
  playMysticBell(jitter(1318.51), { delay: 0.63, duration: 0.58, gain: 0.15 * scale });
  playMysticBell(jitter(1567.98), { delay: 0.7, duration: 0.52, gain: 0.11 * scale });
});

export const playPairSparkle = safeAudioFn(function playPairSparkle(pairCount = 1) {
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
});

export const playDuelCharge = safeAudioFn(function playDuelCharge() {
  playTone({ freq: 110, endFreq: 420, type: 'sine', duration: 1.32, gain: 0.2, attack: 0.14 });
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

  playArcaneWhoosh({
    delay: 0.05,
    duration: 1.22,
    startFreq: 220,
    peakFreq: 1900,
    endFreq: 3200,
    gain: 0.2
  });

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
});

export const playDuelStart = safeAudioFn(function playDuelStart() {
  playArcaneWhoosh({ duration: 0.34, startFreq: 360, peakFreq: 3400, endFreq: 1200, gain: 0.26 });
  playTone({ freq: 260, endFreq: 880, type: 'sawtooth', duration: 0.26, gain: 0.16, attack: 0.01, filterFreq: 1400, filterEndFreq: 3200 });
  playTone({ freq: 155, endFreq: 42, type: 'sine', duration: 0.48, delay: 0.25, gain: 0.34, attack: 0.006 });
  playNoise({ duration: 0.44, delay: 0.25, gain: 0.28, attack: 0.01, filterType: 'bandpass', startFreq: 3200, midFreq: 1500, endFreq: 680, q: 1.8 });
  playMysticBell(1046.5, { delay: 0.26, duration: 0.55, gain: 0.15 });
});

export const playDuelChoiceLock = safeAudioFn(function playDuelChoiceLock() {
  playArcaneWhoosh({ duration: 0.25, startFreq: 550, peakFreq: 2400, endFreq: 950, gain: 0.11 });
  playMysticBell(783.99, { duration: 0.32, gain: 0.15 });
  playMysticBell(1174.66, { delay: 0.04, duration: 0.36, gain: 0.12 });
});

export const playBeamClash = safeAudioFn(function playBeamClash(outcome = 'draw') {
  playTone({ freq: 290, endFreq: outcome === 'draw' ? 310 : 620, type: 'sawtooth', duration: 0.55, gain: 0.18, filterFreq: 2200, filterEndFreq: 3600, filterQ: 3 });
  playTone({ freq: 145, endFreq: outcome === 'draw' ? 140 : 280, type: 'sawtooth', duration: 0.55, gain: 0.16, detune: 18, filterFreq: 1400 });
  playNoise({ duration: 0.58, gain: 0.28, attack: 0.015, filterType: 'bandpass', startFreq: 3600, midFreq: 1900, endFreq: 900, q: 2.2 });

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
});

export const playDuelExplosion = safeAudioFn(function playDuelExplosion() {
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
});

export const playShieldDeflect = safeAudioFn(function playShieldDeflect() {
  stopDuelBeamLoop();
  playArcaneWhoosh({ duration: 0.52, startFreq: 800, peakFreq: 3200, endFreq: 1200, gain: 0.16 });
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, { delay: idx * 0.06, duration: 0.7, gain: 0.14 });
  });
});

export const playCardSwap = safeAudioFn(function playCardSwap() {
  playArcaneWhoosh({ duration: 0.82, startFreq: 320, peakFreq: 2400, endFreq: 480, gain: 0.18, pan: -0.65 });
  playArcaneWhoosh({ delay: 0.1, duration: 0.82, startFreq: 2400, peakFreq: 750, endFreq: 320, gain: 0.18, pan: 0.65 });
  playMysticBell(659.25, { delay: 0.14, duration: 0.65, gain: 0.14, pan: -0.5 });
  playMysticBell(987.77, { delay: 0.3, duration: 0.65, gain: 0.14, pan: 0.5 });
  playMysticBell(1318.51, { delay: 0.64, duration: 0.78, gain: 0.16, pan: 0 });
});

export const playKnockFanfare = safeAudioFn(function playKnockFanfare() {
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
});

export const playRainbowBurn = safeAudioFn(function playRainbowBurn() {
  playTone({ freq: 128, endFreq: 34, type: 'sine', duration: 0.72, gain: 0.44, attack: 0.015 });
  playTone({ freq: 195, endFreq: 50, type: 'triangle', duration: 0.58, delay: 0.02, gain: 0.25, attack: 0.016 });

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

  [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 0.1 + idx * 0.09,
      duration: 0.76,
      gain: 0.1,
      pan: ((idx - 2.5) / 2.5) * 0.65
    });
  });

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
});

/**
 * 16) Revamp พายุหมุนเบอร์รี่ (ซิงค์ 2.75 วิ):
 * - 0.00s - 1.50s: ลมพายุหมุนรอบโต๊ะสเตอริโอซ้าย-ขวา พร้อมผลเบอร์รี่และการ์ดลอยว่อน
 * - 1.50s - 2.00s: การ์ดลอยขึ้นรวมกันเหนือโต๊ะ -> ระเบิดสลายเป็นอนูเวท (1.92s)
 * - 2.00s - 2.65s: อนูเวทพุ่งกลับเข้ามือทุกคนตามจำนวนเดิมและประกอบเป็นการ์ด
 */
export const playBerryStorm = safeAudioFn(function playBerryStorm() {
  // 0.00s - 4.30s: เสียงพายุทอนาโดลูกยักษ์คำราม (Sub-Bass Rumble + ลมกรรโชกสเตอริโอซ้าย-ขวา)
  playTone({
    delay: 0,
    duration: 4.35,
    freq: 62,
    endFreq: 96,
    type: 'sine',
    gain: 0.24,
    attack: 0.35
  });
  playNoise({
    delay: 0,
    duration: 4.35,
    gain: 0.26,
    attack: 0.32,
    filterType: 'lowpass',
    startFreq: 380,
    midFreq: 860,
    endFreq: 320,
    q: 1.1
  });

  // กระแสลมทอนาโดพัดอ้อมซ้าย-ขวาต่อเนื่องตลอด ~4 วินาที
  [0.08, 0.65, 1.22, 1.78, 2.34, 2.9, 3.45].forEach((d, idx) => {
    const pan = idx % 2 === 0 ? -0.78 : 0.78;
    playArcaneWhoosh({
      delay: d,
      duration: 0.68,
      startFreq: 280 + (idx % 3) * 110,
      peakFreq: 2200 + (idx % 3) * 320,
      endFreq: 420,
      gain: 0.19,
      pan
    });
  });

  // ฟ้าร้องครืนเบาๆ ในเมฆพายุหม่น
  playTone({ delay: 1.15, duration: 0.9, freq: 105, endFreq: 36, type: 'triangle', gain: 0.22, attack: 0.03 });
  playNoise({ delay: 1.15, duration: 0.95, gain: 0.18, attack: 0.02, filterType: 'lowpass', startFreq: 900, endFreq: 180, q: 0.8 });
  playTone({ delay: 2.85, duration: 0.85, freq: 92, endFreq: 34, type: 'triangle', gain: 0.2, attack: 0.03 });

  // เสียงผลเบอร์รี่และการ์ดหมุนกังวานรอบโต๊ะ
  [587.33, 739.99, 880, 1046.5, 1174.66, 987.77, 1318.51, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(jitter(f, 0.02), {
      delay: 0.25 + idx * 0.38,
      duration: 0.45,
      gain: 0.095,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.62
    });
  });

  // 3.70s - 4.30s: บีบกรวยพายุขึ้นเหนือโต๊ะแล้วระเบิดสลายการ์ดเป็นอนูเวท (4.28s)
  playTone({
    delay: 3.68,
    duration: 0.62,
    freq: 210,
    endFreq: 980,
    type: 'triangle',
    gain: 0.2,
    attack: 0.06,
    filterFreq: 2600
  });
  playTone({
    delay: 4.28,
    duration: 0.45,
    freq: 190,
    endFreq: 44,
    type: 'sine',
    gain: 0.32,
    attack: 0.008
  });
  playNoise({
    delay: 4.28,
    duration: 0.42,
    gain: 0.25,
    attack: 0.01,
    filterType: 'highpass',
    startFreq: 2900,
    endFreq: 900,
    q: 1.2
  });
  [1046.5, 1318.51, 1567.98].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 4.29 + idx * 0.04,
      duration: 0.52,
      gain: 0.14,
      pan: (idx - 1) * 0.4
    });
  });

  // 4.45s - 5.20s: อนูเวทพุ่งกลับเข้ามือทุกคนและประกอบตัวเป็นการ์ดใบใหม่
  playArcaneWhoosh({
    delay: 4.44,
    duration: 0.58,
    startFreq: 2400,
    peakFreq: 960,
    endFreq: 360,
    gain: 0.2
  });
  [659.25, 880, 1174.66, 1567.98].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 4.82 + idx * 0.055,
      duration: 0.68,
      gain: 0.15,
      pan: ((idx - 1.5) / 1.5) * 0.45
    });
  });
});

// =============================================================================
// 17) เสียงระบบรูนอักขระ (Arcane Rune Audio)
// =============================================================================

/** ได้รับรูนลับแนบมากับการ์ดตอนจั่ว (ได้ยินเฉพาะเจ้าตัวแบบนุ่มลึกและลึกลับ) */
export const playRuneSecretChime = safeAudioFn(function playRuneSecretChime() {
  playTone({ freq: 293.66, endFreq: 440, type: 'sine', duration: 0.52, gain: 0.11, attack: 0.04 });
  playMysticBell(880, { delay: 0.06, duration: 0.58, gain: 0.13, pan: -0.28 });
  playMysticBell(1318.51, { delay: 0.16, duration: 0.65, gain: 0.14, pan: 0.28 });
  playMysticBell(1760, { delay: 0.28, duration: 0.72, gain: 0.1, pan: 0 });
});

/** กดตั้งรูนในกระเป๋า 3 ช่อง (เสียงผนึกเงียบคม รอทำงานตอนจบเทิร์น) */
export const playRuneArm = safeAudioFn(function playRuneArm() {
  playTone({ freq: 220, endFreq: 330, type: 'triangle', duration: 0.22, gain: 0.13, attack: 0.01, filterFreq: 1400 });
  playMysticBell(1046.5, { delay: 0.03, duration: 0.34, gain: 0.13 });
  playMysticBell(1567.98, { delay: 0.09, duration: 0.38, gain: 0.09 });
});

/** วงเวียนสลับการ์ด (Arcane Carousel): เสียงวงแหวนทอง-มรกตหมุนส่งการ์ดข้ามโต๊ะ */
export const playRuneCarousel = safeAudioFn(function playRuneCarousel() {
  playTone({ freq: 196, endFreq: 392, type: 'sine', duration: 1.85, gain: 0.15, attack: 0.12 });
  [0.05, 0.45, 0.9, 1.35].forEach((d, idx) => {
    playArcaneWhoosh({
      delay: d,
      duration: 0.52,
      startFreq: 420 + idx * 120,
      peakFreq: 2400 + idx * 180,
      endFreq: 560,
      gain: 0.15,
      pan: idx % 2 === 0 ? -0.68 : 0.68
    });
  });

  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
  notes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.015), {
      delay: 0.12 + idx * 0.18,
      duration: 0.62,
      gain: 0.12,
      pan: Math.sin(idx * 1.1) * 0.65
    });
  });

  playMysticBell(1046.5, { delay: 1.72, duration: 0.72, gain: 0.16, pan: -0.25 });
  playMysticBell(1567.98, { delay: 1.78, duration: 0.78, gain: 0.14, pan: 0.25 });
});

/** หลุมดำดูดการ์ด (Arcane Black Hole): แรงดูดความถี่ต่ำ -> เงียบวูบ -> ระเบิดคายการ์ดใหม่คืนมือ */
export const playRuneBlackHole = safeAudioFn(function playRuneBlackHole() {
  // 0.00 - 4.15s: แรงดูดสุญญากาศยักษ์ความถี่ต่ำ + พายุพลาสมาหมุนรอบโต๊ะ
  playTone({ freq: 132, endFreq: 28, type: 'sine', duration: 4.15, gain: 0.38, attack: 0.18 });
  playTone({
    freq: 240,
    endFreq: 48,
    type: 'sawtooth',
    duration: 4.05,
    gain: 0.15,
    attack: 0.22,
    filterFreq: 1300,
    filterEndFreq: 160,
    filterQ: 3.6
  });
  playNoise({
    delay: 0.05,
    duration: 4.05,
    gain: 0.26,
    attack: 0.24,
    filterType: 'bandpass',
    startFreq: 2200,
    midFreq: 840,
    endFreq: 150,
    q: 2.2
  });

  // กระแสลมดูดสเตอริโอซ้าย-ขวา + สายฟ้าแรงโน้มถ่วงตลอด 4 วิ
  [0.2, 0.85, 1.5, 2.15, 2.8, 3.45].forEach((d, idx) => {
    playArcaneWhoosh({
      delay: d,
      duration: 0.62,
      startFreq: 320 + idx * 90,
      peakFreq: 2400 + idx * 140,
      endFreq: 260,
      gain: 0.18,
      pan: idx % 2 === 0 ? -0.75 : 0.75
    });
  });

  [0.9, 1.8, 2.7, 3.55].forEach((d, idx) => {
    playNoise({
      delay: d,
      duration: 0.12,
      gain: 0.16,
      attack: 0.005,
      filterType: 'highpass',
      startFreq: 2800 + idx * 300,
      endFreq: 1200,
      q: 1.5,
      pan: (idx % 2 === 0 ? -1 : 1) * 0.5
    });
  });

  // 4.15s: ระเบิดซูเปอร์โนวาคายการ์ดใหม่คืนมือ
  playTone({ delay: 4.14, freq: 195, endFreq: 36, type: 'sine', duration: 0.72, gain: 0.42, attack: 0.006 });
  playArcaneWhoosh({
    delay: 4.14,
    duration: 0.85,
    startFreq: 240,
    peakFreq: 3400,
    endFreq: 560,
    gain: 0.26
  });
  [659.25, 880, 1174.66, 1567.98, 2093].forEach((f, idx) => {
    playMysticBell(f, {
      delay: 4.35 + idx * 0.085,
      duration: 0.72,
      gain: 0.14,
      pan: ((idx - 2) / 2) * 0.55
    });
  });
});

/** เปิดมิติพิศวงเนตรคริสตัล (Astral Peek Open): ฉากเฟดมืดลึกลับและดวงตาจับจ้อง */
export const playAstralPeekOpen = safeAudioFn(function playAstralPeekOpen() {
  playTone({ freq: 98, endFreq: 110, type: 'sine', duration: 1.35, gain: 0.18, attack: 0.22 });
  playTone({ freq: 146.83, endFreq: 138.59, type: 'triangle', duration: 1.25, delay: 0.05, gain: 0.1, attack: 0.25, filterFreq: 680 });
  playArcaneWhoosh({
    delay: 0.04,
    duration: 0.82,
    startFreq: 220,
    peakFreq: 1650,
    endFreq: 420,
    gain: 0.14
  });
  playMysticBell(622.25, { delay: 0.12, duration: 0.85, gain: 0.11, pan: -0.55 });
  playMysticBell(932.33, { delay: 0.28, duration: 0.9, gain: 0.11, pan: 0.55 });
});

/** เนตรคริสตัลส่องเห็นการ์ดสุ่ม 2 ใบของเพื่อน */
export const playAstralPeekReveal = safeAudioFn(function playAstralPeekReveal() {
  playMysticBell(783.99, { delay: 0, duration: 0.62, gain: 0.14, pan: -0.35 });
  playMysticBell(1174.66, { delay: 0.08, duration: 0.72, gain: 0.15, pan: 0.35 });
  playMysticBell(1567.98, { delay: 0.16, duration: 0.8, gain: 0.12, pan: 0 });
});

// =============================================================================
// 18) เสียงแม่มดทั้ง 4 เบอร์รีขี่ไม้กวาดร่ายเวท (The 4 Berry Witches Audio)
// =============================================================================
export const playBerryWitchAppear = safeAudioFn(function playBerryWitchAppear() {
  // 0.00 - 0.45s: การ์ดเปิดผนึก + ไม้กวาดพุ่งทะยานออกจากกองจั่ว
  playTone({ freq: 261.63, endFreq: 523.25, type: 'triangle', duration: 0.42, gain: 0.14, attack: 0.03, filterFreq: 1800 });
  playArcaneWhoosh({
    delay: 0.08,
    duration: 0.62,
    startFreq: 380,
    peakFreq: 2800,
    endFreq: 680,
    gain: 0.18,
    pan: -0.45
  });

  // 0.28 - 1.35s: ทำนองกระดิ่งแม่มดซุกซนขณะบินโฉบเสกการ์ด
  const notes = [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53];
  notes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.015), {
      delay: 0.22 + idx * 0.13,
      duration: 0.58,
      gain: 0.13,
      pan: Math.sin(idx * 1.05) * 0.65
    });
  });

  // 1.10s: เสียงโฉบไม้กวาดรอบสองตอนส่งการ์ดเข้ามือ
  playArcaneWhoosh({
    delay: 1.08,
    duration: 0.56,
    startFreq: 520,
    peakFreq: 3100,
    endFreq: 740,
    gain: 0.16,
    pan: 0.55
  });

  // 1.75s: เสียงวิบวับตอนแม่มดจิ๋วลงจอดช่อง Banish ข้างกระดาน
  playMysticBell(1046.5, { delay: 1.72, duration: 0.64, gain: 0.13, pan: -0.55 });
  playMysticBell(1567.98, { delay: 1.84, duration: 0.72, gain: 0.12, pan: -0.65 });
});

// =============================================================================
// 19) เสียงนางฟ้าทั้ง 4 เบอร์รีกระพือปีกร่ายพร (The 4 Berry Fairies Audio)
// =============================================================================
export const playBerryFairyAppear = safeAudioFn(function playBerryFairyAppear() {
  // 0.00 - 0.50s: ลมปีกนางฟ้าเบาใส + ละอองประกายแสง
  playArcaneWhoosh({
    delay: 0.04,
    duration: 0.54,
    startFreq: 680,
    peakFreq: 3400,
    endFreq: 1120,
    gain: 0.13,
    pan: -0.35
  });

  // 0.10 - 1.15s: ฮาร์ปและกระดิ่งแก้วไล่โน้ตเมเจอร์สว่างใส
  const harpNotes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0, 2349.32];
  harpNotes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.01), {
      delay: 0.08 + idx * 0.1,
      duration: 0.65,
      gain: 0.12,
      pan: Math.cos(idx * 0.9) * 0.55
    });
  });

  // 0.95s: เสียงการ์ดพร 2 ใบลอยกางออก
  playTone({
    freq: 1046.5,
    endFreq: 1567.98,
    type: 'sine',
    duration: 0.36,
    gain: 0.1,
    attack: 0.02,
    filterFreq: 2800
  });
});

export const playBerryFairyPick = safeAudioFn(function playBerryFairyPick() {
  // เสียงยืนยันรับพรจากนางฟ้า (คอร์ดคริสตัล 3 โน้ต)
  const chord = [880.0, 1108.73, 1318.51, 1760.0];
  chord.forEach((f, idx) => {
    playMysticBell(f, {
      delay: idx * 0.06,
      duration: 0.52,
      gain: 0.12,
      pan: (idx - 1.5) * 0.25
    });
  });
});

export const playWitchCardPop = safeAudioFn(function playWitchCardPop(index = 0) {
  // เสียงปุ้ม! เปลี่ยนหน้าการ์ดสำเร็จทีละใบจากซ้ายไปขวา (ไล่โน้ตสดใสขึ้นทีละขั้น)
  const scale = [587.33, 659.25, 783.99, 987.77, 1174.66, 1318.51];
  const baseFreq = scale[index % scale.length];
  const pan = Math.max(-0.65, Math.min(0.65, -0.45 + index * 0.22));

  playMysticBell(jitter(baseFreq, 0.012), {
    delay: 0,
    duration: 0.36,
    gain: 0.15,
    pan
  });
  playMysticBell(jitter(baseFreq * 1.5, 0.01), {
    delay: 0.035,
    duration: 0.28,
    gain: 0.1,
    pan
  });
});

export const playBlackCatAppear = safeAudioFn(function playBlackCatAppear() {
  // เสียงรอยแยกมิติสีดำเปิดออก + เสียงแมววิญญาณลึกลับ + โน้ตทองกังวาน
  playArcaneWhoosh({
    delay: 0.01,
    duration: 0.58,
    startFreq: 190,
    peakFreq: 1950,
    endFreq: 260,
    gain: 0.16,
    pan: -0.25
  });

  // เสียงกรงเล็บฟันอากาศคมกริบ
  playArcaneWhoosh({
    delay: 0.24,
    duration: 0.26,
    startFreq: 980,
    peakFreq: 3400,
    endFreq: 620,
    gain: 0.13,
    pan: 0.32
  });

  // โน้ตเหมียวลึกลับก้องกังวาน
  playTone({
    freq: 540,
    endFreq: 920,
    type: 'triangle',
    duration: 0.2,
    gain: 0.11,
    attack: 0.02,
    filterFreq: 2200
  });
  setTimeout(() => {
    playTone({
      freq: 880,
      endFreq: 390,
      type: 'triangle',
      duration: 0.32,
      gain: 0.1,
      attack: 0.018,
      filterFreq: 1750
    });
  }, 160);

  playMysticBell(392.0, { delay: 0.18, duration: 0.56, gain: 0.11, pan: -0.35 });
  playMysticBell(587.33, { delay: 0.34, duration: 0.62, gain: 0.12, pan: 0.35 });
});

export const playBlackCatWarpBurst = safeAudioFn(function playBlackCatWarpBurst() {
  // เสียงวาร์ปสีดำดูดเข้าจุด + แสงระเบิดสีทองประทับอุ้งเท้าแมวดำ
  playTone({
    freq: 180,
    endFreq: 68,
    type: 'sine',
    duration: 0.24,
    gain: 0.18,
    attack: 0.01,
    filterFreq: 520
  });

  playArcaneWhoosh({
    delay: 0.02,
    duration: 0.3,
    startFreq: 280,
    peakFreq: 2600,
    endFreq: 520,
    gain: 0.14,
    pan: 0
  });

  // คอร์ดระเบิดสีทองสว่างคม
  const goldChord = [783.99, 1174.66, 1567.98];
  goldChord.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.01), {
      delay: 0.06 + idx * 0.03,
      duration: 0.54,
      gain: 0.13,
      pan: (idx - 1) * 0.3
    });
  });
});

export const playBlackCatEscape = safeAudioFn(function playBlackCatEscape() {
  // เสียงแมวดำกระโดดเข้าหลุมมิติกลับกองจั่ว + รอยเท้าอาถรรพ์ประทับสลับการ์ด
  playArcaneWhoosh({
    delay: 0.01,
    duration: 0.48,
    startFreq: 320,
    peakFreq: 2800,
    endFreq: 410,
    gain: 0.15,
    pan: 0.28
  });

  const pawNotes = [440.0, 587.33, 783.99];
  pawNotes.forEach((f, idx) => {
    playMysticBell(jitter(f, 0.012), {
      delay: 0.09 + idx * 0.085,
      duration: 0.42,
      gain: 0.11,
      pan: (idx - 1) * 0.36
    });
  });
});


/**
 * เสียงเอฟเฟกต์สังเคราะห์เฉพาะตัวสำหรับ 6 รูนใหม่
 * (Sticky Honey, Inferno Chili, Phantom Bloom, Acidic Brew, Mischief Tea, News Owl)
 */
export const playNewRuneFxSound = safeAudioFn(function playNewRuneFxSound(type = '') {
  if (type === 'frost_seal_shatter') { playFrostShatter(); return; }
  if (type === 'frost_seal_place') { playFrostSealCast(); return; }
  if (type === 'spore_veil_place') { playSporeVeilCast(); return; }
  if (type === 'chrono_sandglass_cast') { playChronoReverse(); return; }
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;

  const tone = (freqA, freqB, dur, wave = 'sine', gainPeak = 0.24, delay = 0) => {
    const t0 = now + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(jitter(freqA, 0.02), t0);
    if (freqB && freqB !== freqA) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.035, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };

  const noiseBurst = (filterType, freqStart, freqEnd, dur, gainPeak = 0.18, delay = 0) => {
    const t0 = now + delay;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t0 + dur);
    flt.Q.setValueAtTime(2.2, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  };

  if (type === 'sticky_honey_place') {
    // เสียงโหลลอยมาหยุด -> เทน้ำผึ้งข้นหยดปุ๋งๆ หลายจังหวะ
    tone(320, 480, 0.2, 'sine', 0.18, 0.05);
    [0.52, 0.72, 0.94, 1.16, 1.38].forEach((d, idx) => {
      tone(210 + idx * 32, 460 + idx * 40, 0.16, 'triangle', 0.22, d);
    });
    tone(520, 260, 0.24, 'sine', 0.16, 1.55);
  } else if (type.startsWith('sticky_honey')) {
    tone(240, 490, 0.18, 'triangle', 0.24, 0);
    tone(430, 210, 0.22, 'sine', 0.22, 0.14);
    tone(560, 740, 0.12, 'sine', 0.16, 0.28);
  } else if (type === 'news_owl_peek') {
    // เสียงกระพือปีกบินวนรอบโต๊ะ + เสียงร้องนกฮูกก้องนุ่มๆ + ประกายทองตอนโฉบส่อง
    [0.08, 0.42, 0.78, 1.14, 1.52, 1.9].forEach((d) => {
      noiseBurst('bandpass', 520, 240, 0.22, 0.15, d);
    });
    tone(440, 392, 0.2, 'sine', 0.24, 0.35);
    tone(415, 329, 0.46, 'sine', 0.26, 0.62);
    tone(987, 1568, 0.35, 'triangle', 0.14, 2.28);
    tone(440, 349, 0.38, 'sine', 0.22, 8.15);
    [8.2, 8.55, 8.95, 9.3].forEach((d) => {
      noiseBurst('bandpass', 520, 240, 0.22, 0.14, d);
    });
  } else if (type === 'acidic_brew_place') {
    tone(380, 260, 0.18, 'sine', 0.16, 0.12);
    noiseBurst('highpass', 2400, 950, 0.95, 0.24, 0.48);
    [0.6, 0.82, 1.05, 1.28].forEach((d, idx) => {
      tone(580 + idx * 55, 290 + idx * 25, 0.14, 'sine', 0.16, d);
    });
  } else if (type.startsWith('acidic_brew')) {
    noiseBurst('highpass', 2800, 1000, 0.55, 0.28, 0);
    tone(660, 280, 0.16, 'sine', 0.18, 0.05);
    tone(780, 320, 0.16, 'sine', 0.18, 0.2);
  } else if (type === 'inferno_chili_explode') {
    noiseBurst('lowpass', 2000, 120, 0.65, 0.38, 0);
    tone(195, 48, 0.48, 'sawtooth', 0.3, 0);
    tone(720, 200, 0.32, 'triangle', 0.2, 0.06);
  } else if (type.startsWith('inferno_chili')) {
    noiseBurst('bandpass', 2400, 680, 0.42, 0.26, 0);
    tone(520, 920, 0.18, 'sawtooth', 0.15, 0);
    tone(820, 1120, 0.18, 'triangle', 0.18, 0.16);
  } else if (type.startsWith('phantom_bloom')) {
    tone(587, 370, 0.45, 'sine', 0.22, 0);
    tone(698, 440, 0.48, 'triangle', 0.18, 0.1);
    noiseBurst('bandpass', 1800, 480, 0.55, 0.16, 0.06);
  } else if (type.startsWith('mischief_tea')) {
    noiseBurst('bandpass', 850, 2800, 0.55, 0.2, 0);
    [523, 587, 659, 784, 880].forEach((f, idx) => {
      tone(f, f * 0.85, 0.18, 'triangle', 0.14, 0.72 + idx * 0.19);
    });
    [523, 587, 659, 784, 1046].forEach((f, idx) => {
      tone(f, f * 1.12, 0.22, 'sine', 0.15, 2.05 + idx * 0.19);
    });
  }
});


/**
 * เสียงกระดิ่งเวทนางฟ้าสีทองสำหรับเปลี่ยนฉากทูทอเรียลไกด์
 */
export const playFairyGuideChime = safeAudioFn(function playFairyGuideChime(stepIndex = 0) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  const notes = stepIndex === 4 ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 739.99, 880];

  notes.forEach((freq, idx) => {
    const t0 = now + idx * 0.065;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(freq, 0.012), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.36);
  });
});


/**
 * เสียงกระดิ่งคริสตัลใสๆ นุ่มหู แจ้งเตือนเมื่อถึงตาของผู้เล่น
 */
export const playMyTurnChime = safeAudioFn(function playMyTurnChime() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;

  const chord = [
    { freq: 659.25, delay: 0, dur: 0.34, gain: 0.13, type: 'sine' },
    { freq: 987.77, delay: 0.085, dur: 0.46, gain: 0.15, type: 'sine' },
    { freq: 1318.51, delay: 0.09, dur: 0.38, gain: 0.055, type: 'triangle' }
  ];

  chord.forEach((n) => {
    const t0 = now + n.delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = n.type;
    osc.frequency.setValueAtTime(jitter(n.freq, 0.008), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(n.gain, t0 + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + n.dur + 0.03);
  });
});

/**
 * เสียงอิมแพกต์นุ่มลึก + ประกายคริสตัลตอนจั่วโดนการ์ด/รูนระดับตำนาน
 */
export const playMythicPullImpact = safeAudioFn(function playMythicPullImpact() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;

  // Sub-bass impact
  const sub = ctx.createOscillator();
  const subG = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(145, now);
  sub.frequency.exponentialRampToValueAtTime(48, now + 0.26);
  subG.gain.setValueAtTime(0.0001, now);
  subG.gain.linearRampToValueAtTime(0.22, now + 0.015);
  subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  sub.connect(subG);
  subG.connect(masterGain);
  sub.start(now);
  sub.stop(now + 0.32);

  // Shimmering crystal triad
  [880, 1174.66, 1567.98].forEach((freq, i) => {
    const t0 = now + 0.035 + i * 0.045;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(freq, 0.01), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.45);
  });
});

/**
 * เสียงเปิดแผงกล่องพ่อค้าจิ้งจอก (ร่าเริง ตื่นเต้น)
 */
export const playFoxMarketOpen = safeAudioFn(function playFoxMarketOpen() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const t0 = now + i * 0.055;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(freq, 0.01), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.14, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.26);
  });
});

/**
 * เสียงคว้ากล่องพ่อค้าจิ้งจอกแตกกระจายแสง
 */
export const playFoxChestClaim = safeAudioFn(function playFoxChestClaim() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [783.99, 1174.66, 1567.98].forEach((freq, i) => {
    const t0 = now + i * 0.04;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(freq, 0.01), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.15, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.32);
  });
});

/**
 * เสียงผลึกน้ำแข็งแตกร้าวตอนคลายตราผนึกน้ำแข็ง
 */
export const playFrostShatter = safeAudioFn(function playFrostShatter() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [2100, 2640, 1760, 3120, 1480].forEach((freq, i) => {
    const t0 = now + i * 0.028;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(freq, 0.04), t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + 0.14);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.18);
  });
});

/**
 * เสียงร่าย 🍄 หมอกสปอร์ (ฟู่เบาๆ + ระฆังลึกลับ)
 */
export const playSporeVeilCast = safeAudioFn(function playSporeVeilCast() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [392, 466.16, 587.33].forEach((freq, i) => {
    const t0 = now + i * 0.06;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(freq, 0.015), t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.9, t0 + 0.32);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.38);
  });
});

/**
 * เสียงร่าย ❄️ ตราผนึกน้ำแข็ง (คริสตัลเยือกแข็ง)
 */
export const playFrostSealCast = safeAudioFn(function playFrostSealCast() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [1318.5, 1760, 2093].forEach((freq, i) => {
    const t0 = now + i * 0.045;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(freq, 0.01), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.1, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.3);
  });
});

/**
 * เสียงร่าย ⏳ นาฬิกาทรายย้อนกระแส (ทำนองย้อนหลัง)
 */
export const playChronoReverse = safeAudioFn(function playChronoReverse() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  [1046.5, 880, 783.99, 659.25, 523.25].forEach((freq, i) => {
    const t0 = now + i * 0.055;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.16);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.26);
  });
});

/**
 * เสียงลมพัดหวิวเบาๆ เตือนพายุเบอร์รี่สะสมครบ 2/3
 */
export const playStormWindWarning = safeAudioFn(function playStormWindWarning() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;

  const sampleCount = Math.floor(ctx.sampleRate * 0.72);
  const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.65;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(4.2, now);
  filter.frequency.setValueAtTime(340, now);
  filter.frequency.exponentialRampToValueAtTime(920, now + 0.34);
  filter.frequency.exponentialRampToValueAtTime(420, now + 0.7);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.12, now + 0.22);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

  src.connect(filter);
  filter.connect(g);
  g.connect(masterGain);
  src.onended = () => safeDisconnect(src, filter, g);
  src.start(now);
  src.stop(now + 0.72);
});

const QUICK_EMOTE_COOLDOWN_MS = 120;
let lastQuickEmoteSfxAt = 0;

/**
 * เสียง SFX สังเคราะห์ประจำปุ่มอีโมตด่วน 5 ตัว (สไตล์ Cozy Ceramic กวนๆ น่ารัก ไม่แหลมแสบหู)
 * รองรับทั้งตัวอีโมจิและข้อความกำกับ: 😏(ขิง), 😱(เหวอ), 🌶️(เผ็ด!), 👏(เยี่ยม), 💦(เหงื่อตก) + fallback ป๊อปเซรามิก
 */
export const playQuickEmoteSfx = safeAudioFn(function playQuickEmoteSfx(emojiOrLabel = '') {
  if (!soundEnabled) return;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastQuickEmoteSfxAt < QUICK_EMOTE_COOLDOWN_MS) return;

  const ctx = getContext();
  if (!ctx || !masterGain) return;
  lastQuickEmoteSfxAt = nowMs;

  const key = String(emojiOrLabel ?? '').trim();
  const now = ctx.currentTime;

  // 1) 😏 (ขิง): โน้ตยักคิ้วสไลด์ขึ้น 2 จังหวะกวนๆ + ประกายเสียงใสสั้นๆ
  if (key.includes('😏') || key === 'ขิง') {
    playTone({
      freq: jitter(370, 0.02),
      endFreq: jitter(525, 0.02),
      type: 'triangle',
      duration: 0.095,
      gain: 0.16,
      attack: 0.008,
      filterFreq: 2100
    });
    playTone({
      freq: jitter(370, 0.02),
      endFreq: jitter(525, 0.02),
      type: 'sine',
      duration: 0.095,
      gain: 0.1,
      attack: 0.008
    });

    playTone({
      delay: 0.105,
      freq: jitter(455, 0.02),
      endFreq: jitter(745, 0.02),
      type: 'triangle',
      duration: 0.135,
      gain: 0.18,
      attack: 0.01,
      filterFreq: 2300
    });
    playTone({
      delay: 0.105,
      freq: jitter(455, 0.02),
      endFreq: jitter(745, 0.02),
      type: 'sine',
      duration: 0.135,
      gain: 0.11,
      attack: 0.01
    });

    // ประกายเสียงใสสั้นๆ ตอนปลายคิ้วกระดก
    playTone({
      delay: 0.215,
      freq: jitter(1318.51, 0.015),
      type: 'sine',
      duration: 0.15,
      gain: 0.1,
      attack: 0.004
    });
    playTone({
      delay: 0.23,
      freq: jitter(1760, 0.015),
      type: 'sine',
      duration: 0.11,
      gain: 0.055,
      attack: 0.004
    });
    return;
  }

  // 2) 😱 (เหวอ): เสียงสะดุ้ง/ตกใจแบบ pitch-bend โค้งลงสั้นๆ ฟีลการ์ตูน
  if (key.includes('😱') || key === 'เหวอ') {
    const dur = 0.26;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(jitter(610, 0.02), now);
    osc.frequency.exponentialRampToValueAtTime(jitter(870, 0.02), now + 0.036);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(235, now + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(17, now);
    lfoGain.gain.setValueAtTime(20, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(820, now + dur);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.19, now + 0.018);
    env.gain.setValueAtTime(0.17, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc.onended = () => safeDisconnect(osc, lfo, lfoGain, filter, env);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + dur + 0.04);
    osc.stop(now + dur + 0.04);

    // เนื้อเสียงทุ้มนุ่มหนุนจังหวะสะดุ้ง + ลมหายใจเฮือกสั้นๆ
    playTone({
      freq: 430,
      endFreq: 170,
      type: 'sine',
      duration: 0.24,
      delay: 0.015,
      gain: 0.12,
      attack: 0.01
    });
    playNoise({
      duration: 0.055,
      gain: 0.055,
      attack: 0.005,
      filterType: 'bandpass',
      startFreq: 1450,
      endFreq: 900,
      q: 2.2
    });
    return;
  }

  // 3) 🌶️ (เผ็ด!): เสียงซ่าสั้นๆ จาก filtered white noise ผสมเสียงป๊อปพุ่งขึ้นฟีลเผ็ดซี้ด
  if (key.includes('🌶') || key.startsWith('เผ็ด')) {
    // ป๊อปพุ่งขึ้นต้นจังหวะ
    playTone({
      freq: jitter(275, 0.025),
      endFreq: jitter(910, 0.025),
      type: 'sine',
      duration: 0.078,
      gain: 0.19,
      attack: 0.004
    });
    playTone({
      freq: 220,
      endFreq: 560,
      type: 'triangle',
      duration: 0.065,
      gain: 0.11,
      attack: 0.004,
      filterFreq: 1850
    });

    // เสียงซ่าซี้ดสั้นๆ (bandpass กรองความถี่สูงไม่ให้บาดหู)
    playNoise({
      delay: 0.018,
      duration: 0.23,
      gain: 0.14,
      attack: 0.014,
      filterType: 'bandpass',
      startFreq: 1550,
      midFreq: 3300,
      endFreq: 2150,
      q: 2.4
    });
    playNoise({
      delay: 0.065,
      duration: 0.15,
      gain: 0.07,
      attack: 0.01,
      filterType: 'bandpass',
      startFreq: 2850,
      endFreq: 1900,
      q: 3.0
    });
    playTone({
      delay: 0.048,
      freq: 840,
      endFreq: 1260,
      type: 'sine',
      duration: 0.075,
      gain: 0.065,
      attack: 0.005
    });
    return;
  }

  // 4) 👏 (เยี่ยม): เสียงปรบมือสั้นๆ 3 จังหวะ (แปะ-แปะ-แปะ) ตบท้ายโน้ตสว่าง
  if (key.includes('👏') || key === 'เยี่ยม') {
    const clapDelays = [0, 0.085, 0.17];
    const clapPans = [-0.14, 0.14, 0];
    clapDelays.forEach((d, idx) => {
      playNoise({
        delay: d,
        duration: 0.055,
        gain: 0.165 + idx * 0.012,
        attack: 0.003,
        filterType: 'bandpass',
        startFreq: jitter(1520 + idx * 90, 0.03),
        endFreq: 860,
        q: 2.1,
        pan: clapPans[idx]
      });
      playTone({
        delay: d,
        freq: jitter(350 + idx * 20, 0.02),
        endFreq: 175,
        type: 'triangle',
        duration: 0.036,
        gain: 0.1,
        attack: 0.002,
        filterFreq: 1500,
        pan: clapPans[idx]
      });
    });

    // โน้ตเซรามิกสว่างสดใสตบท้าย
    playTone({
      delay: 0.235,
      freq: 1046.5,
      type: 'sine',
      duration: 0.23,
      gain: 0.14,
      attack: 0.005
    });
    playTone({
      delay: 0.24,
      freq: 783.99,
      type: 'triangle',
      duration: 0.18,
      gain: 0.07,
      attack: 0.005,
      filterFreq: 2200
    });
    playTone({
      delay: 0.248,
      freq: 1567.98,
      type: 'sine',
      duration: 0.15,
      gain: 0.05,
      attack: 0.004
    });
    return;
  }

  // 5) 💦 (เหงื่อตก): เสียงหยดน้ำ/หยดเหงื่อเด้งดึ๋ง (sine pitch-sweep ลงแล้วเด้งขึ้น)
  if (key.includes('💦') || key === 'เหงื่อตก') {
    const dur = 0.185;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(620, 0.02), now);
    osc.frequency.exponentialRampToValueAtTime(275, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(jitter(1080, 0.02), now + 0.165);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.2, now + 0.014);
    env.gain.linearRampToValueAtTime(0.13, now + 0.065);
    env.gain.linearRampToValueAtTime(0.18, now + 0.095);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(masterGain);

    osc.onended = () => safeDisconnect(osc, env);
    osc.start(now);
    osc.stop(now + dur + 0.03);

    // หยดเล็กเด้งตามเบาๆ อีกหนึ่งติ๋ง
    playTone({
      delay: 0.155,
      freq: 520,
      endFreq: 950,
      type: 'sine',
      duration: 0.08,
      gain: 0.075,
      attack: 0.005
    });
    return;
  }

  // Fallback: เสียงป๊อปเซรามิกเบาๆ กรณีส่งอีโมตอื่นเข้ามา
  playTone({
    freq: jitter(420, 0.025),
    endFreq: jitter(750, 0.025),
    type: 'sine',
    duration: 0.075,
    gain: 0.13,
    attack: 0.004
  });
  playTone({
    freq: jitter(520, 0.025),
    endFreq: 340,
    type: 'triangle',
    duration: 0.05,
    gain: 0.08,
    attack: 0.003,
    filterFreq: 1800
  });
});

export function getSoundVolume() {
  return soundVolume;
}

export function setSoundVolume(nextVolume) {
  const clamped = Math.max(0, Math.min(1, Number(nextVolume) || 0));
  soundVolume = clamped;
  try {
    localStorage.setItem(SOUND_VOLUME_KEY, String(clamped));
  } catch {}

  if (clamped === 0 && soundEnabled) {
    soundEnabled = false;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, 'false');
    } catch {}
    // ปิดเสียงแล้วต้องหยุดลูปลำแสงดวลด้วย ไม่งั้น oscillator ค้างทำงานเงียบๆ กิน CPU
    tearDownBeamLoopImmediate();
  } else if (clamped > 0 && !soundEnabled) {
    soundEnabled = true;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, 'true');
    } catch {}
    // เปิดเสียงกลับมากลางดวลลำแสง -> ต่อลูปให้เหมือนตอนกดปุ่มเปิดเสียง
    if (beamLoopDesired) {
      startDuelBeamLoop(beamLoopBalance);
    }
  }

  if (audioCtx && masterGain) {
    try {
      const target = soundEnabled ? soundVolume * MAX_MASTER_GAIN : 0;
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.02);
    } catch (err) {
      reportAudioError(err);
    }
  }
  return { volume: soundVolume, enabled: soundEnabled };
}
