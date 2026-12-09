import {
  drawGlowSprite,
  drawStarSprite,
  drawBerrySprite,
  drawStormCardSprite
} from './vfxSprites';

const FRUIT_STORM_THEMES = {
  hearts: { colorA: '#E55362', colorB: '#FF9AA8', wind: '#FFD1D8' },
  diamonds: { colorA: '#D9548B', colorB: '#FF94C6', wind: '#FFD6EA' },
  clubs: { colorA: '#3B7FB8', colorB: '#7FD1FF', wind: '#D4EEFF' },
  spades: { colorA: '#6A4FA3', colorB: '#C5A6FF', wind: '#E5D8FF' }
};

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

/**
 * สร้างสถานะแอนิเมชันพายุหมุนเบอร์รี่ (2.75 วิ)
 * - 0.00 - 1.50s: พายุหมุนรอบโต๊ะ + ผลเบอร์รี่ลอยเคว้งคว้าง + การ์ดเบอร์รี่ทุกใบของทุกคนลอยวนรอบโต๊ะ
 * - 1.50 - 1.92s: การ์ดทุกใบลอยขึ้นไปรวมตัวกันเหนือกลางโต๊ะ
 * - 1.92 - 2.12s: การ์ดแตกสลายเป็นอนูเวทมนตร์สว่างวาบ
 * - 2.02 - 2.72s: อนูเวทพุ่งกลับเข้ามือทุกคนตามจำนวนเดิม
 */
export function createBerryStormEffect({
  suit = 'hearts',
  participants = [],
  mySeatIndex = -1,
  myNewCardIds = [],
  isMobile = false
} = {}) {
  const theme = FRUIT_STORM_THEMES[suit] || FRUIT_STORM_THEMES.hearts;

  // ผลเบอร์รี่ลอยเคว้งคว้างรอบโต๊ะเต็มไปหมด
  const berryCount = isMobile ? 22 : 34;
  const berries = Array.from({ length: berryCount }, (_, i) => {
    const depth = 0.55 + (i % 5) * 0.16;
    return {
      startAng: (Math.PI * 2 * i) / berryCount + (Math.random() - 0.5) * 0.35,
      angularSpeed: (2.2 + (i % 4) * 0.55) * Math.PI,
      radiusScale: 0.42 + Math.random() * 0.72,
      yOffset: (Math.random() - 0.5) * 120,
      bobAmp: 12 + Math.random() * 24,
      bobFreq: 4 + Math.random() * 4,
      size: (isMobile ? 20 : 24) * depth,
      spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4),
      depth
    };
  });

  // แถบลมพายุหมุนรอบโต๊ะ 6 ชั้น
  const windBands = Array.from({ length: 6 }, (_, i) => ({
    radiusScale: 0.5 + i * 0.13,
    yShift: (i - 2.5) * 24,
    startAng: (i * Math.PI) / 3,
    speed: 3.1 + i * 0.35,
    arcLen: 1.35 + (i % 3) * 0.35,
    width: 2.2 + (i % 3) * 1.4
  }));

  // สร้างการ์ดลอยวนตามจำนวนไพ่เบอร์รี่จริงของแต่ละคน
  const cardTokens = [];
  let globalIdx = 0;

  for (const p of participants) {
    const count = Math.max(0, Number(p.count) || 0);
    const isMe = p.seatIndex === mySeatIndex;
    const baseSelector = isMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${p.seatIndex}"]`;

    for (let k = 0; k < count; k += 1) {
      const returnCardId = isMe && Array.isArray(myNewCardIds) ? myNewCardIds[k] : null;
      cardTokens.push({
        id: globalIdx,
        seatIndex: p.seatIndex,
        isMe,
        sourceSelector: baseSelector,
        returnSelector: returnCardId ? `[data-card-id="${returnCardId}"]` : baseSelector,
        fallbackX: window.innerWidth * 0.5,
        fallbackY: isMe ? window.innerHeight * 0.84 : window.innerHeight * 0.25,
        orbitPhase: (globalIdx * Math.PI * 2) / Math.max(1, participants.reduce((s, x) => s + (x.count || 0), 0)),
        orbitRadiusScale: 0.62 + (globalIdx % 3) * 0.16,
        orbitHeight: -26 + (globalIdx % 4) * 16,
        orbitSpeed: 2.35 * Math.PI,
        curveSign: globalIdx % 2 === 0 ? 1 : -1,
        returnDelay: Math.min(180, globalIdx * 36)
      });
      globalIdx += 1;
    }
  }

  // ละอองเวทแตกสลายกลางจุดรวมเหนือโต๊ะ
  const burstCount = isMobile ? 28 : 42;
  const dissolveSparks = Array.from({ length: burstCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.25;
    const dist = 36 + Math.random() * 120;
    return {
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      size: 4 + Math.random() * 5,
      color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.colorA : theme.colorB
    };
  });

  return {
    kind: 'berry_storm',
    startTime: performance.now(),
    duration: cardTokens.length > 0 ? 2760 : 1850,
    suit,
    colorA: theme.colorA,
    colorB: theme.colorB,
    windColor: theme.wind,
    berries,
    windBands,
    cardTokens,
    dissolveSparks,
    isMobile
  };
}

