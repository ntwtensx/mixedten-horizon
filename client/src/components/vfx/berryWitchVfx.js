import { drawGlowSprite, drawStarSprite, drawBerrySprite } from './vfxSprites';

const WITCH_VFX_THEMES = {
  hearts: {
    colorA: '#E55362',
    colorB: '#FF9AA8',
    hatTop: '#FF758F',
    hatBot: '#B91C3C',
    cloak: '#E55362',
    hair: '#FFF0F3',
    ribbon: '#FFE45E',
    star: '#FFF5D6'
  },
  clubs: {
    colorA: '#3B7FB8',
    colorB: '#7FD1FF',
    hatTop: '#60A5FA',
    hatBot: '#1E40AF',
    cloak: '#2563EB',
    hair: '#EFF6FF',
    ribbon: '#BAE6FD',
    star: '#E0F2FE'
  },
  diamonds: {
    colorA: '#D9548B',
    colorB: '#FF94C6',
    hatTop: '#F472B6',
    hatBot: '#9D174D',
    cloak: '#DB2777',
    hair: '#FDF2F8',
    ribbon: '#FDE68A',
    star: '#FCE7F3'
  },
  spades: {
    colorA: '#6A4FA3',
    colorB: '#C5A6FF',
    hatTop: '#A855F7',
    hatBot: '#2E1065',
    cloak: '#5B21B6',
    hair: '#F3E8FF',
    ribbon: '#E9D5FF',
    star: '#F3E8FF'
  }
};

const chibiWitchSpriteCache = new Map();
const witchCardSpriteCache = new Map();

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
 * Pre-bake ตัวแม่มดจิ๋วขี่ไม้กวาด (หันหน้าไปทางขวา) ขนาด 128x128 สำหรับบินลื่น 60 FPS
 */
