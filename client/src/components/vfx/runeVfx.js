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

/**
 * Pre-bake การ์ดอักขระเรืองแสงบน Offscreen Canvas (64x92) สำหรับบินข้ามโต๊ะที่ 60 FPS
 */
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
    bg.addColorStop(0, '#261447');
    bg.addColorStop(0.55, '#4A1F8A');
    bg.addColorStop(1, '#140B29');
  } else {
    bg.addColorStop(0, '#FFFDF2');
    bg.addColorStop(0.5, '#EAFBF5');
    bg.addColorStop(1, '#FDECC8');
  }

  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 12);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isHole ? '#D946EF' : '#D49A2A';
  ctx.stroke();

  traceRoundedRect(ctx, 9, 9, w - 18, h - 18, 8);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = isHole ? 'rgba(125, 211, 252, 0.85)' : 'rgba(42, 157, 143, 0.78)';
  ctx.stroke();

  // วงแหวนอักขระตรงกลางการ์ด
  ctx.strokeStyle = isHole ? '#E879F9' : '#2A9D8F';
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

function drawRuneCard(ctx, x, y, w, h, variant, alpha = 1, rotation = 0, scaleX = 1) {
  if (alpha <= 0.01 || w <= 1 || h <= 1) return;
  const sprite = getRuneCardSprite(variant);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  if (rotation !== 0) ctx.rotate(rotation);
  if (scaleX !== 1) ctx.scale(scaleX, 1);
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
// 1) 🌀 วงเวียนสลับไพ่ (Arcane Carousel — 2.28 วิ)
//    วงแหวนทอง-มรกตหมุนควงกลางโต๊ะ ไพ่ทุกคนลอยเป็นวงกลมส่งข้ามโต๊ะพร้อมกัน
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

  // 1) วงแหวนมหาเวทสีทอง-มรกตหมุนควงกลางโต๊ะ
  if (ringAlpha > 0.01) {
    bgCtx.save();
    bgCtx.globalCompositeOperation = 'lighter';
    drawGlowSprite(bgCtx, cx, cy, rx * 0.92, '#2A9D8F', ringAlpha * 0.26, '#FEF5D6');
    bgCtx.restore();

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    // วงนอกสีทอง
    frontCtx.strokeStyle = '#D49A2A';
    frontCtx.lineWidth = isMobile ? 3 : 4;
    frontCtx.globalAlpha = ringAlpha * 0.82;
    frontCtx.beginPath();
    frontCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    frontCtx.stroke();

    // วงในสีมรกตประหมุนตามทิศส่งไพ่
    frontCtx.strokeStyle = '#4DE1B0';
    frontCtx.lineWidth = 2.4;
    frontCtx.globalAlpha = ringAlpha * 0.72;
    for (let seg = 0; seg < 6; seg += 1) {
      const a0 = tSec * dirSign * 3.1 + (seg * Math.PI) / 3;
      frontCtx.beginPath();
      frontCtx.ellipse(cx, cy, rx * 0.84, ry * 0.84, 0, a0, a0 + 0.62);
      frontCtx.stroke();
    }

    // ละอองดาวสีทอง-มรกตหมุนวนรอบวงแหวน
    for (const m of motes) {
      const a = m.startAng + tSec * m.speed;
      const mx = cx + Math.cos(a) * rx * m.rScale;
      const my = cy + Math.sin(a) * ry * m.rScale;
      drawGlowSprite(frontCtx, mx, my, m.size * 2.4, m.color, ringAlpha * 0.88);
    }

    frontCtx.restore();
  }

  // 2) ไพ่ของทุกคนลอยออกจากมือ -> หมุนเป็นวงกลมตามทิศสุ่ม -> พุ่งลงมือผู้รับ
  const cardW = isMobile ? 38 : 48;
  const cardH = isMobile ? 54 : 68;

  for (const item of items) {
    const src = resolveAnchor(item.fromSelector, window.innerWidth * 0.5, item.fromFallbackY, now);
    const dst = resolveAnchor(item.toSelector, window.innerWidth * 0.5, item.toFallbackY, now);

    const startAng = Math.atan2((src.y - cy) / Math.max(1, ry), (src.x - cx) / Math.max(1, rx));
    const endAngRaw = Math.atan2((dst.y - cy) / Math.max(1, ry), (dst.x - cx) / Math.max(1, rx));

    // คำนวณมุมกวาดให้หมุนวนไปในทิศทางที่สุ่มได้จริง (+1 รอบเต็มเพื่อความอลังการ)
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
        // ลอยขึ้นจากมือเข้าสู่วงแหวน
        const lp = easeOutCubic(elapsed / 340);
        x = src.x + (orbStartX - src.x) * lp;
        y = src.y + (orbStartY - src.y) * lp - Math.sin(lp * Math.PI) * 32;
        scale = 0.78 + lp * 0.24;
        rot = dirSign * lp * 0.35;
      } else if (elapsed <= 1620) {
        // บินหมุนเป็นวงกลมตามทิศทางวงแหวน
        const op = easeInOutCubic((elapsed - 340) / 1280);
        const curAng = startAng + deltaAng * op;
        x = cx + Math.cos(curAng) * rx;
        y = cy + Math.sin(curAng) * ry - Math.sin(op * Math.PI) * 18;
        scale = 0.94 + Math.sin(op * Math.PI) * 0.16;
        rot = Math.cos(curAng) * 0.35;

        // หางริบบิ้นแสงสีทอง-มรกตตามหลังการ์ด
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
        // พุ่งลงจากวงแหวนเข้ามือเพื่อนผู้รับ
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
        0.55 + 0.45 * Math.abs(Math.cos(tSec * 4 + item.idx))
      );
    }

    // แสงวาบตอนไพ่ลงมือผู้รับ (1860 - 2260ms)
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
// 2) 🕳️ หลุมดำดูดไพ่ (Arcane Black Hole — 2.34 วิ)
//    วังวนสีม่วงดำเปิดกลางโต๊ะ ดูดแสงและไพ่ทุกคนลงหลุม -> ระเบิดคายไพ่ใหม่คืนมือ
// =============================================================================
export function createRuneBlackHoleEffect({
  seatIndices = [],
  mySeatIndex = -1,
  myReceivedCardId = null,
  isMobile = false
} = {}) {
  const swirlCount = isMobile ? 28 : 44;
  const swirlMotes = Array.from({ length: swirlCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / swirlCount + Math.random() * 0.3,
    maxR: (isMobile ? 110 : 175) + Math.random() * (isMobile ? 85 : 135),
    speed: 0.72 + (i % 4) * 0.22,
    phaseOffset: Math.random(),
    size: 3 + Math.random() * 4.2,
    color: i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#7DD3FC' : i % 2 === 0 ? '#D946EF' : '#6C3CE9'
  }));

  const burstCount = isMobile ? 30 : 46;
  const burstSparks = Array.from({ length: burstCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.25;
    const dist = 52 + Math.random() * (isMobile ? 120 : 175);
    return {
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      size: 4 + Math.random() * 4.5,
      color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#D946EF' : '#7DD3FC'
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
    duration: 2340,
    actors,
    swirlMotes,
    burstSparks,
    isMobile
  };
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
  const { x: cx, y: cy, deckPos } = resolveTableCenter(resolveAnchor, now);
  const { actors, swirlMotes, burstSparks, isMobile } = fx;
  const tSec = elapsed / 1000;

  // =========================================================================
  // เฟส 1: วังวนหลุมดำสีม่วงดำเปิดกลางโต๊ะ ดูดแสงและไพ่ลงหลุม (0 - 1260ms)
  // =========================================================================
  if (elapsed <= 1300) {
    const openP = easeOutCubic(Math.min(1, elapsed / 260));
    const collapseP = elapsed > 1080 ? Math.min(1, (elapsed - 1080) / 220) : 0;
    const coreR = (isMobile ? 42 : 56) * openP * (1 - collapseP * 0.82);

    // 1.1 วงแหวนแสง Accretion Disk รอบหลุมดำ
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    drawGlowSprite(frontCtx, cx, cy, coreR * 3.1, '#6C3CE9', (1 - collapseP) * 0.72, '#D946EF');

    for (let ring = 0; ring < 3; ring += 1) {
      const rr = coreR * (1.35 + ring * 0.42);
      const a0 = -tSec * (5.2 - ring * 0.9) + ring * 1.9;
      frontCtx.strokeStyle = ring === 0 ? '#FFFFFF' : ring === 1 ? '#E879F9' : '#7DD3FC';
      frontCtx.lineWidth = 4 - ring * 0.9;
      frontCtx.globalAlpha = (1 - collapseP) * (0.85 - ring * 0.16);
      frontCtx.beginPath();
      frontCtx.ellipse(cx, cy, Math.max(4, rr * 1.2), Math.max(3, rr * 0.68), 0.16, a0, a0 + 3.4);
      frontCtx.stroke();
    }

    // 1.2 ละอองแสงรอบโต๊ะถูกดูดหมุนเกลียวเข้าสู่หลุมดำ
    for (const m of swirlMotes) {
      const cyc = (tSec * m.speed + m.phaseOffset) % 1;
      const inv = 1 - easeInCubic(cyc);
      const ang = m.startAng - cyc * Math.PI * 3.2;
      const r = inv * m.maxR * (1 - collapseP * 0.7);
      const mx = cx + Math.cos(ang) * r;
      const my = cy + Math.sin(ang) * r * 0.72;
      const alpha = Math.sin(cyc * Math.PI) * (1 - collapseP) * 0.92;
      drawGlowSprite(frontCtx, mx, my, m.size * (1.2 + inv), m.color, alpha);
    }

    frontCtx.restore();

    // 1.3 แกนหลุมดำมืดสนิทตรงกลาง + ขอบม่วงเรือง
    if (coreR > 3) {
      frontCtx.save();
      const holeGrad = frontCtx.createRadialGradient(cx, cy, coreR * 0.25, cx, cy, coreR * 1.22);
      holeGrad.addColorStop(0, '#05020C');
      holeGrad.addColorStop(0.68, '#0D0620');
      holeGrad.addColorStop(0.88, '#6C3CE9');
      holeGrad.addColorStop(1, 'rgba(217, 70, 239, 0)');
      frontCtx.fillStyle = holeGrad;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 1.22, 0, Math.PI * 2);
      frontCtx.fill();

      frontCtx.strokeStyle = '#F0ABFC';
      frontCtx.lineWidth = 2.2;
      frontCtx.globalAlpha = (1 - collapseP) * 0.9;
      frontCtx.beginPath();
      frontCtx.arc(cx, cy, coreR * 0.82, 0, Math.PI * 2);
      frontCtx.stroke();
      frontCtx.restore();
    }
  }

  // 1.4 ไพ่ทุกคน + ไพ่จากกองจั่วพุ่งโค้งเกลียวถูกกลืนลงหลุมดำ (120 - 1180ms)
  const cardW = isMobile ? 38 : 48;
  const cardH = isMobile ? 54 : 68;

  if (elapsed >= 100 && elapsed <= 1200) {
    const p = Math.min(1, (elapsed - 100) / 1060);
    const eased = easeInCubic(p);

    for (const act of actors) {
      const src = resolveAnchor(act.srcSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (src.x + cx) / 2 + act.curveSign * (isMobile ? 76 : 115);
      const ctrlY = (src.y + cy) / 2 - 48;

      const bx = quadBezier(src.x, ctrlX, cx, eased);
      const by = quadBezier(src.y, ctrlY, cy, eased);
      const swirlR = Math.sin(p * Math.PI) * 32 * (1 - p);
      const x = bx + Math.cos(p * 11 + act.idx) * swirlR;
      const y = by + Math.sin(p * 11 + act.idx) * swirlR;

      const scale = Math.max(0.14, 1.02 - eased * 0.88);
      const alpha = p > 0.88 ? (1 - p) / 0.12 : 1;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x, y, cardW * 0.88 * scale, '#D946EF', alpha * 0.68, '#FFFFFF');
      frontCtx.restore();

      drawRuneCard(frontCtx, x, y, cardW * scale, cardH * scale, 'black_hole', alpha, p * 5.2, 1);
    }

    // ไพ่จากกองจั่ว 2 ใบถูกดูดลงหลุมมายำรวมด้วย
    for (let d = 0; d < 2; d += 1) {
      const dp = Math.max(0, Math.min(1, (elapsed - 240 - d * 120) / 760));
      if (dp <= 0 || dp >= 1) continue;
      const de = easeInCubic(dp);
      const dx = quadBezier(deckPos.x, deckPos.x + (d === 0 ? -48 : 48), cx, de);
      const dy = quadBezier(deckPos.y, deckPos.y - 46, cy, de);
      const sc = Math.max(0.16, 0.86 - de * 0.7);
      drawRuneCard(frontCtx, dx, dy, cardW * sc, cardH * sc, 'black_hole', 1 - de * 0.6, -dp * 4.5, 1);
    }
  }

  // =========================================================================
  // เฟส 2: ระเบิดแสงจากหลุมดำ (1220 - 1680ms)
  // =========================================================================
  if (elapsed >= 1220 && elapsed <= 1680) {
    const bp = (elapsed - 1220) / 460;
    const be = easeOutQuart(bp);

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    drawCrispFlashBlink(frontCtx, cx, cy, Math.min(1, bp * 1.15), 175, '#6C3CE9', '#E879F9');

    // คลื่นกระแทก 2 ชั้น
    frontCtx.strokeStyle = '#E879F9';
    frontCtx.lineWidth = (1 - bp) * 7.5;
    frontCtx.globalAlpha = (1 - bp) * 0.92;
    frontCtx.beginPath();
    frontCtx.arc(cx, cy, 18 + be * (isMobile ? 165 : 230), 0, Math.PI * 2);
    frontCtx.stroke();

    frontCtx.strokeStyle = '#7DD3FC';
    frontCtx.lineWidth = (1 - bp) * 4;
    frontCtx.globalAlpha = (1 - bp) * 0.8;
    frontCtx.beginPath();
    frontCtx.arc(cx, cy, 10 + be * (isMobile ? 120 : 170), 0, Math.PI * 2);
    frontCtx.stroke();

    for (const sp of burstSparks) {
      const sx = cx + sp.dx * easeOutCubic(bp);
      const sy = cy + sp.dy * easeOutCubic(bp);
      drawGlowSprite(frontCtx, sx, sy, sp.size * (1.8 - bp * 0.7), sp.color, (1 - bp) * 0.95);
    }

    frontCtx.restore();
  }

  // =========================================================================
  // เฟส 3: หลุมดำคายไพ่สุ่มใหม่พุ่งโค้งกลับเข้ามือทุกคน (1320 - 2320ms)
  // =========================================================================
  if (elapsed >= 1320) {
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    for (const act of actors) {
      const dst = resolveAnchor(act.dstSelector, window.innerWidth * 0.5, act.fallbackY, now);
      const ctrlX = (cx + dst.x) / 2 - act.curveSign * (isMobile ? 64 : 102);
      const ctrlY = (cy + dst.y) / 2 - 48;

      if (elapsed <= 1940) {
        const p = Math.min(1, (elapsed - 1320) / 620);
        const headT = easeOutCubic(p);
        const tailT = easeOutCubic(Math.max(0, p - 0.42));

        // ลำแสงม่วง-ฟ้าพุ่งนำไพ่ใหม่คืนมือ
        frontCtx.strokeStyle = '#D946EF';
        frontCtx.lineWidth = 6.5;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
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

        drawGlowSprite(frontCtx, hx, hy, 28 * sc, '#7DD3FC', 0.92, '#FFFFFF');
        drawStarSprite(frontCtx, hx, hy, 22 * sc, '#FFFFFF', 0.96, p * 6);
        frontCtx.restore();

        drawRuneCard(frontCtx, hx, hy, cardW * sc, cardH * sc, 'black_hole', p > 0.86 ? (1 - p) / 0.14 : 0.95, (1 - p) * 2.2, 1);

        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
      }

      if (elapsed >= 1860 && elapsed <= 2320) {
        drawCrispFlashBlink(
          frontCtx,
          dst.x,
          dst.y,
          (elapsed - 1860) / 460,
          90,
          '#6C3CE9',
          '#7DD3FC'
        );
      }
    }

    frontCtx.restore();
  }
}