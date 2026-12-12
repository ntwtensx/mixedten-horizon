import { drawGlowSprite, drawStarSprite } from './vfxSprites';

const runeCardSpriteCache = new Map();

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t) {
  return t * t * t;
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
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

function getRuneCardSprite(variant = 'carousel') {
  const hit = runeCardSpriteCache.get(variant);
  if (hit) return hit;

  const w = 64;
  const h = 92;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const isHole = variant === 'black_hole';
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isHole) {
    bg.addColorStop(0, '#220E44');
    bg.addColorStop(0.55, '#4A188C');
    bg.addColorStop(1, '#0F0622');
  } else {
    bg.addColorStop(0, '#FFFDF2');
    bg.addColorStop(0.5, '#EAFBF5');
    bg.addColorStop(1, '#FDECC8');
  }

  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 12);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isHole ? '#E879F9' : '#D49A2A';
  ctx.stroke();

  traceRoundedRect(ctx, 9, 9, w - 18, h - 18, 8);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = isHole ? 'rgba(125, 211, 252, 0.88)' : 'rgba(42, 157, 143, 0.78)';
  ctx.stroke();

  ctx.strokeStyle = isHole ? '#F0ABFC' : '#2A9D8F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isHole ? '#7DD3FC' : '#D49A2A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w / 2, h / 2 - 14);
  ctx.lineTo(w / 2 + 11, h / 2);
  ctx.lineTo(w / 2, h / 2 + 14);
  ctx.lineTo(w / 2 - 11, h / 2);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 3.6, 0, Math.PI * 2);
  ctx.fill();

  runeCardSpriteCache.set(variant, c);
  return c;
}

function drawRuneCard(ctx, x, y, w, h, variant, alpha = 1, rotation = 0, scaleX = 1, scaleY = 1) {
  if (alpha <= 0.01 || w <= 1 || h <= 1) return;
  const sprite = getRuneCardSprite(variant);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (rotation !== 0) ctx.rotate(rotation);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function resolveTableCenter(resolveAnchor, now) {
  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.45,
    window.innerHeight * 0.44,
    now
  );
  const discardPos = resolveAnchor(
    '[data-vfx-anchor="discard"]',
    window.innerWidth * 0.55,
    window.innerHeight * 0.42,
    now
  );
  return {
    x: (deckPos.x + discardPos.x) / 2,
    y: (deckPos.y + discardPos.y) / 2,
    deckPos
  };
}

// =============================================================================
// 1) วงเวียนสลับการ์ด (Grand Ornate Arcane Carousel — 3.20 วิ มองทันชัดทุกใบ)
// =============================================================================
export function createRuneCarouselEffect({
  direction = 'cw',
  transfers = [],
  mySeatIndex = -1,
  myReceivedCardId = null,
  isMobile = false,
  liteMode = false
} = {}) {
  const dirSign = direction === 'cw' ? 1 : -1;
  const moteCount = Math.max(10, Math.round((isMobile ? 28 : 46) * (liteMode ? 0.35 : 1)));
  const motes = Array.from({ length: moteCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / moteCount,
    speed: dirSign * (1.8 + (i % 4) * 0.45),
    rScale: 0.64 + (i % 6) * 0.09,
    size: 3.2 + (i % 3) * 1.8,
    color: i % 3 === 0 ? '#FFFBEB' : i % 2 === 0 ? '#F59E0B' : '#34D399'
  }));

  const items = transfers.map((tr, idx) => {
    const fromIsMe = tr.fromSeatIndex === mySeatIndex;
    const toIsMe = tr.toSeatIndex === mySeatIndex;
    return {
      idx,
      fromSeatIndex: tr.fromSeatIndex,
      toSeatIndex: tr.toSeatIndex,
      fromSelector: fromIsMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${tr.fromSeatIndex}"]`,
      toSelector:
        toIsMe && myReceivedCardId
          ? `[data-card-id="${myReceivedCardId}"]`
          : toIsMe
            ? '[data-vfx-anchor="hand"]'
            : `[data-seat-orbit="${tr.toSeatIndex}"]`,
      fromFallbackY: fromIsMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25,
      toFallbackY: toIsMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25
    };
  });

  return {
    kind: 'rune_carousel',
    startTime: performance.now(),
    duration: 3200,
    dirSign,
    items,
    motes,
    isMobile
  };
}