export function renderBerryStormEffect(ctx, fx, elapsed, now, resolveAnchor, drawCrispFlashBlink) {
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

  // จุดศูนย์กลางโต๊ะ และจุดรวมการ์ดเหนือโต๊ะ / เหนือศีรษะ
  const tableX = (deckPos.x + discardPos.x) / 2;
  const tableY = (deckPos.y + discardPos.y) / 2;
  const nexusX = tableX;
  const nexusY = Math.max(window.innerHeight * 0.19, tableY - Math.min(138, window.innerHeight * 0.18));

  const rxBase = Math.min(window.innerWidth * 0.44, 295);
  const ryBase = Math.min(window.innerHeight * 0.24, 170);
  const { suit, colorA, colorB, windColor, berries, windBands, cardTokens, dissolveSparks, isMobile } = fx;

  // =========================================================================
  // 1) กระแสลมพายุหมุนรอบโต๊ะ (0 - 2050ms) — เหมือนนั่งอยู่ท่ามกลางพายุ
  // =========================================================================
  if (elapsed < 2050) {
    const windFade =
      elapsed < 220
        ? elapsed / 220
        : elapsed > 1650
          ? Math.max(0, 1 - (elapsed - 1650) / 400)
          : 1;
    const collapse = elapsed > 1500 ? easeInOutCubic(Math.min(1, (elapsed - 1500) / 420)) : 0;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const band of windBands) {
      const curCx = tableX + (nexusX - tableX) * collapse;
      const curCy = tableY + band.yShift * (1 - collapse) + (nexusY - tableY) * collapse;
      const rx = rxBase * band.radiusScale * (1 - collapse * 0.72);
      const ry = ryBase * band.radiusScale * (1 - collapse * 0.65);
      const startA = band.startAng + (elapsed / 1000) * band.speed;

      ctx.strokeStyle = band.width > 3 ? colorB : windColor;
      ctx.lineWidth = band.width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = windFade * 0.52;
      ctx.beginPath();
      ctx.ellipse(curCx, curCy, Math.max(12, rx), Math.max(8, ry), 0, startA, startA + band.arcLen);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1, band.width * 0.42);
      ctx.globalAlpha = windFade * 0.42;
      ctx.beginPath();
      ctx.ellipse(
        curCx,
        curCy,
        Math.max(12, rx),
        Math.max(8, ry),
        0,
        startA + 0.15,
        startA + band.arcLen * 0.75
      );
      ctx.stroke();
    }

    // วงแสงพายุหมุนอ่อนๆ รอบจุดศูนย์กลางโต๊ะ
    drawGlowSprite(ctx, tableX, tableY, rxBase * 0.78, colorA, windFade * 0.22, colorB);
    ctx.restore();
  }

  // =========================================================================
  // 2) ผลเบอร์รี่ชนิดนั้นลอยหมุนเคว้งคว้างรอบโต๊ะ (0 - 2150ms)
  // =========================================================================
  if (elapsed < 2150) {
    const tSec = elapsed / 1000;
    const fadeIn = Math.min(1, elapsed / 220);
    const gatherP = elapsed > 1500 ? easeInOutCubic(Math.min(1, (elapsed - 1500) / 420)) : 0;
    const fadeOut = elapsed > 1900 ? Math.max(0, 1 - (elapsed - 1900) / 250) : 1;

    for (const b of berries) {
      const ang = b.startAng + tSec * b.angularSpeed;
      const orbX = tableX + Math.cos(ang) * (rxBase * b.radiusScale * (1 - gatherP * 0.88));
      const orbY =
        tableY +
        Math.sin(ang) * (ryBase * b.radiusScale * (1 - gatherP * 0.85)) +
        (b.yOffset + Math.sin(tSec * b.bobFreq + b.startAng) * b.bobAmp) * (1 - gatherP);

      const x = orbX + (nexusX - orbX) * gatherP;
      const y = orbY + (nexusY - orbY) * gatherP;
      const depthScale = 0.84 + (Math.sin(ang) + 1) * 0.16;
      const sz = b.size * depthScale * (1 - gatherP * 0.35);

      drawBerrySprite(ctx, x, y, sz, suit, fadeIn * fadeOut * 0.94, tSec * b.spinSpeed);
    }
  }

  // =========================================================================
  // 3) การ์ดเบอร์รี่ทุกใบของทุกคน:
  //    - 0.00 - 0.32s: พุ่งลอยออกจากมือ/ที่นั่งเข้าสู่วงพายุ
  //    - 0.32 - 1.50s: ลอยหมุนวนรอบโต๊ะท่ามกลางพายุครบ 1.5 วิ
  //    - 1.50 - 1.92s: ลอยพุ่งขึ้นไปรวมตัวกันเหนือกลางโต๊ะ
  // =========================================================================
  if (cardTokens.length > 0 && elapsed <= 1980) {
    const tSec = elapsed / 1000;
    const cardW = isMobile ? 34 : 44;
    const cardH = isMobile ? 49 : 64;

    for (const tok of cardTokens) {
      const src = resolveAnchor(tok.sourceSelector, tok.fallbackX, tok.fallbackY, now);
      const ang = tok.orbitPhase + tSec * tok.orbitSpeed;
      const orbX = tableX + Math.cos(ang) * (rxBase * tok.orbitRadiusScale);
      const orbY = tableY + Math.sin(ang) * (ryBase * tok.orbitRadiusScale) + tok.orbitHeight;

      let x = orbX;
      let y = orbY;
      let scale = 1;
      let alpha = 1;
      let tilt = Math.sin(ang) * 0.34;
      let flipX = Math.max(0.28, Math.abs(Math.cos(ang * 1.4)));

      if (elapsed < 320) {
        // ลอยขึ้นจากมือ/ที่นั่งเข้าสู่วงพายุ
        const lp = easeOutCubic(elapsed / 320);
        x = src.x + (orbX - src.x) * lp;
        y = src.y + (orbY - src.y) * lp - Math.sin(lp * Math.PI) * 34;
        scale = 0.72 + lp * 0.28;
        alpha = Math.min(1, lp * 1.35);
      } else if (elapsed > 1500) {
        // พุ่งหมุนเกลียวขึ้นไปรวมกันเหนือกลางโต๊ะ (1500 - 1920ms)
        const gp = easeInOutCubic(Math.min(1, (elapsed - 1500) / 420));
        const swirlR = (1 - gp) * 58;
        const swirlA = ang + gp * Math.PI * 2.2;
        const targetX = nexusX + Math.cos(swirlA) * swirlR;
        const targetY = nexusY + Math.sin(swirlA) * (swirlR * 0.55);

        x = orbX + (targetX - orbX) * gp;
        y = orbY + (targetY - orbY) * gp - Math.sin(gp * Math.PI) * 26;
        scale = 1 - gp * 0.34;
        alpha = elapsed > 1880 ? Math.max(0, 1 - (elapsed - 1880) / 100) : 1;
        tilt = (1 - gp) * tilt + gp * 0.8;
        flipX = 0.4 + 0.6 * Math.abs(Math.cos(gp * Math.PI * 3));
      }

      // เงาเรืองแสงหลังการ์ด
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlowSprite(ctx, x, y, cardW * 0.82 * scale, colorB, alpha * 0.55, '#FFFFFF');
      ctx.restore();

      drawStormCardSprite(ctx, x, y, cardW * scale, cardH * scale, suit, alpha, tilt, flipX);
    }
  }

  // =========================================================================
  // 4) จุดรวมเหนือโต๊ะ + สลายการ์ดเป็นอนูเวท (1620 - 2280ms)
  // =========================================================================
  if (cardTokens.length > 0 && elapsed >= 1620 && elapsed <= 2280) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // วงแหวนรวบรวมพลังเหนือโต๊ะก่อนแตกสลาย (1620 - 1920ms)
    if (elapsed < 1920) {
      const cp = (elapsed - 1620) / 300;
      const ringR = 72 * (1 - easeOutCubic(cp)) + 14;
      ctx.globalAlpha = cp * 0.88;
      ctx.strokeStyle = colorB;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(nexusX, nexusY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      drawGlowSprite(ctx, nexusX, nexusY, 26 + cp * 42, colorA, cp * 0.85, '#FFFFFF');
      drawStarSprite(ctx, nexusX, nexusY, 22 + cp * 24, '#FFFFFF', cp * 0.95, cp * 5);
    }

    // ระเบิดสลายไพ่ทุกใบกลายเป็นอนูเวทมนตร์ (1900 - 2280ms)
    if (elapsed >= 1900) {
      const bp = (elapsed - 1900) / 380;
      drawCrispFlashBlink(ctx, nexusX, nexusY, Math.min(1, bp * 1.15), 132, colorA, colorB);

      const se = easeOutCubic(bp);
      for (const sp of dissolveSparks) {
        const sx = nexusX + sp.dx * se;
        const sy = nexusY + sp.dy * se;
        drawGlowSprite(ctx, sx, sy, sp.size * (1.8 - bp * 0.7), sp.color, (1 - bp) * 0.95);
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // 5) อนูเวทมนตร์พุ่งกลับเข้ามือแต่ละคนตามจำนวนเดิม (1980 - 2740ms)
  // =========================================================================
  if (cardTokens.length > 0 && elapsed >= 1980) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const tok of cardTokens) {
      const localElapsed = elapsed - (1980 + tok.returnDelay);
      if (localElapsed < 0) continue;

      const travelDur = 460;
      const ret = resolveAnchor(tok.returnSelector, tok.fallbackX, tok.fallbackY, now);
      const ctrlX = (nexusX + ret.x) / 2 + tok.curveSign * (isMobile ? 64 : 96);
      const ctrlY = (nexusY + ret.y) / 2 - 42;

      if (localElapsed <= travelDur) {
        const p = localElapsed / travelDur;
        const headT = easeInOutCubic(p);
        const tailT = easeInOutCubic(Math.max(0, p - 0.42));

        // หางอนูเวทพุ่งกลับเข้ามือ
        ctx.strokeStyle = colorB;
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
        ctx.beginPath();
        const segs = 10;
        for (let s = 0; s <= segs; s += 1) {
          const st = tailT + ((headT - tailT) * s) / segs;
          const px = quadBezier(nexusX, ctrlX, ret.x, st);
          const py = quadBezier(nexusY, ctrlY, ret.y, st);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // กลุ่มอนูเวท 4 เม็ดวิ่งตามกันลงช่องการ์ด
        for (let m = 0; m < 4; m += 1) {
          const mt = Math.max(0, headT - m * 0.065);
          const mx = quadBezier(nexusX, ctrlX + (m - 1.5) * 14, ret.x, mt);
          const my = quadBezier(nexusY, ctrlY + (m - 1.5) * 10, ret.y, mt);
          const col = m === 0 ? '#FFFFFF' : m % 2 === 0 ? colorA : colorB;
          drawGlowSprite(ctx, mx, my, 15 - m * 2.5, col, 0.94);
        }

        const hx = quadBezier(nexusX, ctrlX, ret.x, headT);
        const hy = quadBezier(nexusY, ctrlY, ret.y, headT);
        drawStarSprite(ctx, hx, hy, 18, '#FFFFFF', 0.96, p * 6);
      }

      // แสงวาบต้อนรับตอนอนูเวทแตะมือเพื่อประกอบการ์ดใบใหม่ (360 - 720ms)
      if (localElapsed >= 360 && localElapsed <= 720) {
        drawCrispFlashBlink(ctx, ret.x, ret.y, (localElapsed - 360) / 360, 74, colorA, colorB);
      }
    }

    ctx.restore();
  }
}