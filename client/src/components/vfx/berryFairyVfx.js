import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const FAIRY_VFX_THEMES = {
  hearts: {
    label: 'สตรอว์เบอร์รี',
    colorA: '#F43F5E',
    colorB: '#FDA4AF',
    wingA: '#FFF1F2',
    wingB: '#FB7185',
    dressTop: '#FDA4AF',
    dressBot: '#BE123C',
    hair: '#FFF1F2',
    halo: '#FEF08A'
  },
  clubs: {
    label: 'บลูเบอร์รี',
    colorA: '#0EA5E9',
    colorB: '#7DD3FC',
    wingA: '#F0F9FF',
    wingB: '#38BDF8',
    dressTop: '#7DD3FC',
    dressBot: '#0369A1',
    hair: '#F0F9FF',
    halo: '#E0F2FE'
  },
  diamonds: {
    label: 'ราสป์เบอร์รี',
    colorA: '#EC4899',
    colorB: '#F9A8D4',
    wingA: '#FDF2F8',
    wingB: '#F472B6',
    dressTop: '#F9A8D4',
    dressBot: '#9D174D',
    hair: '#FDF2F8',
    halo: '#FDE68A'
  },
  spades: {
    label: 'แบล็กเบอร์รี',
    colorA: '#8B5CF6',
    colorB: '#DDD6FE',
    wingA: '#FAF5FF',
    wingB: '#C084FC',
    dressTop: '#D8B4FE',
    dressBot: '#4C1D95',
    hair: '#FAF5FF',
    halo: '#E9D5FF'
  }
};

const chibiFairyBodyCache = new Map();
const fairyCardSpriteCache = new Map();
const blessingMiniCardCache = new Map();

function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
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

/**
 * Pre-bake ตัวนางฟ้าจิ๋ว (ไม่รวมปีก เพื่อให้วาดปีกกระพือแบบเรียลไทม์ 60 FPS ได้)
 */
