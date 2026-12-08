/**
 * Offscreen Sprite Pre-baker สำหรับระบบ VFX 60 FPS บนมือถือ
 * แคชเม็ดแสงเรือง หมอกเวท และดาว 4 แฉกไว้ในหน่วยความจำครั้งเดียว แล้วใช้ drawImage แทนการสร้าง RadialGradient ทุกเฟรม
 */

const glowCache = new Map();
const mistCache = new Map();
const starCache = new Map();

const SPRITE_SIZE = 64;
const HALF = SPRITE_SIZE / 2;

export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  );
}

export function getAdaptiveDpr(role = 'vfx') {
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio || 1;
  const mobile = isMobileViewport();
  if (role === 'ambient') {
    return mobile ? 1 : Math.min(raw, 1.25);
  }
  return mobile ? Math.min(raw, 1.25) : Math.min(raw, 1.75);
}

function createCanvas(size = SPRITE_SIZE) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

export function getGlowSprite(color = '#D98A4E', coreColor = '#FFFFFF') {
  const key = `${coreColor}|${color}`;
  const hit = glowCache.get(key);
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

  glowCache.set(key, canvas);
  return canvas;
}

export function getMistSprite(color = '#D98A4E') {
  const hit = mistCache.get(color);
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

  mistCache.set(color, canvas);
  return canvas;
}

export function getStarSprite(color = '#FFFFFF') {
  const hit = starCache.get(color);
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

  starCache.set(color, canvas);
  return canvas;
}

export function drawGlowSprite(ctx, x, y, radius, color, alpha = 1, coreColor = '#FFFFFF') {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const sprite = getGlowSprite(color, coreColor);
  const d = radius * 2;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, x - radius, y - radius, d, d);
}

export function drawMistSprite(ctx, x, y, radius, color, alpha = 1) {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const sprite = getMistSprite(color);
  const d = radius * 2;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, x - radius, y - radius, d, d);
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