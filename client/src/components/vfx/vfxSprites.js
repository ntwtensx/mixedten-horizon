/**
 * Offscreen Sprite Pre-baker สำหรับระบบ VFX 60 FPS บนมือถือ
 * แคชเม็ดแสงเรือง หมอกเวท ดาว 4 แฉก ผลเบอร์รี่ทั้ง 4 ชนิด และการ์ดพายุเบอร์รี่ไว้ในหน่วยความจำครั้งเดียว
 */

const MAX_GLOW_CACHE = 64;
const MAX_MIST_CACHE = 48;
const MAX_STAR_CACHE = 48;
const MAX_BERRY_CACHE = 8;
const MAX_STORM_CARD_CACHE = 8;

const glowCache = new Map();
const mistCache = new Map();
const starCache = new Map();
const berryCache = new Map();
const stormCardCache = new Map();

function lruGet(cache, key) {
  if (!cache.has(key)) return undefined;
  const val = cache.get(key);
  cache.delete(key);
  cache.set(key, val);
  return val;
}

function lruSet(cache, key, val, maxSize) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, val);
  return val;
}

const SPRITE_SIZE = 64;
const HALF = SPRITE_SIZE / 2;

const STORM_CARD_THEMES = {
  hearts: {
    bgTop: '#FFFDFD',
    bgBot: '#FDE4E8',
    border: '#E55362',
    glow: '#FF9AA8'
  },
  diamonds: {
    bgTop: '#FFFDFD',
    bgBot: '#FBE2EE',
    border: '#D9548B',
    glow: '#FF94C6'
  },
  clubs: {
    bgTop: '#FCFEFF',
    bgBot: '#DFEEFB',
    border: '#3B7FB8',
    glow: '#7FD1FF'
  },
  spades: {
    bgTop: '#FDFCFF',
    bgBot: '#EAE1F8',
    border: '#6A4FA3',
    glow: '#C5A6FF'
  }
};

export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  );
}

export function getAdaptiveDpr(role = 'vfx', forceLite = false) {
  if (
    forceLite ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('perf-lite-mode'))
  ) {
    return 1;
  }
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio || 1;
  const mobile = isMobileViewport();
  if (role === 'ambient') {
    return mobile ? 1 : Math.min(raw, 1.25);
  }
  return mobile ? Math.min(raw, 1.25) : Math.min(raw, 1.75);
}