export function renderRuneCarouselEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const bgCtx = backCtx || frontCtx;
  const { x: cx, y: cy } = resolveTableCenter(resolveAnchor, now);
  const { dirSign, items, motes, isMobile } = fx;
  const tSec = elapsed / 1000;

  const rx = Math.min(window.innerWidth * 0.39, isMobile ? 172 : 292);
  const ry = Math.min(window.innerHeight * 0.23, isMobile ? 120 : 176);

  const ringIn = easeOutCubic(Math.min(1, elapsed / 420));
  const ringOut = elapsed > 2620 ? Math.max(0, 1 - (elapsed - 2620) / 580) : 1;
  const ringAlpha = ringIn * ringOut;

  if (ringAlpha > 0.01) {
    bgCtx.save();
    bgCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(bgCtx, cx, cy, rx * 1.05, '#2A9D8F', ringAlpha * 0.32, '#FEF5D6');
    drawGlowSprite(bgCtx, cx, cy, rx * 0.62, '#D49A2A', ringAlpha * 0.26, '#FFFFFF');
    bgCtx.restore();

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    // 1) วงแหวนทองคำคู่ด้านนอกสุด (Outer Double Filigree Ring)
    frontCtx.strokeStyle = '#FEF08A';
    frontCtx.lineWidth = isMobile ? 3.2 : 4.4;
    frontCtx.globalAlpha = ringAlpha * 0.88;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, cy, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = '#D49A2A';
    frontCtx.lineWidth = isMobile ? 2 : 2.6;
    frontCtx.globalAlpha = ringAlpha * 0.78;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    // 2) ขีดอักขระ 24 ซี่หมุนตามทิศระหว่างวงแหวนคู่
    frontCtx.strokeStyle = '#FFFDF5';
    frontCtx.lineWidth = 1.8;
    frontCtx.globalAlpha = ringAlpha * 0.68;
    for (let i = 0; i < 24; i += 1) {
      const a = tSec * dirSign * 0.75 + (Math.PI * 2 * i) / 24;
      frontCtx.beginPath();
      frontCtx.moveTo(cx + Math.cos(a) * rx * 0.94, cy + Math.sin(a) * ry * 0.94);
      frontCtx.lineTo(cx + Math.cos(a) * rx * 1.04, cy + Math.sin(a) * ry * 1.04);
      frontCtx.stroke();
    }

    // 3) ดาวเวท 8 แฉกหมุนสวนทางด้านใน (Counter-Rotating Arcane Star)
    frontCtx.strokeStyle = '#34D399';
    frontCtx.lineWidth = 2;
    frontCtx.globalAlpha = ringAlpha * 0.6;
    for (let sq = 0; sq < 2; sq += 1) {
      frontCtx.beginPath();
      for (let v = 0; v <= 4; v += 1) {
        const a = -tSec * dirSign * 0.9 + (sq * Math.PI) / 4 + (v * Math.PI) / 2;
        const px = cx + Math.cos(a) * rx * 0.74;
        const py = cy + Math.sin(a) * ry * 0.74;
        if (v === 0) frontCtx.moveTo(px, py);
        else frontCtx.lineTo(px, py);
      }
      frontCtx.stroke();
    }

    // 4) เส้นโค้งมรกต 6 ช่วง + หัวลูกศรชี้ทิศหมุนชัดเจนบนวงแหวน
    frontCtx.strokeStyle = '#4DE1B0';
    frontCtx.lineWidth = 3;
    frontCtx.lineCap = 'round';
    frontCtx.globalAlpha = ringAlpha * 0.86;
    for (let seg = 0; seg < 6; seg += 1) {
      const a0 = tSec * dirSign * 2.1 + (seg * Math.PI) / 3;
      const a1 = a0 + dirSign * 0.56;
      frontCtx.beginPath();
      frontCtx.ellipse(cx, cy, rx * 0.84, ry * 0.84, 0, Math.min(a0, a1), Math.max(a0, a1));
      frontCtx.stroke();

      // หัวลูกศรเรืองแสงตรงปลายเส้นโค้ง
      const tipX = cx + Math.cos(a1) * rx * 0.84;
      const tipY = cy + Math.sin(a1) * ry * 0.84;
      drawStarSprite(frontCtx, tipX, tipY, 13 * ringAlpha, '#FEF08A', ringAlpha * 0.9, tSec * 3);
    }

    // 5) วงแหวนใจกลางโต๊ะ
    frontCtx.strokeStyle = '#FEF08A';
    frontCtx.lineWidth = 2;
    frontCtx.globalAlpha = ringAlpha * 0.7;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, cy, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    for (const m of motes) {
      const a = m.startAng + tSec * m.speed;
      const mx = cx + Math.cos(a) * rx * m.rScale;
      const my = cy + Math.sin(a) * ry * m.rScale;
      drawGlowSprite(frontCtx, mx, my, m.size * 2.5, m.color, ringAlpha * 0.9);
    }

    frontCtx.restore();
  }

  const cardW = isMobile ? 40 : 50;
  const cardH = isMobile ? 56 : 72;

  for (const item of items) {
    const src = resolveAnchor(item.fromSelector, window.innerWidth * 0.5, item.fromFallbackY, now);
    const dst = resolveAnchor(item.toSelector, window.innerWidth * 0.5, item.toFallbackY, now);

    const startAng = Math.atan2((src.y - cy) / Math.max(1, ry), (src.x - cx) / Math.max(1, rx));
    const endAngRaw = Math.atan2((dst.y - cy) / Math.max(1, ry), (dst.x - cx) / Math.max(1, rx));

    let deltaAng = endAngRaw - startAng;
    if (dirSign > 0) {
      while (deltaAng <= 0.15) deltaAng += Math.PI * 2;
      deltaAng += Math.PI * 2;
    } else {
      while (deltaAng >= -0.15) deltaAng -= Math.PI * 2;
      deltaAng -= Math.PI * 2;
    }

    const orbStartX = cx + Math.cos(startAng) * rx;
    const orbStartY = cy + Math.sin(startAng) * ry;
    const orbEndX = cx + Math.cos(startAng + deltaAng) * rx;
    const orbEndY = cy + Math.sin(startAng + deltaAng) * ry;

    if (elapsed <= 2780) {
      let x;
      let y;
      let alpha = 1;
      let scale = 1;
      let rot = 0;

      if (elapsed < 480) {
        const lp = easeOutCubic(elapsed / 480);
        x = src.x + (orbStartX - src.x) * lp;
        y = src.y + (orbStartY - src.y) * lp - Math.sin(lp * Math.PI) * 34;
        scale = 0.8 + lp * 0.25;
        rot = dirSign * lp * 0.35;
      } else if (elapsed <= 2320) {
        const op = easeInOutCubic((elapsed - 480) / 1840);
        const curAng = startAng + deltaAng * op;
        x = cx + Math.cos(curAng) * rx;
        y = cy + Math.sin(curAng) * ry - Math.sin(op * Math.PI) * 20;
        scale = 0.96 + Math.sin(op * Math.PI) * 0.18;
        rot = Math.cos(curAng) * 0.35;

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
        frontCtx.strokeStyle = item.idx % 2 === 0 ? '#FEF08A' : '#4DE1B0';
        frontCtx.lineWidth = 7;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = 0.82;
        frontCtx.beginPath();
        const trailSteps = 10;
        for (let s = 0; s <= trailSteps; s += 1) {
          const sp = Math.max(0, op - (s * 0.085) / trailSteps);
          const sa = startAng + deltaAng * sp;
          const tx = cx + Math.cos(sa) * rx;
          const ty = cy + Math.sin(sa) * ry - Math.sin(sp * Math.PI) * 20;
          if (s === 0) frontCtx.moveTo(tx, ty);
          else frontCtx.lineTo(tx, ty);
        }
        frontCtx.stroke();
        frontCtx.restore();
      } else {
        const dp = easeInOutCubic((elapsed - 2320) / 460);
        x = orbEndX + (dst.x - orbEndX) * dp;
        y = orbEndY + (dst.y - orbEndY) * dp - Math.sin(dp * Math.PI) * 30;
        scale = 1.04 - dp * 0.2;
        alpha = dp > 0.8 ? (1 - dp) / 0.2 : 1;
        rot = (1 - dp) * 0.25;
      }

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, cardW * 0.95 * scale, '#D49A2A', alpha * 0.65, '#FFFFFF');
      frontCtx.restore();

      drawRuneCard(
        frontCtx,
        x,
        y,
        cardW * scale,
        cardH * scale,
        'carousel',
        alpha,
        rot,
        0.58 + 0.42 * Math.abs(Math.cos(tSec * 3.2 + item.idx)),
        1
      );
    }

    if (elapsed >= 2620) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(
        frontCtx,
        dst.x,
        dst.y,
        (elapsed - 2620) / 520,
        92,
        '#D49A2A',
        '#4DE1B0'
      );
      frontCtx.restore();
    }
  }
}

