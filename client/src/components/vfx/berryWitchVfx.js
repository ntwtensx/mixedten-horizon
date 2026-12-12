import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const WITCH_THEMES = {
  hearts: {
    label: 'สตรอว์เบอร์รี',
    colorA: '#E55362',
    colorB: '#FF9AA8',
    hatDark: '#6B1829',
    hatMid: '#B92B44',
    cloak: '#4E1526',
    hair: '#3E2228',
    gold: '#FFE45E',
    glow: '#FF758F'
  },
  clubs: {
    label: 'บลูเบอร์รี',
    colorA: '#2E7CC8',
    colorB: '#7FD1FF',
    hatDark: '#163560',
    hatMid: '#2963A8',
    cloak: '#14294A',
    hair: '#1D2B44',
    gold: '#FDE68A',
    glow: '#5AC8FA'
  },
  diamonds: {
    label: 'ราสป์เบอร์รี',
    colorA: '#C94484',
    colorB: '#FF94C6',
    hatDark: '#5B163C',
    hatMid: '#A62D6C',
    cloak: '#441232',
    hair: '#381B30',
    gold: '#FFE8A3',
    glow: '#F472B6'
  },
  spades: {
    label: 'แบล็กเบอร์รี',
    colorA: '#7A54C8',
    colorB: '#C5A6FF',
    hatDark: '#261447',
    hatMid: '#56329B',
    cloak: '#1E1138',
    hair: '#1C152B',
    gold: '#FEF08A',
    glow: '#A855F7'
  }
};

const chibiWitchCache = new Map();
const witchCardCache = new Map();
const spinMiniCardCache = new Map();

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

