import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const FAIRY_VFX_THEMES = {
  hearts: {
    label: 'สตรอว์เบอร์รี',
    colorA: '#F43F5E',
    colorB: '#FDA4AF',
    wingTop: '#FFF5F7',
    wingMid: '#FBCFE8',
    wingBot: '#FB7185',
    wingIridescent: '#FEF08A',
    dressTop: '#FECDD3',
    dressBot: '#E11D48',
    hair: '#FFF7F9',
    halo: '#FEF08A',
    accentDark: '#881337'
  },
  clubs: {
    label: 'บลูเบอร์รี',
    colorA: '#0EA5E9',
    colorB: '#7DD3FC',
    wingTop: '#F0F9FF',
    wingMid: '#BAE6FD',
    wingBot: '#38BDF8',
    wingIridescent: '#E9D5FF',
    dressTop: '#BAE6FD',
    dressBot: '#0284C7',
    hair: '#F0F9FF',
    halo: '#FEF9C3',
    accentDark: '#0C4A6E'
  },
  diamonds: {
    label: 'ราสป์เบอร์รี',
    colorA: '#EC4899',
    colorB: '#F9A8D4',
    wingTop: '#FFF5FA',
    wingMid: '#F5D0FE',
    wingBot: '#F472B6',
    wingIridescent: '#BAE6FD',
    dressTop: '#FBCFE8',
    dressBot: '#DB2777',
    hair: '#FDF2F8',
    halo: '#FDE68A',
    accentDark: '#831843'
  },
  spades: {
    label: 'แบล็กเบอร์รี',
    colorA: '#8B5CF6',
    colorB: '#DDD6FE',
    wingTop: '#FAF5FF',
    wingMid: '#DDD6FE',
    wingBot: '#A855F7',
    wingIridescent: '#99F6E4',
    dressTop: '#DDD6FE',
    dressBot: '#6D28D9',
    hair: '#FAF5FF',
    halo: '#FEF08A',
    accentDark: '#3B0764'
  }
};

