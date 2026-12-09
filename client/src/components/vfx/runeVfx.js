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
// 1) วงเวียนสลับไพ่ (Arcane Carousel — 2.28 วิ)
// =============================================================================
export function createRuneCarouselEffect({
  direction = 'cw',
  transfers = [],
  mySeatIndex = -1,
  myReceivedCardId = null,
  isMobile = false
} = {}) {
  const dirSign = direction === 'cw' ? 1 : -1;
  const moteCount = isMobile ? 24 : 38;
  const motes = Array.from({ length: moteCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / moteCount,
    speed: dirSign * (2.6 + (i % 4) * 0.55),
    rScale: 0.72 + (i % 5) * 0.11,
    size: 3.2 + (i % 3) * 1.8,
    color: i % 3 === 0 ? '#FFF5D6' : i % 2 === 0 ? '#D49A2A' : '#2A9D8F'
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
    duration: 2280,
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

  const rx = Math.min(window.innerWidth * 0.37, isMobile ? 165 : 275);
  const ry = Math.min(window.innerHeight * 0.22, isMobile ? 115 : 165);

  const ringIn = easeOutCubic(Math.min(1, elapsed / 260));
  const ringOut = elapsed > 1820 ? Math.max(0, 1 - (elapsed - 1820) / 460) : 1;
  const ringAlpha = ringIn * ringOut;

  if (ringAlpha > 0.01) {
    bgCtx.save();
    bgCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(bgCtx, cx, cy, rx * 0.92, '#2A9D8F', ringAlpha * 0.26, '#FEF5D6');
    bgCtx.restore();

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    frontCtx.strokeStyle = '#D49A2A';
    frontCtx.lineWidth = isMobile ? 3 : 4;
    frontCtx.globalAlpha = ringAlpha * 0.82;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = '#4DE1B0';
    frontCtx.lineWidth = 2.4;
    frontCtx.globalAlpha = ringAlpha * 0.72;
    for (let seg = 0; seg < 6; seg += 1) {
      const a0 = tSec * dirSign * 3.1 + (seg * Math.PI) / 3;
      frontCtx.beginPath();
      frontCtx.ellipse(cx, cy, rx * 0.84, ry * 0.84, 0, a0, a0 + 0.62);
      frontCtx.stroke();
    }

    for (const m of motes) {
      const a = m.startAng + tSec * m.speed;
      const mx = cx + Math.cos(a) * rx * m.rScale;
      const my = cy + Math.sin(a) * ry * m.rScale;
      drawGlowSprite(frontCtx, mx, my, m.size * 2.4, m.color, ringAlpha * 0.88);
    }

    frontCtx.restore();
  }

  const cardW = isMobile ? 38 : 48;
  const cardH = isMobile ? 54 : 68;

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

    if (elapsed <= 1980) {
      let x;
      let y;
      let alpha = 1;
      let scale = 1;
      let rot = 0;

      if (elapsed < 340) {
        const lp = easeOutCubic(elapsed / 340);
        x = src.x + (orbStartX - src.x) * lp;
        y = src.y + (orbStartY - src.y) * lp - Math.sin(lp * Math.PI) * 32;
        scale = 0.78 + lp * 0.24;
        rot = dirSign * lp * 0.35;
      } else if (elapsed <= 1620) {
        const op = easeInOutCubic((elapsed - 340) / 1280);
        const curAng = startAng + deltaAng * op;
        x = cx + Math.cos(curAng) * rx;
        y = cy + Math.sin(curAng) * ry - Math.sin(op * Math.PI) * 18;
        scale = 0.94 + Math.sin(op * Math.PI) * 0.16;
        rot = Math.cos(curAng) * 0.35;

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
        frontCtx.strokeStyle = item.idx % 2 === 0 ? '#D49A2A' : '#4DE1B0';
        frontCtx.lineWidth = 6.5;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = 0.78;
        frontCtx.beginPath();
        const trailSteps = 8;
        for (let s = 0; s <= trailSteps; s += 1) {
          const sp = Math.max(0, op - (s * 0.08) / trailSteps);
          const sa = startAng + deltaAng * sp;
          const tx = cx + Math.cos(sa) * rx;
          const ty = cy + Math.sin(sa) * ry - Math.sin(sp * Math.PI) * 18;
          if (s === 0) frontCtx.moveTo(tx, ty);
          else frontCtx.lineTo(tx, ty);
        }
        frontCtx.stroke();
        frontCtx.restore();
      } else {
        const dp = easeInOutCubic((elapsed - 1620) / 360);
        x = orbEndX + (dst.x - orbEndX) * dp;
        y = orbEndY + (dst.y - orbEndY) * dp - Math.sin(dp * Math.PI) * 28;
        scale = 1.02 - dp * 0.2;
        alpha = dp > 0.8 ? (1 - dp) / 0.2 : 1;
        rot = (1 - dp) * 0.25;
      }

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, cardW * 0.92 * scale, '#D49A2A', alpha * 0.62, '#FFFFFF');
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
        0.55 + 0.45 * Math.abs(Math.cos(tSec * 4 + item.idx)),
        1
      );
    }

    if (elapsed >= 1860) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(
        frontCtx,
        dst.x,
        dst.y,
        (elapsed - 1860) / 400,
        88,
        '#D49A2A',
        '#4DE1B0'
      );
      frontCtx.restore();
    }
  }
}