// =============================================================================
// 2) หลุมดำดูดการ์ด (Massive Table-Swallowing 3D Gargantua Black Hole — 5.50 วิ)
//    - ลูกใหญ่เต็มโต๊ะ + วงแหวนพลาสมา 6 ชั้น + อนุภาคพาร์ติเคิลจัดเต็ม
//    - การ์ดบินลอยวนเกลียว 18-30 ใบรอบหลุมดำ -> ยืดกลืนลงหลุม -> ระเบิดซูเปอร์โนวาคายคืน
// =============================================================================
export function createRuneBlackHoleEffect({
  seatIndices = [],
  mySeatIndex = -1,
  myReceivedCardId = null,
  isMobile = false,
  liteMode = false
} = {}) {
  const pScale = liteMode ? 0.35 : 1;
  // อนุภาคพลาสมาหมุนความเร็วสูงบนวงแหวน Accretion Disk
  const diskSparkCount = Math.max(20, Math.round((isMobile ? 68 : 112) * pScale));
  const diskSparks = Array.from({ length: diskSparkCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / diskSparkCount + Math.random() * 0.25,
    orbitMul: 1.28 + Math.random() * 1.45,
    speed: 3.2 + (i % 6) * 0.78,
    size: 2.2 + Math.random() * 4.2,
    color:
      i % 5 === 0
        ? '#FFFFFF'
        : i % 4 === 0
          ? '#FDE047'
          : i % 3 === 0
            ? '#38BDF8'
            : i % 2 === 0
              ? '#E879F9'
              : '#9333EA'
  }));

  // สายละอองดาวและอนุภาคพาร์ติเคิลพุ่งจากขอบจอถูกดูดเข้าหลุมดำ
  const inflowCount = Math.max(16, Math.round((isMobile ? 54 : 92) * pScale));
  const inflowStreams = Array.from({ length: inflowCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / inflowCount + Math.random() * 0.3,
    maxR: (isMobile ? 210 : 380) + Math.random() * (isMobile ? 160 : 280),
    speed: 0.72 + (i % 5) * 0.22,
    phaseOffset: Math.random(),
    size: 2.6 + Math.random() * 4.8,
    color:
      i % 5 === 0
        ? '#FFFFFF'
        : i % 4 === 0
          ? '#FDE047'
          : i % 3 === 0
            ? '#38BDF8'
            : i % 2 === 0
              ? '#D946EF'
              : '#7C3AED'
  }));

  // การ์ดจำนวนมากลอยหมุนวนเกลียวรอบหลุมดำยักษ์
  const vortexCardCount = Math.max(6, Math.round((isMobile ? 18 : 30) * pScale));
  const vortexCards = Array.from({ length: vortexCardCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / vortexCardCount + Math.random() * 0.3,
    startR: (isMobile ? 175 : 310) + Math.random() * (isMobile ? 110 : 190),
    speed: (2.2 + (i % 5) * 0.55) * (i % 4 === 0 ? 1.15 : 1),
    ySpread: (Math.random() - 0.5) * (isMobile ? 140 : 210),
    scaleBase: 0.65 + (i % 4) * 0.16,
    suckDelay: 1200 + (i % 8) * 260,
    spinDir: i % 2 === 0 ? 1 : -1
  }));

  // สะเก็ดระเบิดซูเปอร์โนวาตอนคายการ์ดใหม่
  const burstCount = Math.max(18, Math.round((isMobile ? 64 : 104) * pScale));
  const burstSparks = Array.from({ length: burstCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.2;
    const dist = 80 + Math.random() * (isMobile ? 220 : 360);
    return {
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      size: 4 + Math.random() * 6,
      color:
        i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#FDE047' : i % 2 === 0 ? '#E879F9' : '#38BDF8'
    };
  });

  const actors = seatIndices.map((sIdx, i) => {
    const isMe = sIdx === mySeatIndex;
    return {
      idx: i,
      seatIndex: sIdx,
      isMe,
      srcSelector: isMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${sIdx}"]`,
      dstSelector:
        isMe && myReceivedCardId
          ? `[data-card-id="${myReceivedCardId}"]`
          : isMe
            ? '[data-vfx-anchor="hand"]'
            : `[data-seat-orbit="${sIdx}"]`,
      fallbackY: isMe ? window.innerHeight * 0.84 : window.innerHeight * 0.24,
      curveSign: i % 2 === 0 ? 1 : -1
    };
  });

  return {
    kind: 'rune_black_hole',
    startTime: performance.now(),
    duration: 5500,
    actors,
    diskSparks,
    inflowStreams,
    vortexCards,
    burstSparks,
    isMobile
  };
}