const chibiFairyBodyCache = new Map();
const fairyCardSpriteCache = new Map();
const choiceMiniCardCache = new Map();

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const x = clamp01(t);
  const u = 1 - x;
  return u * u * p0 + 2 * u * x * p1 + x * x * p2;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function getChibiFairyBodySprite(suit = 'hearts') {
  const hit = chibiFairyBodyCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // ออร่าพาสเทล 2 ชั้นรอบตัวนางฟ้า
  const aura = ctx.createRadialGradient(80, 76, 8, 80, 76, 66);
  aura.addColorStop(0, '#FFFFFFCC');
  aura.addColorStop(0.45, `${th.colorB}88`);
  aura.addColorStop(0.75, `${th.wingIridescent}35`);
  aura.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(80, 76, 66, 0, Math.PI * 2);
  ctx.fill();

  // ชุดกลีบดอกไม้นางฟ้าหลายชั้นพลิ้วไหว
  const dressGrad = ctx.createLinearGradient(54, 80, 106, 132);
  dressGrad.addColorStop(0, '#FFFFFF');
  dressGrad.addColorStop(0.32, th.dressTop);
  dressGrad.addColorStop(1, th.dressBot);
  ctx.fillStyle = dressGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(67, 82);
  ctx.lineTo(93, 82);
  ctx.quadraticCurveTo(106, 104, 112, 124);
  ctx.quadraticCurveTo(96, 116, 80, 130);
  ctx.quadraticCurveTo(64, 116, 48, 124);
  ctx.quadraticCurveTo(54, 104, 67, 82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ริบบิ้นคาดเอวสีทองอ่อน
  ctx.fillStyle = th.halo;
  ctx.beginPath();
  ctx.ellipse(80, 86, 13, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // ผมยาวพลิ้วนุ่ม
  ctx.fillStyle = th.hair;
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(57, 56);
  ctx.quadraticCurveTo(46, 82, 58, 96);
  ctx.lineTo(102, 96);
  ctx.quadraticCurveTo(114, 82, 103, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ใบหน้านางฟ้าจิ๋ว
  ctx.fillStyle = '#FFF6F0';
  ctx.strokeStyle = '#EBCCBA';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(80, 64, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผมหน้าม้านุ่มๆ
  ctx.fillStyle = th.hair;
  ctx.beginPath();
  ctx.arc(80, 60, 21, Math.PI * 1.02, Math.PI * 1.98);
  ctx.lineTo(92, 62);
  ctx.lineTo(80, 56);
  ctx.lineTo(68, 62);
  ctx.closePath();
  ctx.fill();

  // ตากลมโตเป็นประกาย + แก้มชมพูระเรื่อ
  ctx.fillStyle = th.accentDark;
  ctx.beginPath();
  ctx.arc(72, 66, 3.4, 0, Math.PI * 2);
  ctx.arc(88, 66, 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(70.9, 64.7, 1.4, 0, Math.PI * 2);
  ctx.arc(86.9, 64.7, 1.4, 0, Math.PI * 2);
  ctx.arc(73.2, 67.4, 0.7, 0, Math.PI * 2);
  ctx.arc(89.2, 67.4, 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `${th.colorB}CC`;
  ctx.beginPath();
  ctx.ellipse(65.5, 71, 3.8, 1.9, 0, 0, Math.PI * 2);
  ctx.ellipse(94.5, 71, 3.8, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#C97A64';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(80, 71.5, 3.4, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // วงแหวนแสงสีทองเรืองรองเหนือศีรษะ
  ctx.strokeStyle = th.halo;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(80, 25, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // มงกุฎดอกไม้ + เม็ดเบอร์รีคริสตัล
  ctx.fillStyle = th.halo;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 45);
  ctx.lineTo(69, 34);
  ctx.lineTo(80, 40);
  ctx.lineTo(91, 34);
  ctx.lineTo(96, 45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = th.colorA;
  ctx.beginPath();
  ctx.arc(80, 41, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // คทาคริสตัลนางฟ้าเปล่งประกาย
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(95, 91);
  ctx.lineTo(132, 62);
  ctx.stroke();

  ctx.fillStyle = th.halo;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? 13 : 4.5;
    const a = (i * Math.PI) / 4;
    const px = 134 + Math.cos(a) * r;
    const py = 60 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  chibiFairyBodyCache.set(suit, c);
  return c;
}

/**
 * วาดนางฟ้าพร้อมปีกผีเสื้อโปร่งแสงประกายรุ้ง (Iridescent Shimmer + Luminous Veins)
 */
function drawWingedChibiFairy(ctx, x, y, size, suit, alpha, facingRight, tiltRad, tSec) {
  if (alpha <= 0.01 || size <= 2) return;
  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const bodySprite = getChibiFairyBodySprite(suit);

  const flap = 0.56 + 0.44 * Math.sin(tSec * 24);
  const shimmer = 0.5 + 0.5 * Math.sin(tSec * 9);
  const wingW = size * 0.58 * flap;
  const wingH = size * 0.52;

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);
  if (tiltRad !== 0) ctx.rotate(facingRight ? tiltRad : -tiltRad);

  const wingGrad = ctx.createLinearGradient(-wingW, -wingH * 0.6, wingW, wingH * 0.6);
  wingGrad.addColorStop(0, th.wingTop);
  wingGrad.addColorStop(0.45, shimmer > 0.5 ? th.wingIridescent : th.wingMid);
  wingGrad.addColorStop(1, th.wingBot);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineWidth = Math.max(1.3, size * 0.018);

    // ปีกบนโค้งอ่อนช้อย
    ctx.beginPath();
    ctx.moveTo(size * 0.04, size * 0.01);
    ctx.bezierCurveTo(
      wingW * 0.52, -wingH * 0.96,
      wingW * 1.24, -wingH * 0.62,
      wingW * 1.02, -wingH * 0.02
    );
    ctx.bezierCurveTo(
      wingW * 0.82, wingH * 0.28,
      wingW * 0.32, wingH * 0.16,
      size * 0.04, size * 0.06
    );
    ctx.closePath();
    ctx.globalAlpha = clamp01(alpha * 0.88);
    ctx.fill();
    ctx.stroke();

    // เส้นลายแสงด้านในปีกบน
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = Math.max(0.9, size * 0.01);
    ctx.beginPath();
    ctx.moveTo(size * 0.08, size * 0.02);
    ctx.quadraticCurveTo(wingW * 0.55, -wingH * 0.42, wingW * 0.88, -wingH * 0.28);
    ctx.stroke();

    // ปีกล่างเรียวสวย
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(1.1, size * 0.015);
    ctx.beginPath();
    ctx.moveTo(size * 0.04, size * 0.07);
    ctx.bezierCurveTo(
      wingW * 0.74, wingH * 0.16,
      wingW * 0.94, wingH * 0.72,
      wingW * 0.46, wingH * 0.82
    );
    ctx.bezierCurveTo(
      wingW * 0.14, wingH * 0.82,
      size * 0.05, wingH * 0.36,
      size * 0.04, size * 0.12
    );
    ctx.closePath();
    ctx.globalAlpha = clamp01(alpha * 0.8);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.globalAlpha = clamp01(alpha);
  ctx.drawImage(bodySprite, -size / 2, -size / 2, size, size);
  ctx.restore();
}

function getFairyCardSprite(suit = 'hearts') {
  const hit = fairyCardSpriteCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const w = 140;
  const h = 200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.45, th.wingTop);
  bg.addColorStop(0.8, th.wingMid);
  bg.addColorStop(1, th.colorB);

  traceRoundedRect(ctx, 6, 6, w - 12, h - 12, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 14, 14, w - 28, h - 28, 12);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = th.halo;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.arc(w / 2, 92, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = th.colorA;
  ctx.stroke();

  drawWingedChibiFairy(ctx, w / 2, 92, 86, suit, 1, true, 0, 0.05);

  traceRoundedRect(ctx, 28, 20, w - 56, 22, 11);
  ctx.fillStyle = th.colorA;
  ctx.fill();
  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ FAIRY ✦', w / 2, 31.5);

  traceRoundedRect(ctx, 18, 152, w - 36, 26, 12);
  ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
  ctx.fill();
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = th.accentDark;
  ctx.font = '800 11.5px sans-serif';
  ctx.fillText(`นางฟ้า${th.label}`, w / 2, 165.5);

  fairyCardSpriteCache.set(suit, c);
  return c;
}

function getChoiceMiniCardSprite(suit = 'hearts') {
  const hit = choiceMiniCardCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const w = 52;
  const h = 74;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(0.55, th.wingTop);
  bg.addColorStop(1, th.colorB);

  traceRoundedRect(ctx, 3, 3, w - 6, h - 6, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 8, 8, w - 16, h - 16, 7);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = th.colorA;
  ctx.stroke();

  ctx.fillStyle = th.colorA;
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', w / 2, h / 2);

  choiceMiniCardCache.set(suit, c);
  return c;
}

export function createBerryFairyEffect({
  suit = 'hearts',
  casterSeatIndex = -1,
  mySeatIndex = -1,
  isMobile = false
} = {}) {
  const theme = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const casterIsMe = casterSeatIndex === mySeatIndex;

  const dustCount = isMobile ? 28 : 48;
  const trailParticles = Array.from({ length: dustCount }, (_, i) => ({
    lag: 0.015 + (i / dustCount) * 0.24,
    spreadX: (Math.random() - 0.5) * 46,
    spreadY: (Math.random() - 0.5) * 36,
    size: 3.5 + (i % 4) * 2.3,
    isBerry: i % 6 === 0,
    isStar: i % 2 === 0,
    color:
      i % 4 === 0
        ? '#FFFFFF'
        : i % 4 === 1
          ? theme.halo
          : i % 4 === 2
            ? theme.wingIridescent
            : theme.colorB
  }));

  const dissolveMotes = Array.from({ length: isMobile ? 16 : 26 }, (_, i) => ({
    ang: (i / (isMobile ? 16 : 26)) * Math.PI * 2,
    speed: (isMobile ? 28 : 44) + Math.random() * 44,
    rise: 28 + Math.random() * 52,
    size: 4 + Math.random() * 5,
    color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.halo : theme.colorB
  }));

  return {
    kind: 'berry_fairy',
    startTime: performance.now(),
    duration: 3450,
    suit,
    theme,
    casterIsMe,
    trailParticles,
    dissolveMotes,
    isMobile
  };
}

/**
 * วิถีบินนางฟ้าโซนบนของโต๊ะ (ไม่บังหน้าต่างเลือกพร Liquid Glass ด้านล่าง)
 */
function sampleFairyGracefulPos(elapsed, cardOriginPos, isMobile) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const stageTopY = Math.max(92, vh * (isMobile ? 0.22 : 0.24));

  // เฟส 1 (440 - 1020ms): พุ่งออกจากการ์ดนางฟ้า โค้งขึ้นโซนบนอย่างอ่อนช้อย
  if (elapsed < 1020) {
    const p = easeOutCubic((elapsed - 440) / 580);
    const ctrlX = cardOriginPos.x - (isMobile ? 86 : 146);
    const ctrlY = cardOriginPos.y - (isMobile ? 74 : 108);
    const endX = vw * 0.5;
    const endY = stageTopY;
    return {
      x: quadBezier(cardOriginPos.x, ctrlX, endX, p),
      y: quadBezier(cardOriginPos.y, ctrlY, endY, p),
      scale: 0.48 + p * 0.72
    };
  }

  // เฟส 2 (1020 - 2700ms): ลอยร่ายรำเป็นเลข 8 นุ่มนวลอยู่โซนบน เหนือหน้าต่างเลือกพร
  if (elapsed < 2700) {
    const tSec = (elapsed - 1020) / 1000;
    const ampX = isMobile ? 64 : 112;
    const ampY = isMobile ? 18 : 26;
    const x = vw * 0.5 + Math.sin(tSec * 2.3) * ampX;
    const y = stageTopY + Math.sin(tSec * 4.6) * ampY;
    return {
      x,
      y,
      scale: 1.2 + Math.sin(tSec * 3.2) * 0.08
    };
  }

  // เฟส 3 (2700 - 3450ms): หมุนตัวลอยขึ้นช้าๆ แล้วสลายเป็นละอองแสงสีทอง
  const p = easeInOutCubic((elapsed - 2700) / 750);
  const lastSec = (2700 - 1020) / 1000;
  const startX = vw * 0.5 + Math.sin(lastSec * 2.3) * (isMobile ? 64 : 112);
  const startY = stageTopY + Math.sin(lastSec * 4.6) * (isMobile ? 18 : 26);
  return {
    x: startX + Math.sin(p * Math.PI * 2) * 20,
    y: startY - p * (isMobile ? 54 : 84),
    scale: Math.max(0.35, 1.2 - p * 0.45)
  };
}

export function renderBerryFairyEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const safeElapsed = Math.max(0, elapsed);
  const { suit, theme, trailParticles, dissolveMotes, isMobile } = fx;
  const tSec = safeElapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.48,
    window.innerHeight * 0.44,
    now
  );

  const cardShowX = window.innerWidth * 0.5;
  const cardShowY = Math.max(104, deckPos.y - (isMobile ? 56 : 74));
  const cardOriginPos = { x: cardShowX, y: cardShowY };

  // =========================================================================
  // 1) การ์ดนางฟ้าเด้งพลิกขึ้นจากกองจั่วพร้อมวงเวทสีทองพาสเทล (0 - 900ms)
  // =========================================================================
  if (safeElapsed <= 920) {
    const liftP = Math.max(0.01, easeOutBack(safeElapsed / 340));
    const clampedLift = Math.max(0.01, Math.min(1, liftP));
    const cardFade = safeElapsed > 620 ? clamp01(1 - (safeElapsed - 620) / 280) : 1;

    const cx = deckPos.x + (cardShowX - deckPos.x) * clampedLift;
    const cy = deckPos.y + (cardShowY - deckPos.y) * clampedLift;
    const flipX =
      safeElapsed < 220
        ? Math.max(0.16, Math.abs(Math.cos(((220 - safeElapsed) / 220) * Math.PI * 0.5)))
        : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(frontCtx, cx, cy, (isMobile ? 118 : 162) * clampedLift, theme.halo, cardFade * 0.88, '#FFFFFF');

    const rx = Math.max(0.01, (isMobile ? 56 : 82) * clampedLift);
    const ry = Math.max(0.01, (isMobile ? 22 : 34) * clampedLift);
    frontCtx.strokeStyle = theme.halo;
    frontCtx.lineWidth = 2.8;
    frontCtx.globalAlpha = cardFade * 0.92;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = theme.wingIridescent;
    frontCtx.lineWidth = 1.6;
    frontCtx.globalAlpha = cardFade * 0.72;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, Math.max(0.01, rx * 1.24), Math.max(0.01, ry * 1.24), 0, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.restore();

    if (cardFade > 0.02) {
      const cardSprite = getFairyCardSprite(suit);
      const cw = (isMobile ? 96 : 128) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      const ch = (isMobile ? 138 : 182) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      frontCtx.save();
      frontCtx.globalAlpha = cardFade;
      frontCtx.translate(cx, cy);
      frontCtx.scale(flipX, 1);
      frontCtx.rotate(Math.sin(tSec * 5) * 0.04);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }

    if (safeElapsed >= 420 && safeElapsed <= 840) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(frontCtx, cx, cy, (safeElapsed - 420) / 420, 154, theme.wingIridescent, theme.halo);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) การ์ดพรเรืองแสงคว่ำหน้า 2 ใบลอยคู่ซ้าย-ขวาเคียงข้างนางฟ้า (780 - 2450ms)
  // =========================================================================
  if (safeElapsed >= 780 && safeElapsed <= 2480) {
    const local = safeElapsed - 780;
    const appearP = Math.max(0.01, easeOutBack(local / 420));
    const fadeOut = local > 1300 ? clamp01(1 - (local - 1300) / 380) : 1;
    const miniCard = getChoiceMiniCardSprite(suit);
    const mw = (isMobile ? 38 : 48) * Math.min(1.04, appearP);
    const mh = (isMobile ? 54 : 68) * Math.min(1.04, appearP);
    const spreadX = (isMobile ? 76 : 112) * Math.min(1, appearP);
    const baseY = Math.max(108, window.innerHeight * (isMobile ? 0.27 : 0.29)) + Math.sin(tSec * 4.5) * 6;

    for (const side of [-1, 1]) {
      const px = window.innerWidth * 0.5 + side * spreadX;
      const py = baseY + side * Math.cos(tSec * 3.8) * 5;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, px, py, isMobile ? 32 : 44, theme.wingIridescent, fadeOut * 0.68, '#FFFFFF');
      frontCtx.restore();

      frontCtx.save();
      frontCtx.globalAlpha = fadeOut * 0.94;
      frontCtx.translate(px, py);
      frontCtx.rotate(side * 0.14);
      frontCtx.drawImage(miniCard, -mw / 2, -mh / 2, mw, mh);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 3) นางฟ้าจิ๋วปีกประกายรุ้งบินร่ายรำโซนบน -> สลายเป็นละอองแสงสีทอง (440 - 3450ms)
  // =========================================================================
  if (safeElapsed >= 440 && safeElapsed <= 3450) {
    const cur = sampleFairyGracefulPos(safeElapsed, cardOriginPos, isMobile);
    const prev = sampleFairyGracefulPos(Math.max(440, safeElapsed - 36), cardOriginPos, isMobile);

    const vx = cur.x - prev.x;
    const vy = cur.y - prev.y;
    const facingRight = vx >= -0.25;
    const tiltRad = Math.max(-0.26, Math.min(0.26, vy * 0.018));

    const fadeIn = clamp01((safeElapsed - 440) / 180);
    const fadeOut = safeElapsed > 2860 ? clamp01(1 - (safeElapsed - 2860) / 560) : 1;
    const fairyAlpha = fadeIn * fadeOut;

    // ละอองดาวโบเก้ + กลีบเบอร์รีฟุ้งละมุน
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = safeElapsed - tp.lag * 1000;
      if (sampleT < 440) continue;
      const pPos = sampleFairyGracefulPos(sampleT, cardOriginPos, isMobile);
      const px = pPos.x + tp.spreadX * Math.sin(tSec * 3.8 + tp.lag * 26);
      const py = pPos.y + tp.spreadY * Math.cos(tSec * 3.2 + tp.lag * 22);
      const fade = Math.max(0, (1 - tp.lag / 0.25) * fairyAlpha);

      if (tp.isBerry) {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 11 : 14) * fade + 4, suit, fade * 0.85, tSec * 4.5);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else if (tp.isStar) {
        drawStarSprite(frontCtx, px, py, tp.size * 2.1, tp.color, fade * 0.92, tSec * 5.5);
      } else {
        drawGlowSprite(frontCtx, px, py, tp.size * 2.6, tp.color, fade * 0.72);
      }
    }

    // แสงออร่าพาสเทล 2 ชั้นรอบตัวนางฟ้า
    drawGlowSprite(frontCtx, cur.x, cur.y, (isMobile ? 82 : 114) * cur.scale, theme.halo, fairyAlpha * 0.62, '#FFFFFF');
    drawGlowSprite(frontCtx, cur.x, cur.y, (isMobile ? 54 : 78) * cur.scale, theme.wingIridescent, fairyAlpha * 0.45);
    frontCtx.restore();

    const drawSize = (isMobile ? 104 : 138) * cur.scale;
    drawWingedChibiFairy(frontCtx, cur.x, cur.y, drawSize, suit, fairyAlpha, facingRight, tiltRad, tSec);

    // ละอองแสงสีทองฟุ้งสลายตอนท้ายอย่างอ่อนโยน (2820 - 3450ms)
    if (safeElapsed >= 2820) {
      const dp = clamp01((safeElapsed - 2820) / 620);
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      for (const m of dissolveMotes) {
        const mx = cur.x + Math.cos(m.ang) * easeOutCubic(dp) * m.speed;
        const my = cur.y + Math.sin(m.ang) * easeOutCubic(dp) * (m.speed * 0.6) - dp * m.rise;
        const ma = Math.max(0, Math.sin(dp * Math.PI) * 0.95);
        drawStarSprite(frontCtx, mx, my, m.size * 1.9, m.color, ma, m.ang + tSec * 5);
      }
      frontCtx.restore();
    }
  }
}