function createCanvas(w = SPRITE_SIZE, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function traceRoundedRect(ctx, x, y, w, h, r = 0) {
  const safeW = Math.max(0, w);
  const safeH = Math.max(0, h);
  const maxR = Math.min(safeW / 2, safeH / 2);
  let tl;
  let tr;
  let br;
  let bl;
  if (Array.isArray(r)) {
    tl = Math.max(0, Math.min(Number(r[0]) || 0, maxR));
    tr = Math.max(0, Math.min(Number(r[1] ?? r[0]) || 0, maxR));
    br = Math.max(0, Math.min(Number(r[2] ?? r[0]) || 0, maxR));
    bl = Math.max(0, Math.min(Number(r[3] ?? r[1] ?? r[0]) || 0, maxR));
  } else {
    const rad = Math.max(0, Math.min(Number(r) || 0, maxR));
    tl = rad;
    tr = rad;
    br = rad;
    bl = rad;
  }
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + safeW - tr, y);
  ctx.quadraticCurveTo(x + safeW, y, x + safeW, y + tr);
  ctx.lineTo(x + safeW, y + safeH - br);
  ctx.quadraticCurveTo(x + safeW, y + safeH, x + safeW - br, y + safeH);
  ctx.lineTo(x + bl, y + safeH);
  ctx.quadraticCurveTo(x, y + safeH, x, y + safeH - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

export function getGlowSprite(color = '#D98A4E', coreColor = '#FFFFFF') {
  const key = `${coreColor}|${color}`;
  const hit = lruGet(glowCache, key);
  if (hit) return hit;

  const canvas = createCanvas(SPRITE_SIZE);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(HALF, HALF, 0, HALF, HALF, HALF);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.32, coreColor === '#FFFFFF' ? '#FFFDF8' : coreColor);
  grad.addColorStop(0.58, color);
  grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(HALF, HALF, HALF, 0, Math.PI * 2);
  ctx.fill();

  return lruSet(glowCache, key, canvas, MAX_GLOW_CACHE);
}

export function getMistSprite(color = '#D98A4E') {
  const hit = lruGet(mistCache, color);
  if (hit) return hit;

  const canvas = createCanvas(SPRITE_SIZE);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(HALF, HALF, 0, HALF, HALF, HALF);
  grad.addColorStop(0, '#FFFDF9');
  grad.addColorStop(0.42, color);
  grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(HALF, HALF, HALF, 0, Math.PI * 2);
  ctx.fill();

  return lruSet(mistCache, color, canvas, MAX_MIST_CACHE);
}

export function getStarSprite(color = '#FFFFFF') {
  const hit = lruGet(starCache, color);
  if (hit) return hit;

  const canvas = createCanvas(SPRITE_SIZE);
  const ctx = canvas.getContext('2d');
  const outerR = HALF * 0.92;
  const innerR = outerR * 0.24;

  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = HALF + Math.cos(angle) * r;
    const py = HALF + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return lruSet(starCache, color, canvas, MAX_STAR_CACHE);
}

/**
 * แคชรูปผลเบอร์รี่ทั้ง 4 ชนิด (64x64) สำหรับลอยเคว้งคว้างในพายุหมุนเบอร์รี่
 */
export function getBerrySprite(suit = 'hearts') {
  const key = STORM_CARD_THEMES[suit] ? suit : 'hearts';
  const hit = lruGet(berryCache, key);
  if (hit) return hit;

  const canvas = createCanvas(SPRITE_SIZE);
  const ctx = canvas.getContext('2d');
  const theme = STORM_CARD_THEMES[key];

  // รัศมีเรืองอ่อนๆ รอบผลเบอร์รี่
  const aura = ctx.createRadialGradient(HALF, HALF + 2, 4, HALF, HALF + 2, 29);
  aura.addColorStop(0, '#FFFFFF');
  aura.addColorStop(0.5, theme.glow);
  aura.addColorStop(1, 'rgba(255,253,249,0)');
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(HALF, HALF + 2, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (key === 'hearts') {
    // 🍓 สตรอว์เบอร์รี
    const bodyGrad = ctx.createRadialGradient(26, 26, 3, 32, 36, 24);
    bodyGrad.addColorStop(0, '#FF7A88');
    bodyGrad.addColorStop(0.55, '#E24656');
    bodyGrad.addColorStop(1, '#A62333');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.bezierCurveTo(16, 48, 12, 31, 18, 22);
    ctx.bezierCurveTo(22, 16, 42, 16, 46, 22);
    ctx.bezierCurveTo(52, 31, 48, 48, 32, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // จุกใบเขียวด้านบน
    ctx.fillStyle = '#52A869';
    ctx.strokeStyle = '#2E6E40';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(32, 22);
    ctx.quadraticCurveTo(22, 12, 16, 20);
    ctx.quadraticCurveTo(24, 24, 32, 21);
    ctx.quadraticCurveTo(40, 24, 48, 20);
    ctx.quadraticCurveTo(42, 12, 32, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // เม็ดสตรอว์เบอร์รีสีทองอ่อน
    ctx.fillStyle = '#FFF3BE';
    const seeds = [
      [25, 29], [33, 28], [40, 30],
      [23, 37], [31, 37], [39, 38],
      [28, 45], [36, 45]
    ];
    for (const [sx, sy] of seeds) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 1.4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // แสงสะท้อนเงา
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.ellipse(23, 28, 3.2, 6, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'diamonds') {
    // 🩷 ราสป์เบอร์รี (พวงเม็ดสีชมพูเข้ม)
    ctx.fillStyle = '#52A869';
    ctx.beginPath();
    ctx.ellipse(25, 16, 8, 4, -0.35, 0, Math.PI * 2);
    ctx.ellipse(39, 16, 8, 4, 0.35, 0, Math.PI * 2);
    ctx.fill();

    const drupes = [
      [24, 25], [32, 23], [40, 25],
      [20, 33], [28, 32], [36, 32], [44, 33],
      [23, 41], [32, 41], [41, 41],
      [28, 48], [36, 48], [32, 52]
    ];
    for (const [dx, dy] of drupes) {
      const dg = ctx.createRadialGradient(dx - 2, dy - 2, 1, dx, dy, 6.5);
      dg.addColorStop(0, '#FFA3CE');
      dg.addColorStop(0.55, '#D94883');
      dg.addColorStop(1, '#922352');
      ctx.fillStyle = dg;
      ctx.strokeStyle = 'rgba(255,253,249,0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(dx, dy, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(dx - 2, dy - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'clubs') {
    // 🫐 บลูเบอร์รี (ผลกลมสีฟ้าครามพร้อมมงกุฎจุกและใบมิ้นต์)
    ctx.fillStyle = '#4CA67D';
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(44, 20, 9, 4.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bg = ctx.createRadialGradient(25, 27, 4, 32, 35, 22);
    bg.addColorStop(0, '#96DBFF');
    bg.addColorStop(0.52, '#3C85C7');
    bg.addColorStop(1, '#1F4D82');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(32, 36, 18.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // จุกดาวด้านบนผลบลูเบอร์รี
    ctx.fillStyle = '#193C66';
    ctx.strokeStyle = '#A8E0FF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(32, 20, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(23, 30, 3.8, 6.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 🍇 แบล็กเบอร์รี (พวงเม็ดม่วงเข้มเงางาม)
    ctx.fillStyle = '#52A869';
    ctx.beginPath();
    ctx.ellipse(25, 15, 8, 3.8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(39, 15, 8, 3.8, 0.35, 0, Math.PI * 2);
    ctx.fill();

    const drupes = [
      [25, 23], [32, 21], [39, 23],
      [21, 31], [29, 30], [36, 30], [43, 31],
      [22, 39], [30, 39], [38, 39], [42, 39],
      [26, 47], [34, 47], [32, 53]
    ];
    for (const [dx, dy] of drupes) {
      const dg = ctx.createRadialGradient(dx - 2, dy - 2, 1, dx, dy, 6.4);
      dg.addColorStop(0, '#CDB4FF');
      dg.addColorStop(0.5, '#6C4DA8');
      dg.addColorStop(1, '#392266');
      ctx.fillStyle = dg;
      ctx.strokeStyle = 'rgba(255,253,249,0.68)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(dx, dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.beginPath();
      ctx.arc(dx - 2, dy - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return lruSet(berryCache, key, canvas, MAX_BERRY_CACHE);
}

/**
 * แคชสไปรต์การ์ดเบอร์รี่เรืองแสง (64x92) สำหรับลอยหมุนวนรอบโต๊ะในพายุหมุน
 */
export function getStormCardSprite(suit = 'hearts') {
  const key = STORM_CARD_THEMES[suit] ? suit : 'hearts';
  const hit = lruGet(stormCardCache, key);
  if (hit) return hit;

  const w = 64;
  const h = 92;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const theme = STORM_CARD_THEMES[key];

  // พื้นหลังการ์ดเซรามิกไล่สีตามผลไม้
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(1, theme.bgBot);

  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 12);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // กรอบเส้นในสีขาวเรือง
  traceRoundedRect(ctx, 9, 9, w - 18, h - 18, 8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();

  // วางไอคอนผลเบอร์รี่ที่แคชไว้ลงกลางการ์ด
  const berry = getBerrySprite(key);
  ctx.drawImage(berry, 12, 26, 40, 40);

  // จุดประกายมุมบนซ้าย-ล่างขวา
  ctx.fillStyle = theme.border;
  ctx.beginPath();
  ctx.arc(16, 17, 3, 0, Math.PI * 2);
  ctx.arc(w - 16, h - 17, 3, 0, Math.PI * 2);
  ctx.fill();

  return lruSet(stormCardCache, key, canvas, MAX_STORM_CARD_CACHE);
}

export function drawGlowSprite(ctx, x, y, radius, color, alpha = 1, coreColor = '#FFFFFF') {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const sprite = getGlowSprite(color, coreColor);
  const d = radius * 2;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, x - radius, y - radius, d, d);
  ctx.globalAlpha = prevAlpha;
}

export function drawMistSprite(ctx, x, y, radius, color, alpha = 1) {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const sprite = getMistSprite(color);
  const d = radius * 2;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, x - radius, y - radius, d, d);
  ctx.globalAlpha = prevAlpha;
}

export function drawStarSprite(ctx, x, y, outerR, color = '#FFFFFF', alpha = 1, rotation = 0) {
  if (alpha <= 0.01 || outerR <= 0.5) return;
  const sprite = getStarSprite(color);
  const d = outerR * 2.15;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  if (rotation !== 0) {
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.drawImage(sprite, -d / 2, -d / 2, d, d);
  } else {
    ctx.drawImage(sprite, x - d / 2, y - d / 2, d, d);
  }
  ctx.restore();
}

export function drawBerrySprite(ctx, x, y, size, suit = 'hearts', alpha = 1, rotation = 0) {
  if (alpha <= 0.01 || size <= 1) return;
  const sprite = getBerrySprite(suit);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  ctx.restore();
}

export function drawStormCardSprite(
  ctx,
  x,
  y,
  w,
  h,
  suit = 'hearts',
  alpha = 1,
  rotation = 0,
  scaleX = 1
) {
  if (alpha <= 0.01 || w <= 1 || h <= 1) return;
  const sprite = getStormCardSprite(suit);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (rotation !== 0) ctx.rotate(rotation);
  if (scaleX !== 1) ctx.scale(scaleX, 1);
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
  ctx.restore();
}