function drawAccretionHalfDisk(ctx, cx, cy, coreR, tiltRad, tSec, alpha, isFront, isMobile) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  ctx.globalCompositeOperation = 'lighter';

  const layers = [
    { rxMul: 2.55, ryMul: 0.62, width: isMobile ? 14 : 20, color: '#581C87', a: 0.36 },
    { rxMul: 2.22, ryMul: 0.54, width: isMobile ? 11 : 16, color: '#9333EA', a: 0.48 },
    { rxMul: 1.92, ryMul: 0.46, width: isMobile ? 8 : 12, color: '#D946EF', a: 0.66 },
    { rxMul: 1.62, ryMul: 0.38, width: isMobile ? 5.5 : 8, color: '#38BDF8', a: 0.72 },
    { rxMul: 1.42, ryMul: 0.33, width: isMobile ? 4 : 5.8, color: '#FEF08A', a: 0.88 },
    { rxMul: 1.26, ryMul: 0.28, width: isMobile ? 2.2 : 3.2, color: '#FFFFFF', a: 0.96 }
  ];

  const startA = isFront ? 0.02 : Math.PI + 0.02;
  const endA = isFront ? Math.PI - 0.02 : Math.PI * 2 - 0.02;

  for (const ly of layers) {
    ctx.strokeStyle = ly.color;
    ctx.lineWidth = ly.width;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * ly.a * (isFront ? 1 : 0.74);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(4, coreR * ly.rxMul), Math.max(2, coreR * ly.ryMul), 0, startA, endA);
    ctx.stroke();
  }

  const streakCount = isMobile ? 7 : 12;
  for (let i = 0; i < streakCount; i += 1) {
    const aRaw = (tSec * (4.8 + (i % 4) * 1.15) + i * 1.15) % (Math.PI * 2);
    const inHalf = isFront ? aRaw < Math.PI : aRaw >= Math.PI;
    if (!inHalf) continue;
    const span = Math.min(0.78, (isFront ? Math.PI : Math.PI * 2) - aRaw);
    if (span < 0.08) continue;

    const rScale = 1.32 + (i % 5) * 0.28;
    ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#7DD3FC' : '#FDE047';
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = alpha * 0.88;
    ctx.beginPath();
    ctx.ellipse(0, 0, coreR * rScale, coreR * rScale * 0.24, 0, aRaw, aRaw + span);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderRuneBlackHoleEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const bgCtx = backCtx || frontCtx;
  const { x: cx, y: cy } = resolveTableCenter(resolveAnchor, now);
  const { actors, diskSparks, inflowStreams, vortexCards, burstSparks, isMobile } = fx;
  const tSec = elapsed / 1000;
  const tiltRad = -0.18 + Math.sin(tSec * 1.6) * 0.05;

  // =========================================================================
  // เฟส 1: ลูกหลุมดำยักษ์ใหญ่เท่าโต๊ะ (0 - 4180ms)
  // =========================================================================
  if (elapsed <= 4220) {
    const openP = easeOutCubic(Math.min(1, elapsed / 520));
    const growP = Math.min(1, elapsed / 3800);
    const collapseP = elapsed > 3880 ? Math.min(1, (elapsed - 3880) / 340) : 0;
    const pulse = 1 + Math.sin(tSec * 18) * 0.032;

    // ขยายขนาดลูกหลุมดำให้ใหญ่เต็มกลืนโต๊ะ
    const baseRadius = (isMobile ? 108 : 162) * (0.86 + growP * 0.24);
    const coreR = baseRadius * openP * pulse * (1 - collapseP * 0.88);
    const holeAlpha = openP * (1 - collapseP * 0.92);

    // 1.0 ออร่ามืดและพลาสมาชั้นหลังโต๊ะ
    bgCtx.save();
    drawGlowSprite(bgCtx, cx, cy, coreR * 3.6, '#4C1D95', holeAlpha * 0.58, '#1E1B4B');
    bgCtx.restore();

    // 1.1 อนุภาคพาร์ติเคิลและสายละอองดาวพุ่งจากทั่วจอเข้าสู่หลุมดำ
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const s of inflowStreams) {
      const cyc = (tSec * s.speed + s.phaseOffset) % 1;
      const inv = 1 - easeInCubic(cyc);
      const ang = s.startAng - cyc * Math.PI * 4.4;
      const r = inv * s.maxR * (1 - collapseP * 0.7);
      const sx = cx + Math.cos(ang) * r;
      const sy = cy + Math.sin(ang) * r * 0.76;
      const prevInv = Math.min(1, inv + 0.1);
      const prevAng = ang + 0.28;
      const px = cx + Math.cos(prevAng) * (prevInv * s.maxR * (1 - collapseP * 0.7));
      const py = cy + Math.sin(prevAng) * (prevInv * s.maxR * 0.76 * (1 - collapseP * 0.7));
      const a = Math.sin(cyc * Math.PI) * holeAlpha * 0.92;

      frontCtx.strokeStyle = s.color;
      frontCtx.lineWidth = Math.max(1.4, s.size * 0.58);
      frontCtx.lineCap = 'round';
      frontCtx.globalAlpha = a * 0.7;
      frontCtx.beginPath();
      frontCtx.moveTo(px, py);
      frontCtx.lineTo(sx, sy);
      frontCtx.stroke();

      drawGlowSprite(frontCtx, sx, sy, s.size * (1.3 + inv), s.color, a);
    }

    // 1.2 โค้งเลนส์ความโน้มถ่วงบน-ล่างรอบทรงกลมยักษ์
    if (coreR > 6) {
      drawGlowSprite(frontCtx, cx, cy, coreR * 2.6, '#6D28D9', holeAlpha * 0.65, '#D946EF');

      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);

      frontCtx.strokeStyle = '#F0ABFC';
      frontCtx.lineWidth = isMobile ? 8 : 11;
      frontCtx.globalAlpha = holeAlpha * 0.8;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.14, Math.PI * 1.05, Math.PI * 1.95);
      frontCtx.stroke();

      frontCtx.strokeStyle = '#FEF08A';
      frontCtx.lineWidth = isMobile ? 3.2 : 4.5;
      frontCtx.globalAlpha = holeAlpha * 0.92;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.1, Math.PI * 1.1, Math.PI * 1.9);
      frontCtx.stroke();

      frontCtx.strokeStyle = '#38BDF8';
      frontCtx.lineWidth = isMobile ? 5.5 : 8;
      frontCtx.globalAlpha = holeAlpha * 0.68;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.12, Math.PI * 0.12, Math.PI * 0.88);
      frontCtx.stroke();

      frontCtx.restore();
    }
    frontCtx.restore();

    // 1.3 ครึ่งหลังของวงแหวน Accretion Disk + เศษพลาสมา + การ์ดที่วนอ้อมหลังลูกหลุมดำ
    if (coreR > 6) {
      drawAccretionHalfDisk(frontCtx, cx, cy, coreR, tiltRad, tSec, holeAlpha, false, isMobile);

      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);
      frontCtx.globalCompositeOperation = 'lighter';
      for (const sp of diskSparks) {
        const a = (sp.startAng + tSec * sp.speed) % (Math.PI * 2);
        if (Math.sin(a) >= 0) continue;
        const sx = Math.cos(a) * coreR * sp.orbitMul;
        const sy = Math.sin(a) * coreR * sp.orbitMul * 0.24;
        drawGlowSprite(frontCtx, sx, sy, sp.size * 1.8, sp.color, holeAlpha * 0.78);
      }
      frontCtx.restore();

      // การ์ดพายุที่ลอยอ้อมด้านหลังลูกหลุมดำ
      const vCardW = isMobile ? 34 : 44;
      const vCardH = isMobile ? 48 : 62;
      for (const vc of vortexCards) {
        const ang = vc.startAng + tSec * vc.speed;
        if (Math.sin(ang) >= 0) continue;
        const suckP = elapsed > vc.suckDelay ? Math.min(1, (elapsed - vc.suckDelay) / 1400) : 0;
        const invSuck = 1 - easeInCubic(suckP);
        if (invSuck <= 0.05) continue;
        const r = (vc.startR * invSuck + coreR * 0.85 * (1 - invSuck)) * (1 - collapseP * 0.8);
        const vx = cx + Math.cos(ang) * r;
        const vy = cy + Math.sin(ang) * r * 0.45 + vc.ySpread * invSuck;
        drawRuneCard(
          frontCtx,
          vx,
          vy,
          vCardW * vc.scaleBase * invSuck,
          vCardH * vc.scaleBase * invSuck,
          'black_hole',
          holeAlpha * 0.82 * invSuck,
          ang * vc.spinDir,
          1 + suckP * 0.8,
          1 - suckP * 0.35
        );
      }

      // 1.4 ทรงกลม Event Horizon สีดำมืดสนิทขนาดยักษ์เต็มโต๊ะ + Photon Ring
      frontCtx.save();
      const sphereGrad = frontCtx.createRadialGradient(
        cx - coreR * 0.22,
        cy - coreR * 0.22,
        coreR * 0.08,
        cx,
        cy,
        coreR
      );
      sphereGrad.addColorStop(0, '#010004');
      sphereGrad.addColorStop(0.78, '#04010C');
      sphereGrad.addColorStop(0.93, '#1E0845');
      sphereGrad.addColorStop(1, '#581C87');

      frontCtx.fillStyle = sphereGrad;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR, 0, Math.PI * 2);
      frontCtx.fill();

      frontCtx.globalCompositeOperation = 'lighter';
      frontCtx.strokeStyle = '#FFFFFF';
      frontCtx.lineWidth = isMobile ? 2.6 : 3.4;
      frontCtx.globalAlpha = holeAlpha * 0.98;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 1.008, 0, Math.PI * 2);
      frontCtx.stroke();

      frontCtx.strokeStyle = '#E879F9';
      frontCtx.lineWidth = isMobile ? 6 : 8.5;
      frontCtx.globalAlpha = holeAlpha * 0.6;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 1.045, 0, Math.PI * 2);
      frontCtx.stroke();
      frontCtx.restore();

      // 1.5 ครึ่งหน้าของวงแหวน Accretion Disk พาดผ่านหน้าทรงกลมหลุมดำยักษ์!
      drawAccretionHalfDisk(frontCtx, cx, cy, coreR, tiltRad, tSec, holeAlpha, true, isMobile);

      // พาร์ติเคิลและสายฟ้าฟาดเข้าขอบหลุมดำ
      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);
      frontCtx.globalCompositeOperation = 'lighter';
      for (const sp of diskSparks) {
        const a = (sp.startAng + tSec * sp.speed) % (Math.PI * 2);
        if (Math.sin(a) < 0) continue;
        const sx = Math.cos(a) * coreR * sp.orbitMul;
        const sy = Math.sin(a) * coreR * sp.orbitMul * 0.24;
        drawGlowSprite(frontCtx, sx, sy, sp.size * 2.2, sp.color, holeAlpha * 0.96);
      }

      if (elapsed > 260 && elapsed < 3950 && Math.sin(tSec * 31) > 0.05) {
        for (let b = 0; b < 2; b += 1) {
          const boltA = Math.floor(tSec * 14 + b * 3) * 1.9 + b * 2.4;
          const bx0 = Math.cos(boltA) * coreR * 2.35;
          const by0 = Math.sin(boltA) * coreR * 1.35;
          const bx1 = Math.cos(boltA + 0.16) * coreR * 1.01;
          const by1 = Math.sin(boltA + 0.16) * coreR * 1.01;
          frontCtx.strokeStyle = b === 0 ? '#E0F2FE' : '#F5D0FE';
          frontCtx.lineWidth = 2.4;
          frontCtx.globalAlpha = holeAlpha * 0.9;
          frontCtx.beginPath();
          frontCtx.moveTo(bx0, by0);
          frontCtx.lineTo((bx0 + bx1) * 0.52 + 16, (by0 + by1) * 0.48 - 14);
          frontCtx.lineTo(bx1, by1);
          frontCtx.stroke();
        }
      }
      frontCtx.restore();

      // การ์ดพายุที่ลอยเฉี่ยวด้านหน้าลูกหลุมดำ
      for (const vc of vortexCards) {
        const ang = vc.startAng + tSec * vc.speed;
        if (Math.sin(ang) < 0) continue;
        const suckP = elapsed > vc.suckDelay ? Math.min(1, (elapsed - vc.suckDelay) / 1400) : 0;
        const invSuck = 1 - easeInCubic(suckP);
        if (invSuck <= 0.05) continue;
        const r = (vc.startR * invSuck + coreR * 0.85 * (1 - invSuck)) * (1 - collapseP * 0.8);
        const vx = cx + Math.cos(ang) * r;
        const vy = cy + Math.sin(ang) * r * 0.45 + vc.ySpread * invSuck;

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
        drawGlowSprite(frontCtx, vx, vy, vCardW * 0.85 * invSuck, '#D946EF', holeAlpha * 0.5 * invSuck, '#FFFFFF');
        frontCtx.restore();

        drawRuneCard(
          frontCtx,
          vx,
          vy,
          vCardW * vc.scaleBase * (1.08 * invSuck),
          vCardH * vc.scaleBase * (1.08 * invSuck),
          'black_hole',
          holeAlpha * 0.96 * invSuck,
          ang * vc.spinDir,
          1 + suckP * 0.9,
          1 - suckP * 0.35
        );
      }
    }
  }

  // 1.6 การ์ดที่ผู้เล่นทุกคนโยนทิ้งถูกแรงโน้มถ่วงหมุนวนแล้วถูกยืดกลืนลงหลุมดำ (120 - 3920ms)
  const cardW = isMobile ? 40 : 50;
  const cardH = isMobile ? 56 : 70;

  if (elapsed >= 120 && elapsed <= 3940) {
    const p = Math.min(1, (elapsed - 120) / 3780);
    const eased = easeInCubic(p);

    for (const act of actors) {
      const src = resolveAnchor(act.srcSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (src.x + cx) / 2 + act.curveSign * (isMobile ? 96 : 155);
      const ctrlY = (src.y + cy) / 2 - 58;

      const bx = quadBezier(src.x, ctrlX, cx, eased);
      const by = quadBezier(src.y, ctrlY, cy, eased);
      const swirlR = Math.sin(p * Math.PI) * (isMobile ? 64 : 96) * (1 - p * 0.85);
      const x = bx + Math.cos(p * 18 + act.idx) * swirlR;
      const y = by + Math.sin(p * 18 + act.idx) * swirlR;

      const angleToCenter = Math.atan2(cy - y, cx - x);
      const scale = Math.max(0.14, 1.06 - eased * 0.92);
      const stretchX = 1 + eased * 1.45;
      const squashY = Math.max(0.3, 1 - eased * 0.55);
      const alpha = p > 0.9 ? (1 - p) / 0.1 : 1;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, cardW * scale, '#E879F9', alpha * 0.78, '#FFFFFF');
      frontCtx.restore();

      drawRuneCard(
        frontCtx,
        x,
        y,
        cardW * scale,
        cardH * scale,
        'black_hole',
        alpha,
        angleToCenter,
        stretchX,
        squashY
      );
    }
  }

  // =========================================================================
  // เฟส 2: ซูเปอร์โนวาระเบิดแสงจากใจกลางหลุมดำยักษ์ (4140 - 4840ms)
  // =========================================================================
  if (elapsed >= 4140 && elapsed <= 4840) {
    const bp = (elapsed - 4140) / 700;
    const be = easeOutQuart(bp);

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    drawCrispFlashBlink(
      frontCtx,
      cx,
      cy,
      Math.min(1, bp * 1.15),
      isMobile ? 250 : 340,
      '#7C3AED',
      '#F0ABFC'
    );

    // คลื่นกระแทกซูเปอร์โนวา 3 ชั้น
    const rings = [
      { col: '#F0ABFC', w: 11, maxR: isMobile ? 280 : 420 },
      { col: '#38BDF8', w: 6.5, maxR: isMobile ? 220 : 330 },
      { col: '#FEF08A', w: 3.5, maxR: isMobile ? 165 : 250 }
    ];
    for (const rg of rings) {
      frontCtx.strokeStyle = rg.col;
      frontCtx.lineWidth = (1 - bp) * rg.w;
      frontCtx.globalAlpha = (1 - bp) * 0.95;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, 24 + be * rg.maxR, 0, Math.PI * 2);
      frontCtx.stroke();
    }

    for (const sp of burstSparks) {
      const sx = cx + sp.dx * easeOutCubic(bp);
      const sy = cy + sp.dy * easeOutCubic(bp);
      drawGlowSprite(frontCtx, sx, sy, sp.size * (2.2 - bp * 0.85), sp.color, (1 - bp) * 0.98);
    }

    frontCtx.restore();
  }

  // =========================================================================
  // เฟส 3: หลุมดำคายการ์ดสุ่มใหม่พุ่งโค้งกลับเข้ามือทุกคน (4320 - 5480ms)
  // =========================================================================
  if (elapsed >= 4320) {
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    for (const act of actors) {
      const dst = resolveAnchor(act.dstSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (cx + dst.x) / 2 - act.curveSign * (isMobile ? 74 : 120);
      const ctrlY = (cy + dst.y) / 2 - 54;

      if (elapsed <= 5060) {
        const p = Math.min(1, (elapsed - 4320) / 740);
        const headT = easeOutCubic(p);
        const tailT = easeOutCubic(Math.max(0, p - 0.42));

        frontCtx.strokeStyle = '#E879F9';
        frontCtx.lineWidth = 7.5;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = Math.sin(p * Math.PI) * 0.94;
        frontCtx.beginPath();
        const segs = 10;
        for (let s = 0; s <= segs; s += 1) {
          const st = tailT + ((headT - tailT) * s) / segs;
          const px = quadBezier(cx, ctrlX, dst.x, st);
          const py = quadBezier(cy, ctrlY, dst.y, st);
          if (s === 0) frontCtx.moveTo(px, py);
          else frontCtx.lineTo(px, py);
        }
        frontCtx.stroke();

        const hx = quadBezier(cx, ctrlX, dst.x, headT);
        const hy = quadBezier(cy, ctrlY, dst.y, headT);
        const sc = 0.48 + headT * 0.54;

        drawGlowSprite(frontCtx, hx, hy, 32 * sc, '#38BDF8', 0.95, '#FFFFFF');
        drawStarSprite(frontCtx, hx, hy, 26 * sc, '#FFFFFF', 0.98, p * 6.5);
        frontCtx.restore();

        drawRuneCard(
          frontCtx,
          hx,
          hy,
          cardW * sc,
          cardH * sc,
          'black_hole',
          p > 0.86 ? (1 - p) / 0.14 : 0.96,
          (1 - p) * 2.5,
          1,
          1
        );

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      }

      if (elapsed >= 4960 && elapsed <= 5480) {
        drawCrispFlashBlink(
          frontCtx,
          dst.x,
          dst.y,
          (elapsed - 4960) / 520,
          104,
          '#6C3CE9',
          '#38BDF8'
        );
      }
    }

    frontCtx.restore();
  }
}