function getChibiWitchSprite(suit = 'hearts') {
  const hit = chibiWitchCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // ออร่าเวทมนตร์หลังแม่มด
  const aura = ctx.createRadialGradient(80, 78, 12, 80, 78, 68);
  aura.addColorStop(0, `${th.colorB}88`);
  aura.addColorStop(0.55, `${th.colorA}30`);
  aura.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(80, 78, 68, 0, Math.PI * 2);
  ctx.fill();

  // ด้ามไม้กวาด
  ctx.strokeStyle = '#8B5A2B';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 118);
  ctx.lineTo(138, 102);
  ctx.stroke();

  // ปลายฟางไม้กวาด
  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#A16207';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(30, 117);
  ctx.lineTo(8, 106);
  ctx.lineTo(14, 120);
  ctx.lineTo(10, 134);
  ctx.lineTo(34, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // สายรัดไม้กวาดสีเบอร์รี
  ctx.fillStyle = th.colorA;
  ctx.fillRect(28, 111, 7, 14);

  // ผ้าคลุมแม่มดปลิวด้านหลัง
  ctx.fillStyle = th.cloak;
  ctx.strokeStyle = th.colorB;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 72);
  ctx.quadraticCurveTo(42, 86, 36, 108);
  ctx.quadraticCurveTo(66, 114, 96, 106);
  ctx.lineTo(94, 74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ผมยาว
  ctx.fillStyle = th.hair;
  ctx.beginPath();
  ctx.arc(80, 66, 22, 0, Math.PI * 2);
  ctx.fill();

  // ใบหน้าจิ๋ว
  ctx.fillStyle = '#FFF3E8';
  ctx.strokeStyle = '#DFB8A0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(82, 66, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ตาประกาย + ยิ้มซนๆ
  ctx.fillStyle = th.hatDark;
  ctx.beginPath();
  ctx.arc(76, 67, 2.7, 0, Math.PI * 2);
  ctx.arc(88, 67, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(75.2, 66, 1, 0, Math.PI * 2);
  ctx.arc(87.2, 66, 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `${th.colorB}BB`;
  ctx.beginPath();
  ctx.ellipse(71, 71, 3.1, 1.6, 0, 0, Math.PI * 2);
  ctx.ellipse(93, 71, 3.1, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#B86452';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(82, 71, 3.2, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // หมวกแม่มดทรงแหลม
  const hatGrad = ctx.createLinearGradient(54, 14, 112, 58);
  hatGrad.addColorStop(0, th.hatMid);
  hatGrad.addColorStop(1, th.hatDark);
  ctx.fillStyle = hatGrad;
  ctx.strokeStyle = th.colorB;
  ctx.lineWidth = 2;

  // ปีกหมวก
  ctx.beginPath();
  ctx.ellipse(82, 50, 34, 9.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ยอดหมวกโค้ง
  ctx.beginPath();
  ctx.moveTo(60, 49);
  ctx.quadraticCurveTo(68, 22, 92, 12);
  ctx.quadraticCurveTo(96, 32, 104, 49);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // แถบคาดหมวกสีทอง + เม็ดเบอร์รี
  ctx.fillStyle = th.gold;
  ctx.fillRect(64, 43, 35, 5.5);
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(82, 45.5, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // คทาเวทมนตร์ยื่นไปด้านหน้า
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(96, 84);
  ctx.lineTo(136, 56);
  ctx.stroke();

  // ดาว 4 แฉกปลายคทา
  ctx.fillStyle = th.gold;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? 12 : 4.2;
    const a = (i * Math.PI) / 4;
    const px = 138 + Math.cos(a) * r;
    const py = 54 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  chibiWitchCache.set(suit, c);
  return c;
}

function getWitchCardSprite(suit = 'hearts') {
  const hit = witchCardCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const w = 132;
  const h = 188;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, th.hatDark);
  bg.addColorStop(0.55, th.hatMid);
  bg.addColorStop(1, th.cloak);

  traceRoundedRect(ctx, 5, 5, w - 10, h - 10, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = th.gold;
  ctx.stroke();

  traceRoundedRect(ctx, 13, 13, w - 26, h - 26, 12);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = th.colorB;
  ctx.stroke();

  const witchSprite = getChibiWitchSprite(suit);
  ctx.drawImage(witchSprite, w / 2 - 48, 38, 96, 96);

  ctx.fillStyle = th.gold;
  ctx.font = '900 11.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ WITCH ★', w / 2, 27);

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '800 11px sans-serif';
  ctx.fillText(`แม่มด${th.label}`, w / 2, 155);

  witchCardCache.set(suit, c);
  return c;
}

function getSpinMiniCardSprite(suit = 'hearts') {
  const hit = spinMiniCardCache.get(suit);
  if (hit) return hit;

  const th = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const w = 44;
  const h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, th.hatMid);
  bg.addColorStop(1, th.colorA);
  traceRoundedRect(ctx, 2, 2, w - 4, h - 4, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = th.gold;
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', w / 2, h / 2);

  spinMiniCardCache.set(suit, c);
  return c;
}

export function createBerryWitchEffect({
  suit = 'hearts',
  casterSeatIndex = -1,
  mySeatIndex = -1,
  transformedCount = 3,
  transformedCardIds = [],
  isMobile = false,
  liteMode = false
} = {}) {
  const theme = WITCH_THEMES[suit] || WITCH_THEMES.hearts;
  const casterIsMe = casterSeatIndex === mySeatIndex;
  const casterSelector = casterIsMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${casterSeatIndex}"]`;
  const count = Math.max(1, Math.min(5, Number(transformedCount) || transformedCardIds.length || 3));

  // สร้างชุดละอองดาวตามหลังไม้กวาด (ลดอนุภาค 65% ใน Lite Mode)
  const baseTrailCount = isMobile ? 20 : 34;
  const trailCount = liteMode ? Math.max(7, Math.round(baseTrailCount * 0.35)) : baseTrailCount;
  const trailParticles = Array.from({ length: trailCount }, (_, i) => ({
    lag: 0.018 + (i / trailCount) * 0.22,
    spreadX: (Math.random() - 0.5) * 34,
    spreadY: (Math.random() - 0.5) * 28,
    size: 4 + (i % 4) * 2.2,
    isBerry: i % 5 === 0,
    color: i % 2 === 0 ? theme.gold : theme.colorB
  }));

  // เตรียมอนุภาคระเบิด "ปุ้ม!" ล่วงหน้าให้แต่ละใบ (ไล่จากซ้ายไปขวา)
  const baseSeedCount = isMobile ? 9 : 14;
  const seedCount = liteMode ? Math.max(3, Math.round(baseSeedCount * 0.35)) : baseSeedCount;
  const burstSeeds = Array.from({ length: 5 }, () =>
    Array.from({ length: seedCount }, (_, k) => {
      const ang = (k / seedCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      return {
        ang,
        dist: (isMobile ? 34 : 52) + Math.random() * (isMobile ? 28 : 44),
        size: 5 + Math.random() * 5.5,
        isBerry: !liteMode && k % 4 === 0,
        color: k % 3 === 0 ? '#FFFFFF' : k % 2 === 0 ? theme.gold : theme.colorB
      };
    })
  );

  const safeCardIds = Array.isArray(transformedCardIds) ? transformedCardIds.filter(Boolean) : [];
  const cardSelectors = safeCardIds.map((cid) => `[data-card-id="${cid}"]`);

  return {
    kind: 'berry_witch',
    startTime: performance.now(),
    duration: 3850,
    suit,
    theme,
    casterIsMe,
    casterSelector,
    transformedCount: count,
    transformedCardIds: safeCardIds,
    cardSelectors,
    trailParticles,
    burstSeeds,
    isMobile,
    liteMode
  };
}

function sampleWitchPosition(elapsed, deckPos, isMobile) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const hoverX = vw * 0.5;
  const hoverY = Math.max(92, vh * (isMobile ? 0.23 : 0.24));

  // เฟส 1 (360 - 1020ms): พุ่งออกจากการ์ดแม่มด บินโค้งมาประจำกลางบนหน้าจอทุกคน
  if (elapsed < 1020) {
    const p = easeOutCubic((elapsed - 360) / 660);
    const startX = deckPos.x;
    const startY = Math.max(80, deckPos.y - 48);
    const ctrlX = startX - (isMobile ? 110 : 185);
    const ctrlY = hoverY - 36;
    return {
      x: quadBezier(startX, ctrlX, hoverX, p),
      y: quadBezier(startY, ctrlY, hoverY, p),
      scale: 0.45 + p * 0.72,
      facingRight: true,
      tilt: (1 - p) * -0.22
    };
  }

  // เฟส 2 & 3 (1020 - 3100ms): แม่มดลอยเด่นอยู่กลางบนหน้าจอทุกคน ร่ายเวทและยิงแสงระเบิดซ้ายไปขวา
  if (elapsed < 3100) {
    const tSec = (elapsed - 1020) / 1000;
    const swayX = Math.sin(tSec * 2.6) * (isMobile ? 28 : 54);
    const bobY = Math.sin(tSec * 5.2) * 10;
    const castPulse = elapsed >= 2200 ? 0.08 * Math.sin((elapsed - 2200) * 0.025) : 0;
    return {
      x: hoverX + swayX,
      y: hoverY + bobY,
      scale: 1.18 + castPulse,
      facingRight: Math.cos(tSec * 2.6) >= -0.15,
      tilt: Math.sin(tSec * 3.2) * 0.09
    };
  }

  // เฟส 4 (3100 - 3850ms): แม่มดบินโค้งพุ่งจากไปนอกหน้าจอด้านขวาบน
  const p = easeInOutCubic((elapsed - 3100) / 720);
  const startX = hoverX + Math.sin(((3100 - 1020) / 1000) * 2.6) * (isMobile ? 28 : 54);
  const startY = hoverY;
  const ctrlX = vw * 0.78;
  const ctrlY = hoverY - (isMobile ? 55 : 95);
  const endX = vw + 140;
  const endY = Math.max(20, hoverY - (isMobile ? 95 : 150));

  return {
    x: quadBezier(startX, ctrlX, endX, p),
    y: quadBezier(startY, ctrlY, endY, p),
    scale: Math.max(0.4, 1.16 - p * 0.45),
    facingRight: true,
    tilt: -0.24 * p
  };
}

/**
 * หาจุดศูนย์กลางของการ์ดเป้าหมายเรียงจากซ้ายไปขวาจริงบนหน้าจอ (ผ่าน resolveAnchor cache ไม่ query DOM สดทุกเฟรม)
 */
function resolveTargetCardSlots(fx, now, resolveAnchor) {
  const { casterIsMe, casterSelector, cardSelectors, transformedCount, isMobile } = fx;

  if (casterIsMe && Array.isArray(cardSelectors) && cardSelectors.length > 0) {
    const found = [];
    for (const sel of cardSelectors) {
      const pt = resolveAnchor(sel, Number.NaN, Number.NaN, now);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        found.push({ x: pt.x, y: pt.y });
      }
    }
    if (found.length > 0) {
      found.sort((a, b) => a.x - b.x);
      return found;
    }
  }

  const base = resolveAnchor(
    casterSelector,
    window.innerWidth * 0.5,
    casterIsMe ? window.innerHeight * 0.85 : window.innerHeight * 0.36,
    now
  );

  const count = Math.max(1, transformedCount);
  const gap = casterIsMe ? (isMobile ? 54 : 84) : (isMobile ? 34 : 46);
  const startX = base.x - ((count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, idx) => ({
    x: startX + idx * gap,
    y: base.y
  }));
}

export function renderBerryWitchEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const safeElapsed = Math.max(0, elapsed);
  const { suit, theme, casterIsMe, trailParticles, burstSeeds, isMobile, liteMode } = fx;
  const tSec = safeElapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.48,
    window.innerHeight * 0.45,
    now
  );
  const slots = resolveTargetCardSlots(fx, now, resolveAnchor);

  // =========================================================================
  // 1) การ์ดแม่มดเด้งพลิกจากกองจั่ว (0 - 650ms)
  // =========================================================================
  if (safeElapsed <= 680) {
    const liftP = Math.max(0.01, easeOutBack(safeElapsed / 320));
    const clampedLift = Math.max(0.01, Math.min(1, liftP));
    const fade = safeElapsed > 440 ? Math.max(0, 1 - (safeElapsed - 440) / 240) : 1;

    const showX = window.innerWidth * 0.5;
    const showY = Math.max(96, deckPos.y - (isMobile ? 54 : 74));
    const cx = deckPos.x + (showX - deckPos.x) * clampedLift;
    const cy = deckPos.y + (showY - deckPos.y) * clampedLift;
    const flipX =
      safeElapsed < 220
        ? Math.max(0.15, Math.abs(Math.cos(((220 - safeElapsed) / 220) * Math.PI * 0.5)))
        : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(frontCtx, cx, cy, (isMobile ? 96 : 132) * clampedLift, theme.glow, fade * 0.85, theme.gold);

    const rx = Math.max(0.01, (isMobile ? 52 : 76) * clampedLift);
    const ry = Math.max(0.01, (isMobile ? 20 : 30) * clampedLift);
    frontCtx.strokeStyle = theme.gold;
    frontCtx.lineWidth = 2.8;
    frontCtx.globalAlpha = fade * 0.9;
    frontCtx.beginPath();
    frontCtx.ellipse(deckPos.x, deckPos.y, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.restore();

    if (fade > 0.02) {
      const cardSprite = getWitchCardSprite(suit);
      const cw = (isMobile ? 86 : 114) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      const ch = (isMobile ? 124 : 162) * Math.min(1.06, 0.55 + clampedLift * 0.5);
      frontCtx.save();
      frontCtx.globalAlpha = fade;
      frontCtx.translate(cx, cy);
      frontCtx.scale(flipX, 1);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) คำนวณตำแหน่งแม่มด (360 - 3850ms) + เส้นแสงร่ายเวทลงการ์ดเป้าหมาย
  // =========================================================================
  let witchPos = null;
  if (safeElapsed >= 360) {
    witchPos = sampleWitchPosition(safeElapsed, deckPos, isMobile);
  }

  // 2A) เฟส 1 (300 - 1050ms): ออร่าเรืองแสงเตือนที่การ์ดเป้าหมายแต่ละใบ
  if (safeElapsed >= 300 && safeElapsed <= 1100) {
    const p = clamp01((safeElapsed - 300) / 500);
    const pulse = 0.65 + 0.35 * Math.sin(tSec * 14);
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const s of slots) {
      drawGlowSprite(
        frontCtx,
        s.x,
        s.y,
        (isMobile ? 42 : 58) * p * pulse,
        theme.colorB,
        0.55 * p,
        theme.gold
      );
    }
    frontCtx.restore();
  }

  // 2B) เฟส 2 (1000 - 2240ms): แม่มดเสกเวท + ลำแสงร่ายมนตร์ + การ์ดหมุนพลิกสุ่ม
  if (safeElapsed >= 1000 && safeElapsed <= 2280 && witchPos) {
    const spinCard = getSpinMiniCardSprite(suit);
    const fadeIn = clamp01((safeElapsed - 1000) / 180);
    const fadeOut = safeElapsed > 2120 ? clamp01(1 - (safeElapsed - 2120) / 160) : 1;
    const alpha = fadeIn * fadeOut;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    // วงแหวนเวทมนตร์หมุนรอบตัวแม่มด
    const ringR = Math.max(0.01, (isMobile ? 54 : 74) * (0.85 + 0.15 * Math.sin(tSec * 7)));
    frontCtx.strokeStyle = theme.gold;
    frontCtx.lineWidth = 2.2;
    frontCtx.globalAlpha = alpha * 0.78;
    frontCtx.setLineDash([8, 6]);
    frontCtx.beginPath();
    frontCtx.ellipse(witchPos.x, witchPos.y + 8, ringR, Math.max(0.01, ringR * 0.38), tSec * 1.4, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.setLineDash([]);

    // เส้นลำแสงเวทจากปลายคทาแม่มดพุ่งไปยังการ์ดแต่ละใบ
    const wandX = witchPos.x + (witchPos.facingRight ? 36 : -36);
    const wandY = witchPos.y - 12;
    for (let i = 0; i < slots.length; i += 1) {
      const s = slots[i];
      frontCtx.strokeStyle = i % 2 === 0 ? theme.gold : theme.colorB;
      frontCtx.lineWidth = isMobile ? 1.8 : 2.5;
      frontCtx.globalAlpha = alpha * (0.42 + 0.25 * Math.sin(tSec * 16 + i));
      frontCtx.beginPath();
      frontCtx.moveTo(wandX, wandY);
      frontCtx.quadraticCurveTo(
        (wandX + s.x) * 0.5 + Math.sin(tSec * 9 + i) * 22,
        (wandY + s.y) * 0.5,
        s.x,
        s.y
      );
      frontCtx.stroke();

      if (!liteMode) {
        drawStarSprite(frontCtx, s.x, s.y - 10, isMobile ? 16 : 22, theme.gold, alpha * 0.72, tSec * 9 + i);
      }
    }
    frontCtx.restore();

    // สำหรับผู้ชมบนโต๊ะ (ไม่ใช่เจ้าของมือ) วาดการ์ดจิ๋วหมุนพลิก 3D ลอยเหนือที่นั่งให้เห็นชัด
    if (!casterIsMe) {
      for (let i = 0; i < slots.length; i += 1) {
        const s = slots[i];
        const flipScaleX = Math.max(0.14, Math.abs(Math.cos(tSec * 15 + i * 0.9)));
        const cw = (isMobile ? 28 : 36) * flipScaleX;
        const ch = isMobile ? 42 : 54;
        frontCtx.save();
        frontCtx.globalAlpha = alpha * 0.95;
        frontCtx.translate(s.x, s.y - 12 + Math.sin(tSec * 8 + i) * 5);
        frontCtx.drawImage(spinCard, -cw / 2, -ch / 2, cw, ch);
        frontCtx.restore();
      }
    }
  }

  // 2C) เฟส 3 (2200 - 3350ms): ปุ้ม! ระเบิดแสงสำเร็จทีละใบ ไล่จากซ้ายไปขวา
  if (safeElapsed >= 2180 && safeElapsed <= 3400) {
    const count = Math.max(1, slots.length);
    const staggerMs = count > 1 ? Math.min(200, Math.floor(720 / (count - 1))) : 0;

    for (let i = 0; i < count; i += 1) {
      const burstStart = 2200 + i * staggerMs;
      const local = safeElapsed - burstStart;
      if (local < 0 || local > 620) continue;

      const p = clamp01(local / 620);
      const s = slots[i];
      const seeds = burstSeeds[i % burstSeeds.length];

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';

      // แสงแฟลช "ปุ้ม!" ตรงกลางใบ
      drawCrispFlashBlink(frontCtx, s.x, s.y, p, isMobile ? 88 : 122, theme.colorA, theme.gold);

      // วงแหวนช็อกเวฟขยายตัว
      const ringR = Math.max(0.01, (isMobile ? 16 : 22) + easeOutCubic(p) * (isMobile ? 54 : 78));
      frontCtx.strokeStyle = theme.gold;
      frontCtx.lineWidth = Math.max(0.5, 4.2 * (1 - p));
      frontCtx.globalAlpha = Math.max(0, 1 - p);
      frontCtx.beginPath();
      frontCtx.ellipse(s.x, s.y, ringR, ringR, 0, 0, Math.PI * 2);
      frontCtx.stroke();

      // ละอองดาวและผลเบอร์รีพุ่งกระจายรอบใบ
      for (const sp of seeds) {
        const d = easeOutCubic(p) * sp.dist;
        const px = s.x + Math.cos(sp.ang) * d;
        const py = s.y + Math.sin(sp.ang) * d - p * 12;
        const fade = Math.max(0, 1 - p * 1.05);
        if (sp.isBerry) {
          frontCtx.restore();
          drawBerrySprite(frontCtx, px, py, (isMobile ? 14 : 18) * (0.6 + fade * 0.5), suit, fade, sp.ang + p * 4);
          frontCtx.save();
          frontCtx.globalCompositeOperation = 'lighter';
        } else {
          drawStarSprite(frontCtx, px, py, sp.size * 2.1, sp.color, fade, sp.ang + tSec * 6);
        }
      }
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 3) วาดตัวแม่มดขี่ไม้กวาด + ละอองดาวหาง (360 - 3850ms)
  // =========================================================================
  if (witchPos) {
    const fadeIn = clamp01((safeElapsed - 360) / 180);
    const fadeOut = safeElapsed > 3580 ? clamp01(1 - (safeElapsed - 3580) / 270) : 1;
    const wAlpha = fadeIn * fadeOut;

    // ละอองดาวตามหลังไม้กวาด
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = safeElapsed - tp.lag * 1000;
      if (sampleT < 360) continue;
      const pPos = sampleWitchPosition(sampleT, deckPos, isMobile);
      const px = pPos.x + tp.spreadX * Math.sin(tSec * 4 + tp.lag * 25);
      const py = pPos.y + tp.spreadY * Math.cos(tSec * 3.5 + tp.lag * 22);
      const fade = Math.max(0, (1 - tp.lag / 0.24) * wAlpha);

      if (tp.isBerry) {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 11 : 14) * fade + 4, suit, fade * 0.88, tSec * 4);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else {
        drawStarSprite(frontCtx, px, py, tp.size * 1.9, tp.color, fade * 0.85, tSec * 5);
      }
    }

    drawGlowSprite(
      frontCtx,
      witchPos.x,
      witchPos.y,
      (isMobile ? 74 : 106) * witchPos.scale,
      theme.glow,
      wAlpha * 0.56,
      theme.gold
    );
    frontCtx.restore();

    const sprite = getChibiWitchSprite(suit);
    const drawSize = (isMobile ? 104 : 142) * witchPos.scale;
    frontCtx.save();
    frontCtx.globalAlpha = wAlpha;
    frontCtx.translate(witchPos.x, witchPos.y);
    if (!witchPos.facingRight) frontCtx.scale(-1, 1);
    frontCtx.rotate(witchPos.tilt);
    frontCtx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    frontCtx.restore();
  }
}