function getChibiWitchSprite(suit = 'hearts') {
  const hit = chibiWitchSpriteCache.get(suit);
  if (hit) return hit;

  const th = WITCH_VFX_THEMES[suit] || WITCH_VFX_THEMES.hearts;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // 1) ออร่าเรืองอ่อนรอบตัวแม่มดจิ๋ว
  const halo = ctx.createRadialGradient(68, 62, 10, 68, 62, 54);
  halo.addColorStop(0, `${th.colorB}88`);
  halo.addColorStop(0.65, `${th.colorA}28`);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(68, 62, 54, 0, Math.PI * 2);
  ctx.fill();

  // 2) ไม้กวาดเวทมนตร์ (พู่ฟางทองด้านซ้าย + ด้ามไม้ยาวพุ่งไปขวา)
  ctx.save();
  ctx.translate(64, 84);
  ctx.rotate(-0.1);

  // พู่ฟางไม้กวาด
  const strawGrad = ctx.createLinearGradient(-52, -10, -20, 12);
  strawGrad.addColorStop(0, '#FDE68A');
  strawGrad.addColorStop(0.55, '#EAB308');
  strawGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = strawGrad;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-38, -14, -56, -9);
  ctx.lineTo(-50, 0);
  ctx.lineTo(-58, 8);
  ctx.quadraticCurveTo(-38, 15, -24, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // ด้ามไม้กวาด
  ctx.strokeStyle = '#9A5B2C';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, 1);
  ctx.lineTo(44, -2);
  ctx.stroke();

  ctx.strokeStyle = '#D99B66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -0.5);
  ctx.lineTo(40, -3.5);
  ctx.stroke();

  // โบว์ผูกไม้กวาดสีประจำเบอร์รี
  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-25, 1, 5.5, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3) ผ้าคลุมปลิวไสวไปด้านหลัง (ซ้าย)
  ctx.fillStyle = th.hatBot;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 58);
  ctx.quadraticCurveTo(44, 62, 28, 72);
  ctx.quadraticCurveTo(44, 83, 62, 79);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4) ชุดกระโปรงแม่มดจิ๋วและรองเท้าบูตน้อย
  ctx.fillStyle = th.cloak;
  ctx.beginPath();
  ctx.moveTo(62, 58);
  ctx.lineTo(78, 58);
  ctx.lineTo(84, 80);
  ctx.lineTo(54, 80);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // ขาและรองเท้าจิ๋วเกาะไม้กวาด
  ctx.fillStyle = '#2B1E38';
  ctx.beginPath();
  ctx.ellipse(68, 86, 6.5, 4, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // 5) ผมปลิวไปด้านหลัง
  ctx.fillStyle = th.hair;
  ctx.strokeStyle = th.colorA;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(62, 40);
  ctx.quadraticCurveTo(40, 42, 34, 58);
  ctx.quadraticCurveTo(49, 63, 66, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6) ศีรษะและใบหน้าจิ๋ว (หันขวาเล็กน้อย)
  ctx.fillStyle = '#FFF1E6';
  ctx.strokeStyle = '#E6C2A8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(71, 48, 15.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ผมหน้าม้า
  ctx.fillStyle = th.hair;
  ctx.beginPath();
  ctx.arc(71, 44, 15.5, Math.PI * 1.05, Math.PI * 1.98);
  ctx.lineTo(76, 46);
  ctx.lineTo(68, 43);
  ctx.lineTo(60, 48);
  ctx.closePath();
  ctx.fill();

  // ดวงตาเป็นประกาย + แก้มชมพู + รอยยิ้มซุกซน
  ctx.fillStyle = th.hatBot;
  ctx.beginPath();
  ctx.arc(68.5, 50, 2.7, 0, Math.PI * 2);
  ctx.arc(79, 50, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(69.3, 49.1, 1.05, 0, Math.PI * 2);
  ctx.arc(79.8, 49.1, 1.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `${th.colorB}CC`;
  ctx.beginPath();
  ctx.ellipse(64, 53.5, 3, 1.6, 0, 0, Math.PI * 2);
  ctx.ellipse(82, 53.5, 3, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#B86B52';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(74, 54, 2.8, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // 7) หมวกแม่มดทรงแหลมใบใหญ่เอียงเท่ + ตราลูกเบอร์รี
  ctx.save();
  ctx.translate(70, 35);
  ctx.rotate(-0.14);

  // ปีกหมวก
  ctx.fillStyle = th.hatBot;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ยอดหมวกโค้งไปด้านหลัง
  const hatGrad = ctx.createLinearGradient(-16, -28, 16, 4);
  hatGrad.addColorStop(0, th.hatTop);
  hatGrad.addColorStop(1, th.hatBot);
  ctx.fillStyle = hatGrad;
  ctx.beginPath();
  ctx.moveTo(-16, 1);
  ctx.quadraticCurveTo(-18, -18, -26, -24);
  ctx.quadraticCurveTo(-4, -27, 15, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // สายคาดหมวก + เม็ดเบอร์รีเรืองแสง
  ctx.strokeStyle = th.ribbon;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-15, -1);
  ctx.quadraticCurveTo(0, 4, 14, -1);
  ctx.stroke();

  ctx.fillStyle = th.colorA;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(3, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(3, -8, 6, -5);
  ctx.stroke();
  ctx.restore();

  // 8) มือหน้าถือคทาเวทมนตร์ปลายดาวเรืองแสงพุ่งไปด้านหน้า (ขวา)
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(82, 65);
  ctx.lineTo(106, 52);
  ctx.stroke();

  // ดาว 4 แฉกปลายคทา
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const sx = 108;
  const sy = 50;
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? 10 : 3.8;
    const a = (i * Math.PI) / 4;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  chibiWitchSpriteCache.set(suit, c);
  return c;
}

/**
 * Pre-bake การ์ดแม่มดเบอร์รีสำหรับเด้งขึ้นจากกองจั่วก่อนแม่มดจิ๋วจะพุ่งออกมา
 */
function getWitchCardSprite(suit = 'hearts') {
  const hit = witchCardSpriteCache.get(suit);
  if (hit) return hit;

  const th = WITCH_VFX_THEMES[suit] || WITCH_VFX_THEMES.hearts;
  const w = 68;
  const h = 98;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.5, th.colorB);
  bg.addColorStop(1, th.hatBot);

  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 12);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  traceRoundedRect(ctx, 9, 9, w - 18, h - 18, 8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = th.ribbon;
  ctx.stroke();

  // วงเวทตรงกลางการ์ดแม่มด
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = th.ribbon;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  witchCardSpriteCache.set(suit, c);
  return c;
}

function drawChibiWitch(ctx, x, y, size, suit, alpha = 1, facingRight = true, tiltRad = 0) {
  if (alpha <= 0.01 || size <= 2) return;
  const sprite = getChibiWitchSprite(suit);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);
  if (tiltRad !== 0) ctx.rotate(facingRight ? tiltRad : -tiltRad);
  ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  ctx.restore();
}

export function createBerryWitchEffect({
  suit = 'hearts',
  casterSeatIndex = -1,
  mySeatIndex = -1,
  transformedCount = 0,
  pulledFromDeck = 0,
  pulledFromDiscard = 0,
  victims = [],
  myNewCardIds = [],
  isMobile = false
} = {}) {
  const theme = WITCH_VFX_THEMES[suit] || WITCH_VFX_THEMES.hearts;
  const casterIsMe = casterSeatIndex === mySeatIndex;

  // สร้างลำแสงเสกไพ่พุ่งเข้ามือผู้จั่ว (จากกองจั่ว, กองทิ้ง และมือเพื่อนที่ถูกดึงไพ่)
  const spellStreams = [];
  let idx = 0;

  const casterBase = casterIsMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${casterSeatIndex}"]`;
  const casterFallbackY = casterIsMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25;

  const getCasterDest = (k) =>
    casterIsMe && Array.isArray(myNewCardIds) && myNewCardIds[k]
      ? `[data-card-id="${myNewCardIds[k]}"]`
      : casterBase;

  // เส้นทางจากกองจั่ว -> มือผู้จั่ว
  const deckStreams = Math.min(Math.max(1, pulledFromDeck > 0 ? Math.min(pulledFromDeck, transformedCount) : 1), 4);
  for (let i = 0; i < deckStreams; i += 1) {
    spellStreams.push({
      id: idx,
      fromSelector: '[data-vfx-anchor="deck"]',
      toSelector: getCasterDest(idx),
      fromFallbackX: window.innerWidth * 0.45,
      fromFallbackY: window.innerHeight * 0.44,
      toFallbackX: window.innerWidth * 0.5,
      toFallbackY: casterFallbackY,
      delay: 460 + i * 110,
      curveSign: i % 2 === 0 ? 1 : -1
    });
    idx += 1;
  }

  // เส้นทางจากกองทิ้ง -> มือผู้จั่ว (ถ้ามีการดูดจากกองทิ้ง)
  if (pulledFromDiscard > 0) {
    const discStreams = Math.min(pulledFromDiscard, 3);
    for (let i = 0; i < discStreams; i += 1) {
      spellStreams.push({
        id: idx,
        fromSelector: '[data-vfx-anchor="discard"]',
        toSelector: getCasterDest(idx),
        fromFallbackX: window.innerWidth * 0.55,
        fromFallbackY: window.innerHeight * 0.42,
        toFallbackX: window.innerWidth * 0.5,
        toFallbackY: casterFallbackY,
        delay: 540 + i * 120,
        curveSign: i % 2 === 0 ? -1 : 1
      });
      idx += 1;
    }
  }

  // เส้นทางดูดจากมือเพื่อนที่ถูกดึง (Fallback) -> ผู้จั่ว + คืนไพ่สุ่มจากกองจั่ว -> เพื่อน
  const victimRefundStreams = [];
  for (const v of victims || []) {
    const vIsMe = v.seatIndex === mySeatIndex;
    const vSel = vIsMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${v.seatIndex}"]`;
    const vFallbackY = vIsMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25;

    spellStreams.push({
      id: idx,
      fromSelector: vSel,
      toSelector: getCasterDest(idx),
      fromFallbackX: window.innerWidth * 0.5,
      fromFallbackY: vFallbackY,
      toFallbackX: window.innerWidth * 0.5,
      toFallbackY: casterFallbackY,
      delay: 640 + idx * 80,
      curveSign: 1,
      isSteal: true
    });
    idx += 1;

    victimRefundStreams.push({
      toSelector: vSel,
      toFallbackX: window.innerWidth * 0.5,
      toFallbackY: vFallbackY,
      delay: 980
    });
  }

  // อนุภาคดาวและผลเบอร์รีโปรยตามหลังไม้กวาด
  const trailCount = isMobile ? 22 : 36;
  const trailParticles = Array.from({ length: trailCount }, (_, i) => ({
    lag: 0.018 + (i / trailCount) * 0.16,
    spreadX: (Math.random() - 0.5) * 34,
    spreadY: (Math.random() - 0.5) * 28,
    size: 4 + (i % 4) * 2.5,
    isBerry: i % 4 === 0,
    color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.ribbon : theme.colorB
  }));

  return {
    kind: 'berry_witch',
    startTime: performance.now(),
    duration: 2480,
    suit,
    theme,
    casterIsMe,
    casterSelector: casterBase,
    casterFallbackY,
    spellStreams,
    victimRefundStreams,
    trailParticles,
    isMobile
  };
}

/**
 * คำนวณพิกัดของแม่มดจิ๋วขี่ไม้กวาด ณ เวลา elapsed (ms)
 */
function sampleWitchFlightPos(elapsed, deckPos, casterPos, banishPos, isMobile) {
  const tableTopY = Math.max(window.innerHeight * 0.16, deckPos.y - (isMobile ? 118 : 155));

  // เฟส 1: พุ่งทะยานขึ้นออกจากการ์ดบนกองจั่ว (140 - 620ms)
  if (elapsed < 620) {
    const p = easeOutCubic(Math.max(0, (elapsed - 140) / 480));
    const ctrlX = deckPos.x + (isMobile ? 70 : 120);
    const ctrlY = deckPos.y - (isMobile ? 95 : 130);
    const endX = deckPos.x + (isMobile ? 86 : 155);
    const endY = tableTopY;
    return {
      x: quadBezier(deckPos.x, ctrlX, endX, p),
      y: quadBezier(deckPos.y - 10, ctrlY, endY, p),
      scale: 0.35 + p * 0.72
    };
  }

  // เฟส 2: ขี่ไม้กวาดโฉบโค้งร่ายเวทเหนือโต๊ะไปทางผู้จั่ว (620 - 1660ms)
  if (elapsed < 1660) {
    const p = easeInOutCubic((elapsed - 620) / 1040);
    const startX = deckPos.x + (isMobile ? 86 : 155);
    const startY = tableTopY;
    const midCtrlX = (casterPos.x + deckPos.x) * 0.5 - (isMobile ? 90 : 155);
    const midCtrlY = Math.min(window.innerHeight * 0.62, (tableTopY + casterPos.y) * 0.52);
    const endX = casterPos.x + (isMobile ? 42 : 76);
    const endY = casterPos.y - (isMobile ? 76 : 98);
    const bob = Math.sin(p * Math.PI * 3) * 14;
    return {
      x: quadBezier(startX, midCtrlX, endX, p),
      y: quadBezier(startY, midCtrlY, endY, p) + bob,
      scale: 1.07 + Math.sin(p * Math.PI) * 0.16
    };
  }

  // เฟส 3: โบกมือบินโค้งเข้าช่อง Banish ข้างกระดาน (1660 - 2420ms)
  const p = easeInOutCubic(Math.min(1, (elapsed - 1660) / 760));
  const startX = casterPos.x + (isMobile ? 42 : 76);
  const startY = casterPos.y - (isMobile ? 76 : 98);
  const ctrlX = (startX + banishPos.x) * 0.5 - (isMobile ? 40 : 70);
  const ctrlY = Math.min(startY, banishPos.y) - (isMobile ? 75 : 105);
  return {
    x: quadBezier(startX, ctrlX, banishPos.x, p),
    y: quadBezier(startY, ctrlY, banishPos.y, p),
    scale: Math.max(0.28, 1.05 - p * 0.72)
  };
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
  const {
    suit,
    theme,
    casterSelector,
    casterFallbackY,
    spellStreams,
    victimRefundStreams,
    trailParticles,
    isMobile
  } = fx;
  const tSec = elapsed / 1000;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.45,
    window.innerHeight * 0.44,
    now
  );
  const casterPos = resolveAnchor(casterSelector, window.innerWidth * 0.5, casterFallbackY, now);
  const banishPos = resolveAnchor(
    '[data-vfx-anchor="banished-witches"]',
    isMobile ? 28 : 44,
    window.innerHeight * 0.44,
    now
  );

  // =========================================================================
  // 1) การ์ดแม่มดเด้งขึ้นจากกองจั่ว + วงเวทเปิดทางให้แม่มดจิ๋วพุ่งออกมา (0 - 640ms)
  // =========================================================================
  if (elapsed <= 660) {
    const p = elapsed / 660;
    const cardPop = easeOutCubic(Math.min(1, elapsed / 260));
    const cardFade = elapsed > 360 ? Math.max(0, 1 - (elapsed - 360) / 280) : 1;
    const cx = deckPos.x;
    const cy = deckPos.y - cardPop * (isMobile ? 48 : 66);

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(frontCtx, cx, cy, (isMobile ? 74 : 102) * cardPop, theme.colorA, cardFade * 0.85, '#FFFFFF');

    // วงเวทหมุนรอบการ์ดกองจั่ว
    frontCtx.strokeStyle = theme.colorB;
    frontCtx.lineWidth = 3;
    frontCtx.globalAlpha = cardFade * 0.9;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, deckPos.y, (isMobile ? 44 : 62) * cardPop, (isMobile ? 20 : 28) * cardPop, 0, 0, Math.PI * 2);
    frontCtx.stroke();
    frontCtx.restore();

    // ตัวการ์ดแม่มดบนกองจั่ว
    if (cardFade > 0.02) {
      const cardSprite = getWitchCardSprite(suit);
      const cw = (isMobile ? 50 : 64) * (0.7 + cardPop * 0.35);
      const ch = (isMobile ? 72 : 92) * (0.7 + cardPop * 0.35);
      frontCtx.save();
      frontCtx.globalAlpha = cardFade;
      frontCtx.translate(cx, cy);
      frontCtx.rotate(Math.sin(p * Math.PI * 2) * 0.12);
      frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
      frontCtx.restore();
    }

    if (elapsed >= 130 && elapsed <= 500) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(frontCtx, cx, cy, (elapsed - 130) / 370, 118, theme.colorA, theme.colorB);
      frontCtx.restore();
    }
  }

  // =========================================================================
  // 2) ลำแสงเวทมนตร์ดูดการ์ดเบอร์รีจากกองจั่ว / กองทิ้ง / มือเพื่อน -> มือผู้จั่ว
  // =========================================================================
  frontCtx.save();
  frontCtx.globalCompositeOperation = 'lighter';

  for (const st of spellStreams) {
    const local = elapsed - st.delay;
    if (local < 0) continue;

    const travelDur = 760;
    const src = resolveAnchor(st.fromSelector, st.fromFallbackX, st.fromFallbackY, now);
    const dst = resolveAnchor(st.toSelector, st.toFallbackX, st.toFallbackY, now);
    const ctrlX = (src.x + dst.x) * 0.5 + st.curveSign * (isMobile ? 72 : 122);
    const ctrlY = (src.y + dst.y) * 0.5 - (isMobile ? 64 : 92);

    if (local <= travelDur) {
      const p = local / travelDur;
      const headT = easeInOutCubic(p);
      const tailT = easeInOutCubic(Math.max(0, p - 0.42));

      frontCtx.strokeStyle = st.isSteal ? theme.ribbon : theme.colorB;
      frontCtx.lineWidth = st.isSteal ? 6.5 : 5.5;
      frontCtx.lineCap = 'round';
      frontCtx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      frontCtx.beginPath();
      const segs = 10;
      for (let s = 0; s <= segs; s += 1) {
        const pt = tailT + ((headT - tailT) * s) / segs;
        const px = quadBezier(src.x, ctrlX, dst.x, pt);
        const py = quadBezier(src.y, ctrlY, dst.y, pt);
        if (s === 0) frontCtx.moveTo(px, py);
        else frontCtx.lineTo(px, py);
      }
      frontCtx.stroke();

      const hx = quadBezier(src.x, ctrlX, dst.x, headT);
      const hy = quadBezier(src.y, ctrlY, dst.y, headT);
      drawGlowSprite(frontCtx, hx, hy, 22, theme.colorA, 0.92, '#FFFFFF');
      drawStarSprite(frontCtx, hx, hy, 16, '#FFFFFF', 0.95, p * 7);

      // ผลเบอร์รีหมุนตามหัวลำแสง
      frontCtx.restore();
      drawBerrySprite(frontCtx, hx, hy, isMobile ? 20 : 24, suit, 0.95, p * 6);
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
    }

    // แสงวาบตอนไพ่เบอร์รีลงมือผู้จั่ว
    if (local >= travelDur - 90 && local <= travelDur + 360) {
      drawCrispFlashBlink(
        frontCtx,
        dst.x,
        dst.y,
        (local - (travelDur - 90)) / 450,
        88,
        theme.colorA,
        theme.colorB
      );
    }
  }

  // ลำแสงคืนไพ่สุ่มให้เพื่อนที่โดนดึง (Fallback)
  for (const rf of victimRefundStreams) {
    const local = elapsed - rf.delay;
    if (local < 0 || local > 720) continue;
    const dst = resolveAnchor(rf.toSelector, rf.toFallbackX, rf.toFallbackY, now);
    const p = Math.min(1, local / 520);
    const t = easeOutCubic(p);
    const ctrlX = (deckPos.x + dst.x) * 0.5;
    const ctrlY = Math.min(deckPos.y, dst.y) - 65;
    const rx = quadBezier(deckPos.x, ctrlX, dst.x, t);
    const ry = quadBezier(deckPos.y, ctrlY, dst.y, t);

    if (local <= 520) {
      drawGlowSprite(frontCtx, rx, ry, 24, '#7DD3FC', 0.92, '#FFFFFF');
      drawStarSprite(frontCtx, rx, ry, 18, '#FFFFFF', 0.95, p * 6);
    } else {
      drawCrispFlashBlink(frontCtx, dst.x, dst.y, (local - 520) / 200, 76, '#38BDF8', '#FFFFFF');
    }
  }

  frontCtx.restore();

  // =========================================================================
  // 3) แม่มดจิ๋วขี่ไม้กวาดพุ่งออกจากการ์ดกองจั่ว -> โฉบร่ายเวท -> บินไปช่อง Banish
  // =========================================================================
  if (elapsed >= 130 && elapsed <= 2460) {
    const cur = sampleWitchFlightPos(elapsed, deckPos, casterPos, banishPos, isMobile);
    const prev = sampleWitchFlightPos(Math.max(130, elapsed - 36), deckPos, casterPos, banishPos, isMobile);

    const vx = cur.x - prev.x;
    const vy = cur.y - prev.y;
    const facingRight = vx >= -0.25;
    const tiltRad = Math.max(-0.42, Math.min(0.42, vy * 0.025));

    const witchFadeIn = Math.min(1, (elapsed - 130) / 140);
    const witchFadeOut = elapsed > 2240 ? Math.max(0, 1 - (elapsed - 2240) / 220) : 1;
    const witchAlpha = witchFadeIn * witchFadeOut;

    // 3.1 หางละอองดาวและผลเบอร์รีโปรยตามหลังไม้กวาด
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const tp of trailParticles) {
      const sampleT = elapsed - tp.lag * 1000;
      if (sampleT < 140) continue;
      const pPos = sampleWitchFlightPos(sampleT, deckPos, casterPos, banishPos, isMobile);
      const px = pPos.x + tp.spreadX * Math.sin(tSec * 4 + tp.lag * 30);
      const py = pPos.y + tp.spreadY * Math.cos(tSec * 3.5 + tp.lag * 25);
      const fade = Math.max(0, (1 - tp.lag / 0.18) * witchAlpha);

      if (tp.isBerry) {
        frontCtx.restore();
        drawBerrySprite(frontCtx, px, py, (isMobile ? 13 : 16) * fade + 4, suit, fade * 0.9, tSec * 6);
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      } else {
        drawGlowSprite(frontCtx, px, py, tp.size * 2.1, tp.color, fade * 0.88);
      }
    }

    // แสงเรืองรอบตัวแม่มดจิ๋ว
    drawGlowSprite(frontCtx, cur.x, cur.y, (isMobile ? 64 : 88) * cur.scale, theme.colorB, witchAlpha * 0.65, '#FFFFFF');
    frontCtx.restore();

    // 3.2 วาดตัวแม่มดจิ๋วขี่ไม้กวาด
    const witchDrawSize = (isMobile ? 96 : 126) * cur.scale;
    drawChibiWitch(frontCtx, cur.x, cur.y, witchDrawSize, suit, witchAlpha, facingRight, tiltRad);

    // แสงวาบตอนแม่มดจิ๋วลงจอดช่อง Banish ข้างกระดาน
    if (elapsed >= 2180) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(frontCtx, banishPos.x, banishPos.y, (elapsed - 2180) / 300, 92, theme.colorA, theme.ribbon);
      frontCtx.restore();
    }
  }
}