// =============================================================================
// 2) หลุมดำดูดไพ่ (3D Spherical Gargantua Black Hole + Accretion Disk — 2.60 วิ)
//    - ลูกหลุมดำสีดำสนิทกลางโต๊ะ + วงแหวนพลาสมาพาดหน้า/หลัง + โค้งเลนส์ความโน้มถ่วง
//    - ดูดแสง สายฟ้า และยืดการ์ดทุกใบหายลงหลุม -> ระเบิดคลื่นกระแทกคายไพ่ใหม่คืนมือ
// =============================================================================
export function createRuneBlackHoleEffect({
  seatIndices = [],
  mySeatIndex = -1,
  myReceivedCardId = null,
  isMobile = false
} = {}) {
  // เศษแสงพลาสมาหมุนวนรอบวงแหวน Accretion Disk
  const diskSparkCount = isMobile ? 42 : 68;
  const diskSparks = Array.from({ length: diskSparkCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / diskSparkCount + Math.random() * 0.25,
    orbitMul: 1.45 + Math.random() * 1.55,
    speed: 3.4 + (i % 5) * 0.85,
    size: 2.2 + Math.random() * 3.6,
    color:
      i % 5 === 0
        ? '#FFFFFF'
        : i % 4 === 0
          ? '#FDE047'
          : i % 3 === 0
            ? '#7DD3FC'
            : i % 2 === 0
              ? '#E879F9'
              : '#9333EA'
  }));

  // สายละอองดาวที่ถูกแรงโน้มถ่วงดูดพุ่งจากขอบจอเข้าหลุมดำ
  const inflowCount = isMobile ? 32 : 52;
  const inflowStreams = Array.from({ length: inflowCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / inflowCount + Math.random() * 0.3,
    maxR: (isMobile ? 165 : 270) + Math.random() * (isMobile ? 110 : 190),
    speed: 0.78 + (i % 4) * 0.24,
    phaseOffset: Math.random(),
    size: 2.8 + Math.random() * 4.2,
    color: i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#38BDF8' : i % 2 === 0 ? '#D946EF' : '#7C3AED'
  }));

  // สะเก็ดระเบิดตอนคายไพ่ใหม่
  const burstCount = isMobile ? 40 : 62;
  const burstSparks = Array.from({ length: burstCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.22;
    const dist = 64 + Math.random() * (isMobile ? 155 : 240);
    return {
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      size: 4 + Math.random() * 5,
      color: i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#FDE047' : i % 2 === 0 ? '#E879F9' : '#38BDF8'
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
    duration: 2560,
    actors,
    diskSparks,
    inflowStreams,
    burstSparks,
    isMobile
  };
}

/**
 * วาดครึ่งวงแหวน Accretion Disk (isFront = false ด้านหลังลูกหลุมดำ, true ด้านหน้าลูกหลุมดำ)
 */
function drawAccretionHalfDisk(ctx, cx, cy, coreR, tiltRad, tSec, alpha, isFront, isMobile) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  ctx.globalCompositeOperation = 'lighter';

  const layers = [
    { rxMul: 2.95, ryMul: 0.72, width: isMobile ? 10 : 14, color: '#6D28D9', a: 0.34 },
    { rxMul: 2.45, ryMul: 0.6, width: isMobile ? 8 : 11, color: '#C026D3', a: 0.52 },
    { rxMul: 1.98, ryMul: 0.48, width: isMobile ? 5.5 : 8, color: '#F0ABFC', a: 0.76 },
    { rxMul: 1.56, ryMul: 0.36, width: isMobile ? 3.2 : 4.6, color: '#FEF08A', a: 0.86 },
    { rxMul: 1.38, ryMul: 0.31, width: isMobile ? 1.8 : 2.5, color: '#FFFFFF', a: 0.94 }
  ];

  // มุมครึ่งหลัง = PI..2PI (y < 0), มุมครึ่งหน้า = 0..PI (y > 0)
  const startA = isFront ? 0.02 : Math.PI + 0.02;
  const endA = isFront ? Math.PI - 0.02 : Math.PI * 2 - 0.02;

  for (const ly of layers) {
    ctx.strokeStyle = ly.color;
    ctx.lineWidth = ly.width;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * ly.a * (isFront ? 1 : 0.72);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(4, coreR * ly.rxMul), Math.max(2, coreR * ly.ryMul), 0, startA, endA);
    ctx.stroke();
  }

  // ริ้วพลาสมาหมุนความเร็วสูงบนวงแหวน
  const streakCount = isMobile ? 5 : 8;
  for (let i = 0; i < streakCount; i += 1) {
    const aRaw = (tSec * (4.4 + (i % 3) * 1.1) + i * 1.35) % (Math.PI * 2);
    const inHalf = isFront ? aRaw < Math.PI : aRaw >= Math.PI;
    if (!inHalf) continue;
    const span = Math.min(0.75, (isFront ? Math.PI : Math.PI * 2) - aRaw);
    if (span < 0.08) continue;

    const rScale = 1.5 + (i % 4) * 0.36;
    ctx.strokeStyle = i % 2 === 0 ? '#FFFFFF' : '#7DD3FC';
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = alpha * 0.85;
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
  const { x: cx, y: cy, deckPos } = resolveTableCenter(resolveAnchor, now);
  const { actors, diskSparks, inflowStreams, burstSparks, isMobile } = fx;
  const tSec = elapsed / 1000;
  const tiltRad = -0.22;

  // =========================================================================
  // เฟส 1: หลุมดำทรงกลม 3D Gargantua กลางโต๊ะ ดูดแสงและไพ่ลงหลุม (0 - 1420ms)
  // =========================================================================
  if (elapsed <= 1450) {
    const openP = easeOutCubic(Math.min(1, elapsed / 300));
    const collapseP = elapsed > 1200 ? Math.min(1, (elapsed - 1200) / 250) : 0;
    const pulse = 1 + Math.sin(tSec * 16) * 0.035;
    const baseRadius = isMobile ? 54 : 74;
    const coreR = baseRadius * openP * pulse * (1 - collapseP * 0.84);
    const holeAlpha = openP * (1 - collapseP * 0.92);

    // 1.0 รัศมีมืดและวงแหวนหมุนชั้นหลังโต๊ะ (backCtx) เพื่อเพิ่มมิติโอบลึก
    bgCtx.save();
    drawGlowSprite(bgCtx, cx, cy, coreR * 4.4, '#4C1D95', holeAlpha * 0.45, '#1E1B4B');
    bgCtx.restore();

    // 1.1 สายละอองดาวรอบจอถูกดูดหมุนเกลียวเข้าสู่หลุมดำ
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const s of inflowStreams) {
      const cyc = (tSec * s.speed + s.phaseOffset) % 1;
      const inv = 1 - easeInCubic(cyc);
      const ang = s.startAng - cyc * Math.PI * 3.8;
      const r = inv * s.maxR * (1 - collapseP * 0.65);
      const sx = cx + Math.cos(ang) * r;
      const sy = cy + Math.sin(ang) * r * 0.74;
      const prevInv = Math.min(1, inv + 0.09);
      const prevAng = ang + 0.24;
      const px = cx + Math.cos(prevAng) * (prevInv * s.maxR * (1 - collapseP * 0.65));
      const py = cy + Math.sin(prevAng) * (prevInv * s.maxR * 0.74 * (1 - collapseP * 0.65));
      const a = Math.sin(cyc * Math.PI) * holeAlpha * 0.88;

      frontCtx.strokeStyle = s.color;
      frontCtx.lineWidth = Math.max(1.2, s.size * 0.55);
      frontCtx.lineCap = 'round';
      frontCtx.globalAlpha = a * 0.65;
      frontCtx.beginPath();
      frontCtx.moveTo(px, py);
      frontCtx.lineTo(sx, sy);
      frontCtx.stroke();

      drawGlowSprite(frontCtx, sx, sy, s.size * (1.2 + inv), s.color, a);
    }

    // 1.2 โค้งเลนส์ความโน้มถ่วง (Gravitational Lensing Arches) บน-ล่างของทรงกลม
    if (coreR > 4) {
      drawGlowSprite(frontCtx, cx, cy, coreR * 3.4, '#6D28D9', holeAlpha * 0.62, '#D946EF');

      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);

      // แสงวงแหวนที่ถูกความโน้มถ่วงดัดโค้งขึ้นเหนือขั้วบนของทรงกลม
      frontCtx.strokeStyle = '#F0ABFC';
      frontCtx.lineWidth = isMobile ? 5.5 : 7.5;
      frontCtx.globalAlpha = holeAlpha * 0.78;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.18, Math.PI * 1.06, Math.PI * 1.94);
      frontCtx.stroke();

      frontCtx.strokeStyle = '#FEF08A';
      frontCtx.lineWidth = isMobile ? 2.4 : 3.2;
      frontCtx.globalAlpha = holeAlpha * 0.9;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.14, Math.PI * 1.12, Math.PI * 1.88);
      frontCtx.stroke();

      // แสงเลนส์ความโน้มถ่วงโค้งใต้ขั้วล่าง
      frontCtx.strokeStyle = '#A855F7';
      frontCtx.lineWidth = isMobile ? 4 : 5.5;
      frontCtx.globalAlpha = holeAlpha * 0.64;
      frontCtx.beginPath();
      frontCtx.arc(0, 0, coreR * 1.14, Math.PI * 0.14, Math.PI * 0.86);
      frontCtx.stroke();

      frontCtx.restore();
    }
    frontCtx.restore();

    // 1.3 ครึ่งหลังของวงแหวน Accretion Disk + เศษแสงด้านหลังลูกหลุมดำ
    if (coreR > 4) {
      drawAccretionHalfDisk(frontCtx, cx, cy, coreR, tiltRad, tSec, holeAlpha, false, isMobile);

      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);
      frontCtx.globalCompositeOperation = 'lighter';
      for (const sp of diskSparks) {
        const a = (sp.startAng + tSec * sp.speed) % (Math.PI * 2);
        if (Math.sin(a) >= 0) continue;
        const sx = Math.cos(a) * coreR * sp.orbitMul;
        const sy = Math.sin(a) * coreR * sp.orbitMul * 0.25;
        drawGlowSprite(frontCtx, sx, sy, sp.size * 1.7, sp.color, holeAlpha * 0.75);
      }
      frontCtx.restore();

      // 1.4 ทรงกลม Event Horizon สีดำมืดสนิทมีมิติทรงกลม 3 มิติ + ขอบ Photon Ring คมกริบ
      frontCtx.save();
      const sphereGrad = frontCtx.createRadialGradient(
        cx - coreR * 0.22,
        cy - coreR * 0.22,
        coreR * 0.08,
        cx,
        cy,
        coreR
      );
      sphereGrad.addColorStop(0, '#020006');
      sphereGrad.addColorStop(0.76, '#05010E');
      sphereGrad.addColorStop(0.92, '#1A0738');
      sphereGrad.addColorStop(1, '#4C1D95');

      frontCtx.fillStyle = sphereGrad;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR, 0, Math.PI * 2);
      frontCtx.fill();

      // ขอบ Photon Ring เรืองแสงรอบทรงกลม
      frontCtx.globalCompositeOperation = 'lighter';
      frontCtx.strokeStyle = '#FFFFFF';
      frontCtx.lineWidth = isMobile ? 2.2 : 2.8;
      frontCtx.globalAlpha = holeAlpha * 0.96;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 1.01, 0, Math.PI * 2);
      frontCtx.stroke();

      frontCtx.strokeStyle = '#E879F9';
      frontCtx.lineWidth = isMobile ? 4.8 : 6.4;
      frontCtx.globalAlpha = holeAlpha * 0.56;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 1.05, 0, Math.PI * 2);
      frontCtx.stroke();
      frontCtx.restore();

      // 1.5 ครึ่งหน้าของวงแหวน Accretion Disk พาดผ่านหน้าทรงกลมหลุมดำ!
      drawAccretionHalfDisk(frontCtx, cx, cy, coreR, tiltRad, tSec, holeAlpha, true, isMobile);

      // เศษแสงพลาสมาและสายฟ้าพาดผ่านหน้าทรงกลม
      frontCtx.save();
      frontCtx.translate(cx, cy);
      frontCtx.rotate(tiltRad);
      frontCtx.globalCompositeOperation = 'lighter';
      for (const sp of diskSparks) {
        const a = (sp.startAng + tSec * sp.speed) % (Math.PI * 2);
        if (Math.sin(a) < 0) continue;
        const sx = Math.cos(a) * coreR * sp.orbitMul;
        const sy = Math.sin(a) * coreR * sp.orbitMul * 0.25;
        drawGlowSprite(frontCtx, sx, sy, sp.size * 2.1, sp.color, holeAlpha * 0.95);
      }

      // สายฟ้าแรงโน้มถ่วงฟาดเข้าสู่ขอบหลุมดำ
      if (elapsed > 220 && elapsed < 1260 && Math.sin(tSec * 29) > 0.2) {
        const boltA = Math.floor(tSec * 14) * 1.7;
        const bx0 = Math.cos(boltA) * coreR * 2.7;
        const by0 = Math.sin(boltA) * coreR * 1.4;
        const bx1 = Math.cos(boltA + 0.15) * coreR * 1.02;
        const by1 = Math.sin(boltA + 0.15) * coreR * 1.02;
        frontCtx.strokeStyle = '#E0F2FE';
        frontCtx.lineWidth = 2;
        frontCtx.globalAlpha = holeAlpha * 0.85;
        frontCtx.beginPath();
        frontCtx.moveTo(bx0, by0);
        frontCtx.lineTo((bx0 + bx1) * 0.52 + 12, (by0 + by1) * 0.48 - 10);
        frontCtx.lineTo(bx1, by1);
        frontCtx.stroke();
      }
      frontCtx.restore();
    }
  }

  // 1.6 ไพ่ทุกคน + ไพ่จากกองจั่วถูกแรงโน้มถ่วงยืดบิด (Spaghettification) ดูดหายลงหลุมดำ
  const cardW = isMobile ? 38 : 48;
  const cardH = isMobile ? 54 : 68;

  if (elapsed >= 120 && elapsed <= 1340) {
    const p = Math.min(1, (elapsed - 120) / 1180);
    const eased = easeInCubic(p);

    for (const act of actors) {
      const src = resolveAnchor(act.srcSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (src.x + cx) / 2 + act.curveSign * (isMobile ? 84 : 130);
      const ctrlY = (src.y + cy) / 2 - 52;

      const bx = quadBezier(src.x, ctrlX, cx, eased);
      const by = quadBezier(src.y, ctrlY, cy, eased);
      const swirlR = Math.sin(p * Math.PI) * 38 * (1 - p);
      const x = bx + Math.cos(p * 12 + act.idx) * swirlR;
      const y = by + Math.sin(p * 12 + act.idx) * swirlR;

      const angleToCenter = Math.atan2(cy - y, cx - x);
      const scale = Math.max(0.12, 1.04 - eased * 0.9);
      const stretchX = 1 + eased * 1.35;
      const squashY = Math.max(0.32, 1 - eased * 0.55);
      const alpha = p > 0.88 ? (1 - p) / 0.12 : 1;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, cardW * 0.95 * scale, '#D946EF', alpha * 0.72, '#FFFFFF');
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

    for (let d = 0; d < 2; d += 1) {
      const dp = Math.max(0, Math.min(1, (elapsed - 260 - d * 130) / 860));
      if (dp <= 0 || dp >= 1) continue;
      const de = easeInCubic(dp);
      const dx = quadBezier(deckPos.x, deckPos.x + (d === 0 ? -56 : 56), cx, de);
      const dy = quadBezier(deckPos.y, deckPos.y - 52, cy, de);
      const sc = Math.max(0.14, 0.88 - de * 0.72);
      drawRuneCard(frontCtx, dx, dy, cardW * sc, cardH * sc, 'black_hole', 1 - de * 0.6, -dp * 5, 1 + de * 0.9, 1 - de * 0.4);
    }
  }

  // =========================================================================
  // เฟส 2: ซูเปอร์โนวาระเบิดแสงจากใจกลางหลุมดำ (1360 - 1880ms)
  // =========================================================================
  if (elapsed >= 1360 && elapsed <= 1880) {
    const bp = (elapsed - 1360) / 520;
    const be = easeOutQuart(bp);

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    drawCrispFlashBlink(frontCtx, cx, cy, Math.min(1, bp * 1.15), isMobile ? 190 : 250, '#7C3AED', '#F0ABFC');

    frontCtx.strokeStyle = '#F0ABFC';
    frontCtx.lineWidth = (1 - bp) * 9;
    frontCtx.globalAlpha = (1 - bp) * 0.95;
    frontCtx.beginPath();
    frontCtx.arc(cx, cy, 22 + be * (isMobile ? 210 : 300), 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = '#7DD3FC';
    frontCtx.lineWidth = (1 - bp) * 4.5;
    frontCtx.globalAlpha = (1 - bp) * 0.85;
    frontCtx.beginPath();
    frontCtx.arc(cx, cy, 12 + be * (isMobile ? 155 : 225), 0, Math.PI * 2);
    frontCtx.stroke();

    for (const sp of burstSparks) {
      const sx = cx + sp.dx * easeOutCubic(bp);
      const sy = cy + sp.dy * easeOutCubic(bp);
      drawGlowSprite(frontCtx, sx, sy, sp.size * (2 - bp * 0.8), sp.color, (1 - bp) * 0.96);
    }

    frontCtx.restore();
  }

  // =========================================================================
  // เฟส 3: หลุมดำคายไพ่สุ่มใหม่พุ่งโค้งกลับเข้ามือทุกคน (1480 - 2540ms)
  // =========================================================================
  if (elapsed >= 1480) {
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    for (const act of actors) {
      const dst = resolveAnchor(act.dstSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (cx + dst.x) / 2 - act.curveSign * (isMobile ? 68 : 110);
      const ctrlY = (cy + dst.y) / 2 - 50;

      if (elapsed <= 2140) {
        const p = Math.min(1, (elapsed - 1480) / 660);
        const headT = easeOutCubic(p);
        const tailT = easeOutCubic(Math.max(0, p - 0.42));

        frontCtx.strokeStyle = '#E879F9';
        frontCtx.lineWidth = 7;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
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
        const sc = 0.45 + headT * 0.55;

        drawGlowSprite(frontCtx, hx, hy, 30 * sc, '#7DD3FC', 0.94, '#FFFFFF');
        drawStarSprite(frontCtx, hx, hy, 24 * sc, '#FFFFFF', 0.98, p * 6.5);
        frontCtx.restore();

        drawRuneCard(
          frontCtx,
          hx,
          hy,
          cardW * sc,
          cardH * sc,
          'black_hole',
          p > 0.86 ? (1 - p) / 0.14 : 0.96,
          (1 - p) * 2.4,
          1,
          1
        );

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      }

      if (elapsed >= 2060 && elapsed <= 2540) {
        drawCrispFlashBlink(
          frontCtx,
          dst.x,
          dst.y,
          (elapsed - 2060) / 480,
          96,
          '#6C3CE9',
          '#7DD3FC'
        );
      }
    }

    frontCtx.restore();
  }
}