function getChibiFairyBodySprite(suit = 'hearts') {
  const hit = chibiFairyBodyCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // ออร่าอุ่นรอบตัว
  const halo = ctx.createRadialGradient(64, 62, 10, 64, 62, 50);
  halo.addColorStop(0, `${th.colorB}88`);
  halo.addColorStop(0.65, `${th.colorA}24`);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(64, 62, 50, 0, Math.PI * 2);
  ctx.fill();

  // ชุดกระโปรงกลีบดอกไม้พลิ้ว
  const dressGrad = ctx.createLinearGradient(50, 58, 78, 94);
  dressGrad.addColorStop(0, th.dressTop);
  dressGrad.addColorStop(1, th.dressBot);
  ctx.fillStyle = dressGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 62);
  ctx.lineTo(74, 62);
  ctx.lineTo(84, 88);
  ctx.quadraticCurveTo(74, 82, 65, 91);
  ctx.quadraticCurveTo(56, 82, 46, 88);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // รองเท้าบัลเลต์น้อย
  ctx.fillStyle = th.colorA;
  ctx.beginPath();
  ctx.ellipse(58, 94, 4.2, 2.8, 0.3, 0, Math.PI * 2);
  ctx.ellipse(72, 93, 4.2, 2.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // ผมยาวปลิวด้านหลัง
  ctx.fillStyle = th.hair;
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(56, 36);
  ctx.quadraticCurveTo(36, 44, 38, 66);
  ctx.quadraticCurveTo(56, 70, 72, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ใบหน้าจิ๋ว (หันขวาเล็กน้อย)
  ctx.fillStyle = '#FFF3EB';
  ctx.strokeStyle = '#E8C6B0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(67, 48, 15.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผมหน้าม้า
  ctx.fillStyle = th.hair;
  ctx.beginPath();
  ctx.arc(67, 44, 15.6, Math.PI * 1.05, Math.PI * 1.98);
  ctx.lineTo(73, 45);
  ctx.lineTo(65, 42);
  ctx.lineTo(57, 47);
  ctx.closePath();
  ctx.fill();

  // ตาเป็นประกาย + แก้มชมพู + รอยยิ้มอ่อนโยน
  ctx.fillStyle = th.dressBot;
  ctx.beginPath();
  ctx.arc(64.5, 50, 2.6, 0, Math.PI * 2);
  ctx.arc(75, 50, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(65.3, 49.1, 1.05, 0, Math.PI * 2);
  ctx.arc(75.8, 49.1, 1.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `${th.colorB}D0`;
  ctx.beginPath();
  ctx.ellipse(60, 53.5, 3, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(78.5, 53.5, 3, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#C27860';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(70, 54, 2.6, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // มงกุฎทอง + ลูกเบอร์รีประจำองค์
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(54, 33);
  ctx.quadraticCurveTo(67, 25, 80, 33);
  ctx.stroke();

  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(67, 28.5, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 23.2);
  ctx.quadraticCurveTo(67, 20, 70, 23.2);
  ctx.stroke();

  // คทานางฟ้าปลายดาวสี่แฉกสีทอง
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(76, 68);
  ctx.lineTo(104, 50);
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const sx = 106;
  const sy = 48;
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? 11 : 3.8;
    const a = (i * Math.PI) / 4;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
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
 * วาดนางฟ้าจิ๋วพร้อมปีกผีเสื้อเรืองแสงกระพือเรียลไทม์
 */
function drawWingedChibiFairy(ctx, x, y, size, suit, alpha, facingRight, tiltRad, flutterPhase) {
  if (alpha <= 0.01 || size <= 2) return;
  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const bodySprite = getChibiFairyBodySprite(suit);
  const flap = Math.sin(flutterPhase);
  const scaleFactor = size / 128;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);
  if (tiltRad !== 0) ctx.rotate(facingRight ? tiltRad : -tiltRad);

  // วาดปีกโปร่งแสง 2 คู่ด้านหลัง (กระพือด้วย flap)
  ctx.save();
  ctx.scale(scaleFactor, scaleFactor);
  ctx.translate(-8, -4);

  const wingGrad = ctx.createLinearGradient(-44, -36, 4, 24);
  wingGrad.addColorStop(0, th.wingA);
  wingGrad.addColorStop(1, th.wingB);

  // ปีกหลัง (ขยับเร็วเล็กน้อย)
  ctx.save();
  ctx.rotate(-0.22 + flap * 0.28);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-18, -36, -54, -28, -44, -2);
  ctx.bezierCurveTo(-38, 12, -16, 12, 0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ปีกหน้า (สเกลแกน Y ตามจังหวะกระพือ)
  ctx.save();
  ctx.rotate(-0.08 - flap * 0.34);
  ctx.scale(1, 0.84 + Math.abs(flap) * 0.24);
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.bezierCurveTo(-22, -40, -60, -18, -42, 8);
  ctx.bezierCurveTo(-30, 22, -10, 18, 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ปีกล่างเล็ก
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-24, 10, -34, 32, -18, 36);
  ctx.bezierCurveTo(-6, 38, 2, 24, 2, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // วาดตัวนางฟ้าจิ๋วทับบนปีก
  ctx.drawImage(bodySprite, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/**
 * Pre-bake การ์ดนางฟ้าเบอร์รีเต็มใบ (140x200)
 */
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
  bg.addColorStop(0.5, th.wingA);
  bg.addColorStop(1, th.colorB);

  traceRoundedRect(ctx, 6, 6, w - 12, h - 12, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 14, 14, w - 28, h - 28, 12);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = th.colorA;
  ctx.stroke();

  // วงแหวนแสงกลางการ์ด
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(w / 2, 92, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#FDE047';
  ctx.stroke();

  // วาดนางฟ้าจิ๋วพร้อมปีกบนหน้าการ์ด
  drawWingedChibiFairy(ctx, w / 2 + 4, 92, 82, suit, 1, true, 0, 0.5);

  // ป้ายหัวการ์ด ✦ FAIRY ✦
  traceRoundedRect(ctx, 26, 20, w - 52, 22, 11);
  ctx.fillStyle = th.colorA;
  ctx.fill();
  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ FAIRY ✦', w / 2, 31.5);

  // ป้ายชื่อด้านล่างการ์ด
  traceRoundedRect(ctx, 18, 152, w - 36, 26, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = th.dressBot;
  ctx.font = '800 12px sans-serif';
  ctx.fillText(`นางฟ้า${th.label}`, w / 2, 165.5);

  fairyCardSpriteCache.set(suit, c);
  return c;
}

/**
 * Pre-bake การ์ดพรคว่ำหน้า 2 ใบสำหรับกางลอยรอบตัวนางฟ้า
 */
function getBlessingMiniCardSprite(suit = 'hearts') {
  const hit = blessingMiniCardCache.get(suit);
  if (hit) return hit;

  const th = FAIRY_VFX_THEMES[suit] || FAIRY_VFX_THEMES.hearts;
  const w = 64;
  const h = 92;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.55, th.colorB);
  bg.addColorStop(1, th.colorA);

  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 9, 9, w - 18, h - 18, 7);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#FEF08A';
  ctx.stroke();

  // ดาว 4 แฉกกลางหลังการ์ดพร
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  const cx = w / 2;
  const cy = h / 2;
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? 15 : 5;
    const a = (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  blessingMiniCardCache.set(suit, c);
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
  const casterSelector = casterIsMe
    ? '[data-vfx-anchor="hand"]'
    : `[data-seat-orbit="${casterSeatIndex}"]`;
  const casterFallbackY = casterIsMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25;

  const trailCount = isMobile ? 20 : 34;
  const trailParticles = Array.from({ length: trailCount }, (_, i) => ({
    lag: 0.016 + (i / trailCount) * 0.17,
    spreadX: (Math.random() - 0.5) * 38,
    spreadY: (Math.random() - 0.5) * 32,
    size: 4 + (i % 4) * 2.4,
    isBerry: i % 5 === 0,
    isStar: i % 3 === 0,
    color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.halo : theme.colorB
  }));

  return {
    kind: 'berry_fairy',
    startTime: performance.now(),
    duration: 2560,
    suit,
    theme,
    casterIsMe,
    casterSelector,
    casterFallbackY,
    trailParticles,
    isMobile
  };
}

function sampleFairyFlightPos(elapsed, cardOriginPos, casterPos, banishPos, isMobile) {
  const hoverY = Math.max(window.innerHeight * 0.2, cardOriginPos.y - (isMobile ? 48 : 66));

  // เฟส 1: กระพือปีกพุ่งขึ้นเป็นโค้งนุ่มนวลจากหน้าการ์ด (460 - 880ms)
  if (elapsed < 880) {
    const p = easeOutCubic(Math.max(0, (elapsed - 460) / 420));
    const ctrlX = cardOriginPos.x - (isMobile ? 68 : 112);
    const ctrlY = cardOriginPos.y - (isMobile ? 68 : 96);
    const endX = cardOriginPos.x - (isMobile ? 64 : 118);
    const endY = hoverY;
    return {
      x: quadBezier(cardOriginPos.x, ctrlX, endX, p),
      y: quadBezier(cardOriginPos.y, ctrlY, endY, p),
      scale: 0.44 + p * 0.68
    };
  }

  // เฟส 2: บินวนโปรยละอองแสงเข้าหาผู้จั่วเพื่อเสกการ์ดพร 2 ใบ (880 - 1800ms)
  if (elapsed < 1800) {
    const p = easeInOutCubic((elapsed - 880) / 920);
    const startX = cardOriginPos.x - (isMobile ? 64 : 118);
    const startY = hoverY;
    const ctrlX = (startX + casterPos.x) * 0.5 + (isMobile ? 86 : 150);
    const ctrlY = Math.min(window.innerHeight * 0.6, (startY + casterPos.y) * 0.5);
    const endX = casterPos.x;
    const endY = casterPos.y - (isMobile ? 82 : 108);
    const waveY = Math.sin(p * Math.PI * 3.5) * 14;
    return {
      x: quadBezier(startX, ctrlX, endX, p),
      y: quadBezier(startY, ctrlY, endY, p) + waveY,
      scale: 1.12 + Math.sin(p * Math.PI) * 0.14
    };
  }

  // เฟส 3: โบกคทาแล้วบินโค้งไปลงแท่น Banish ข้างกระดาน (1800 - 2500ms)
  const p = easeInOutCubic(Math.min(1, (elapsed - 1800) / 700));
  const startX = casterPos.x;
  const startY = casterPos.y - (isMobile ? 82 : 108);
  const ctrlX = (startX + banishPos.x) * 0.5 + (isMobile ? 35 : 65);
  const ctrlY = Math.min(startY, banishPos.y) - (isMobile ? 74 : 108);
  return {
    x: quadBezier(startX, ctrlX, banishPos.x, p),
    y: quadBezier(startY, ctrlY, banishPos.y, p),
    scale: Math.max(0.3, 1.08 - p * 0.72)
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
  const { suit, theme, casterSelector, casterFallbackY, trailParticles, isMobile } = fx;
  const tSec = elapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.45,
    window.innerHeight * 0.44,
    now
  );
  const casterPos = resolveAnchor(casterSelector, window.innerWidth * 0.5, casterFallbackY, now);
  const banishPos = resolveAnchor(
    '[data-vfx-anchor="banished-fairies"]',
    window.innerWidth - (isMobile ? 28 : 44),
    window.innerHeight * 0.44,
    now
  );

  const cardShowX = window.innerWidth * 0.5;
  const cardShowY = Math.max(window.innerHeight * 0.3, deckPos.y - (isMobile ? 64 : 84));
  const cardOriginPos = { x: cardShowX, y: cardShowY };

  // =========================================================================
  // 1) การ์ดนางฟ้าเด้งพลิกจากกองจั่วกลางโต๊ะพร้อมวงแหวนพร (0 - 900ms)
  // =========================================================================
  if (elapsed <= 920) {
    const safeElapsed = Math.max(0, elapsed);
    const liftP = Math.max(0.01, easeOutBack(Math.max(0, Math.min(1, safeElapsed / 360))));
    const cardFade = elapsed > 620 ? Math.max(0, 1 - (elapsed - 620) / 280) : 1;
    const cx = deckPos.x + (cardShowX - deckPos.x) * Math.max(0.01, Math.max(0.01, Math.min(1, liftP)));
    const cy = deckPos.y + (cardShowY - deckPos.y) * Math.max(0.01, Math.max(0.01, Math.min(1, liftP)));
    const flipX =
      elapsed < 240
        ? Math.max(0.18, Math.abs(Math.cos(((240 - elapsed) / 240) * Math.PI * 0.5)))
        : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(
      frontCtx,
      cx,
      cy,
      (isMobile ? 105 : 148) * Math.max(0.01, Math.max(0.01, Math.min(1, liftP))),
      theme.colorB,
      cardFade * 0.88,
      '#FFFFFF'
    );

    frontCtx.strokeStyle = theme.halo;
    frontCtx.lineWidth = 3;
    frontCtx.globalAlpha = cardFade * 0.92;
    frontCtx.beginPath();
    frontCtx.ellipse(
      deckPos.x,
      deckPos.y,
      (isMobile ? 52 : 74) * Math.max(0.01, Math.max(0.01, Math.min(1, liftP))),
      (isMobile ? 22 : 30) * Math.max(0.01, Math.max(0.01, Math.min(1, liftP))),
      0,
      0,
      Math.PI * 2
    );
    frontCtx.stroke();
    frontCtx.restore();

    if (cardFade > 0.02) {
      const cardSprite = getFairyCardSprite(suit);
      const cw = (isMobile ? 96 : 128) * Math.min(1.06, 0.55 + liftP * 0.5);
      const ch = (isMobile ? 138 : 182) * Math.min(1.06, 0.55 + liftP * 0.5);
      frontCtx.save();
      frontCtx.globalAlpha = cardFade;
      frontCtx.translate(cx, cy);
      frontCtx.scale(flipX, 1);
      frontCtx.rotate(Math.sin(tSec * 6) * 0.05);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }

    if (elapsed >= 440 && elapsed <= 820) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(frontCtx, cx, cy, (elapsed - 440) / 380, 140, theme.colorB, '#FEF08A');
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) การ์ดพรคว่ำหน้า 2 ใบลอยกางออกเหนือมือผู้จั่ว (860 - 2080ms)
  // =========================================================================
  if (elapsed >= 860 && elapsed <= 2120) {
    const local = elapsed - 860;
    const fanP = easeOutBack(Math.min(1, local / 420));
    const fadeOut = local > 960 ? Math.max(0, 1 - (local - 960) / 300) : 1;
    const miniSprite = getBlessingMiniCardSprite(suit);
    const mw = isMobile ? 46 : 58;
    const mh = isMobile ? 66 : 84;
    const spread = (isMobile ? 42 : 58) * Math.min(1.05, fanP);

    for (const side of [-1, 1]) {
      const targetX = casterPos.x + side * spread;
      const targetY =
        casterPos.y - (isMobile ? 64 : 84) + Math.sin(tSec * 5 + side) * 5;
      const startX = deckPos.x;
      const startY = deckPos.y;
      const travelP = easeOutCubic(Math.min(1, local / 380));
      const x = startX + (targetX - startX) * travelP;
      const y = startY + (targetY - startY) * travelP;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, isMobile ? 36 : 48, theme.colorB, fadeOut * 0.72, '#FFFFFF');
      frontCtx.restore();

      frontCtx.save();
      frontCtx.globalAlpha = fadeOut;
      frontCtx.translate(x, y);
      frontCtx.rotate(side * 0.16 * travelP);
      frontCtx.drawImage(miniSprite, -mw / 2, -mh / 2, mw, mh);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 3) นางฟ้าจิ๋วมีปีกกระพือบินโปรยละอองแสง -> เสกพร -> ลงแท่น Banish
  // =========================================================================
  if (elapsed >= 460 && elapsed <= 2540) {
    const cur = sampleFairyFlightPos(elapsed, cardOriginPos, casterPos, banishPos, isMobile);
    const prev = sampleFairyFlightPos(
      Math.max(460, elapsed - 36),
      cardOriginPos,
      casterPos,
      banishPos,
      isMobile
    );

    const vx = cur.x - prev.x;
    const vy = cur.y - prev.y;
    const facingRight = vx >= -0.25;
    const tiltRad = Math.max(-0.36, Math.min(0.36, vy * 0.02));

    const fadeIn = Math.min(1, (elapsed - 460) / 140);
    const fadeOut = elapsed > 2320 ? Math.max(0, 1 - (elapsed - 2320) / 220) : 1;
    const fairyAlpha = fadeIn * fadeOut;

    // ละอองนางฟ้า (Pixie Dust + ดาว + ลูกเบอร์รี)
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = elapsed - tp.lag * 1000;
      if (sampleT < 460) continue;
      const pPos = sampleFairyFlightPos(sampleT, cardOriginPos, casterPos, banishPos, isMobile);
      const px = pPos.x + tp.spreadX * Math.sin(tSec * 4.5 + tp.lag * 28);
      const py = pPos.y + tp.spreadY * Math.cos(tSec * 3.8 + tp.lag * 24);
      const fade = Math.max(0, (1 - tp.lag / 0.19) * fairyAlpha);

      if (tp.isBerry) {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 12 : 15) * fade + 4, suit, fade * 0.88, tSec * 5);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else if (tp.isStar) {
        drawStarSprite(frontCtx, px, py, tp.size * 2.2, '#FFFBEB', fade * 0.92, tSec * 4 + tp.lag * 20);
      } else {
        drawGlowSprite(frontCtx, px, py, tp.size * 2.2, tp.color, fade * 0.86);
      }
    }

    drawGlowSprite(
      frontCtx,
      cur.x,
      cur.y,
      (isMobile ? 64 : 88) * cur.scale,
      theme.colorB,
      fairyAlpha * 0.7,
      '#FFFFFF'
    );
    frontCtx.restore();

    const drawSize = (isMobile ? 98 : 130) * cur.scale;
    drawWingedChibiFairy(
      frontCtx,
      cur.x,
      cur.y,
      drawSize,
      suit,
      fairyAlpha,
      facingRight,
      tiltRad,
      tSec * 30
    );

    if (elapsed >= 2240) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(
        frontCtx,
        banishPos.x,
        banishPos.y,
        (elapsed - 2240) / 300,
        96,
        theme.colorA,
        theme.halo
      );
      frontCtx.restore();
    }
  }
}
