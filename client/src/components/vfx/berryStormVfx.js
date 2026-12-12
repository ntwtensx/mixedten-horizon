import {
  drawGlowSprite,
  drawMistSprite,
  drawStarSprite,
  drawBerrySprite,
  drawStormCardSprite
} from './vfxSprites';

const FRUIT_STORM_THEMES = {
  hearts: {
    colorA: '#E55362',
    colorB: '#FF9AA8',
    wind: '#FFD1D8',
    funnelDark: '#3A2431',
    funnelMid: '#7A384A'
  },
  diamonds: {
    colorA: '#D9548B',
    colorB: '#FF94C6',
    wind: '#FFD6EA',
    funnelDark: '#362238',
    funnelMid: '#763661'
  },
  clubs: {
    colorA: '#3B7FB8',
    colorB: '#7FD1FF',
    wind: '#D4EEFF',
    funnelDark: '#1E2C42',
    funnelMid: '#345882'
  },
  spades: {
    colorA: '#6A4FA3',
    colorB: '#C5A6FF',
    wind: '#E5D8FF',
    funnelDark: '#26203D',
    funnelMid: '#513D7C'
  }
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
 * พายุทอนาโดเบอร์รี่โหมกระหน่ำ (~5.25 วินาที):
 * - 0.00 - 0.40s: ท้องฟ้าหม่น + กรวยทอนาโดก่อตัวด้านหลังโต๊ะ + การ์ดเบอร์รี่ทุกคนลอยขึ้น
 * - 0.40 - 3.70s: พายุทอนาโดลูกใหญ่พัดอ้อมหลังผู้เล่น (backCtx) และเหวี่ยงเฉี่ยวหน้าโต๊ะ (frontCtx) พร้อมเบอร์รี่ 52-84 ลูก
 * - 3.70 - 4.30s: บีบกรวยพายุขึ้นไปรวมตัวกันเหนือศีรษะกลางโต๊ะ
 * - 4.30 - 4.65s: ระเบิดสลายการ์ดทั้งหมดเป็นอนูเวทมนตร์
 * - 4.45 - 5.25s: อนูเวทพุ่งกลับเข้ามือแต่ละคนตามจำนวนเดิมแล้วประกอบการ์ดใหม่
 */
export function createBerryStormEffect({
  suit = 'hearts',
  participants = [],
  discardCount = 0,
  mySeatIndex = -1,
  myNewCardIds = [],
  isMobile = false,
  liteMode = false
} = {}) {
  const theme = FRUIT_STORM_THEMES[suit] || FRUIT_STORM_THEMES.hearts;
  const pScale = liteMode ? 0.35 : 1;

  // ผลเบอร์รี่จำนวนมากลอยหมุนว่อนทั้งด้านหลังผู้เล่นและเฉี่ยวหน้าจอ (ลด 65% ใน Lite Mode)
  const berryCount = Math.max(12, Math.round((isMobile ? 52 : 84) * pScale));
  const berries = Array.from({ length: berryCount }, (_, i) => {
    const tier = i % 5; // 0-4 กระจายความสูงตั้งแต่พื้นโต๊ะจนเหนือศีรษะ
    const depth = 0.52 + (i % 6) * 0.17;
    return {
      startAng: (Math.PI * 2 * i) / berryCount + (Math.random() - 0.5) * 0.42,
      angularSpeed: (2.35 + (i % 5) * 0.52) * Math.PI,
      radiusScale: 0.48 + Math.random() * 0.78,
      yOffset: (tier - 2.3) * (isMobile ? 46 : 62) + (Math.random() - 0.5) * 44,
      bobAmp: 14 + Math.random() * 28,
      bobFreq: 4.5 + Math.random() * 4.5,
      size: (isMobile ? 19 : 24) * depth,
      spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (4.2 + Math.random() * 5.2),
      hasTrail: i % 3 === 0
    };
  });

  // แถบลมพายุกรรโชก (แยกวาดครึ่งหลังผู้เล่น และครึ่งหน้าโต๊ะ)
  const windBandCount = Math.max(4, Math.round((isMobile ? 11 : 15) * pScale));
  const windBands = Array.from({ length: windBandCount }, (_, i) => {
    const ratio = i / Math.max(1, windBandCount - 1);
    return {
      radiusScale: 0.46 + ratio * 0.78,
      yShift: (ratio - 0.56) * (isMobile ? 250 : 330),
      startAng: i * 1.15,
      speed: 3.6 + (i % 5) * 0.65,
      arcLen: 0.85 + (i % 4) * 0.28,
      width: 2.2 + (i % 4) * 1.6,
      tint: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.wind : theme.colorB
    };
  });

  // ชั้นหมอกพายุในกรวยทอนาโดด้านหลังโต๊ะ
  const funnelCount = Math.max(4, Math.round((isMobile ? 10 : 14) * pScale));
  const funnelRings = Array.from({ length: funnelCount }, (_, i) => ({
    level: i / Math.max(1, funnelCount - 1), // 0 = ล่างสุดหลังโต๊ะ, 1 = ยอดเมฆด้านบน
    phase: i * 0.9,
    speed: 2.4 + (1 - i / 14) * 2.1
  }));

  // ละอองฝุ่นลมความเร็วสูง
  const debrisCount = Math.max(8, Math.round((isMobile ? 26 : 42) * pScale));
  const debris = Array.from({ length: debrisCount }, (_, i) => ({
    startAng: (Math.PI * 2 * i) / debrisCount,
    speed: (3.2 + (i % 4) * 0.7) * Math.PI,
    radiusScale: 0.55 + Math.random() * 0.72,
    yOffset: (Math.random() - 0.5) * 240,
    size: 2.4 + Math.random() * 3.8,
    color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.colorB : theme.colorA
  }));

  // การ์ดเบอร์รี่ทุกใบจากมือทุกคน + การ์ดเบอร์รี่จากกองทิ้ง
  const visualDiscardTokens = Math.min(Math.max(0, Number(discardCount) || 0), isMobile ? 6 : 10);
  const totalCardCount =
    participants.reduce((s, x) => s + Math.max(0, Number(x.count) || 0), 0) + visualDiscardTokens;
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
        orbitPhase: (globalIdx * Math.PI * 2) / Math.max(1, totalCardCount),
        orbitRadiusScale: 0.7 + (globalIdx % 3) * 0.14,
        orbitHeight: -36 + (globalIdx % 4) * 24,
        orbitSpeed: 2.55 * Math.PI,
        curveSign: globalIdx % 2 === 0 ? 1 : -1,
        returnDelay: Math.min(220, globalIdx * 30)
      });
      globalIdx += 1;
    }
  }

  for (let d = 0; d < visualDiscardTokens; d += 1) {
    cardTokens.push({
      id: globalIdx,
      seatIndex: -1,
      isMe: false,
      fromDiscard: true,
      sourceSelector: '[data-vfx-anchor="discard"]',
      returnSelector: '[data-vfx-anchor="discard"]',
      fallbackX: window.innerWidth * 0.55,
      fallbackY: window.innerHeight * 0.42,
      orbitPhase: (globalIdx * Math.PI * 2) / Math.max(1, totalCardCount),
      orbitRadiusScale: 0.62 + (d % 3) * 0.14,
      orbitHeight: -28 + (d % 4) * 22,
      orbitSpeed: 2.65 * Math.PI,
      curveSign: globalIdx % 2 === 0 ? 1 : -1,
      returnDelay: Math.min(220, globalIdx * 30)
    });
    globalIdx += 1;
  }

  // สะเก็ดอนูเวทตอนระเบิดสลายเหนือโต๊ะ
  const burstCount = Math.max(12, Math.round((isMobile ? 38 : 56) * pScale));
  const dissolveSparks = Array.from({ length: burstCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.24;
    const dist = 48 + Math.random() * 155;
    return {
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      size: 4.5 + Math.random() * 5.5,
      color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.colorA : theme.colorB
    };
  });

  return {
    kind: 'berry_storm',
    startTime: performance.now(),
    duration: cardTokens.length > 0 ? 5320 : 4450,
    suit,
    colorA: theme.colorA,
    colorB: theme.colorB,
    windColor: theme.wind,
    funnelDark: theme.funnelDark,
    funnelMid: theme.funnelMid,
    berries,
    windBands,
    funnelRings,
    debris,
    cardTokens,
    dissolveSparks,
    isMobile
  };
}

/**
 * วาดส่วนโค้งลมพายุแบบแยก Front/Back (มุมครึ่งหลัง sin < 0 ไป backCtx, ครึ่งหน้า sin >= 0 ไป frontCtx)
 */
function drawSplitWindArc(ctx, cx, cy, rx, ry, startA, arcLen, isFrontPass, strokeStyle, width, alpha) {
  const segs = 12;
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.globalAlpha = alpha;

  let drawing = false;
  ctx.beginPath();
  for (let s = 0; s <= segs; s += 1) {
    const a = startA + (arcLen * s) / segs;
    const isNear = Math.sin(a) >= 0;
    if (isNear === isFrontPass) {
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (!drawing) {
        ctx.moveTo(px, py);
        drawing = true;
      } else {
        ctx.lineTo(px, py);
      }
    } else {
      drawing = false;
    }
  }
  ctx.stroke();
}

export function renderBerryStormEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const bgCtx = backCtx || frontCtx;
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

  // ศูนย์กลางโต๊ะ และจุดรวมพลังเหนือโต๊ะ / เหนือศีรษะ
  const tableX = (deckPos.x + discardPos.x) / 2;
  const tableY = (deckPos.y + discardPos.y) / 2;
  const nexusX = tableX;
  // วางจุดรวมพลังพายุให้อยู่ใต้ BerryStormBanner บนจอสั้น 360x640 ไม่โดนแบนเนอร์บัง
  const nexusY = Math.max(
    fx.isMobile ? 228 : 158,
    tableY - Math.min(132, window.innerHeight * 0.18)
  );

  // รัศมีวงพายุโอบกว้างพอดีกรอบหน้าจอ ไม่ให้การ์ดวงโคจรล้นขอบซ้าย-ขวาบนจอ 360px
  const rxBase = Math.min(window.innerWidth * (fx.isMobile ? 0.39 : 0.44), fx.isMobile ? 172 : 420);
  const ryBase = Math.min(window.innerHeight * 0.26, fx.isMobile ? 152 : 228);

  const {
    suit,
    colorA,
    colorB,
    windColor,
    funnelDark,
    funnelMid,
    berries,
    windBands,
    funnelRings,
    debris,
    cardTokens,
    dissolveSparks,
    isMobile
  } = fx;

  const tSec = elapsed / 1000;
  const rampIn = easeOutCubic(Math.min(1, elapsed / 480));
  const gatherP = elapsed > 3700 ? easeInOutCubic(Math.min(1, (elapsed - 3700) / 600)) : 0;
  const stormFadeOut = elapsed > 4250 ? Math.max(0, 1 - (elapsed - 4250) / 480) : 1;
  const stormAlpha = rampIn * stormFadeOut;

  // =========================================================================
  // 1) กรวยพายุทอนาโดขนาดยักษ์ด้านหลังผู้เล่นและโต๊ะ (วาดบน backCtx z-[5])
  // =========================================================================
  if (stormAlpha > 0.01) {
    bgCtx.save();

    // ลำกรวยพายุหมุนเชื่อมจากหลังโต๊ะขึ้นสู่ท้องฟ้าด้านบน
    const funnelBottomY = tableY + 55;
    const funnelTopY = -30;
    const funnelH = funnelBottomY - funnelTopY;
    const swayBase = Math.sin(tSec * 3.1) * (isMobile ? 20 : 34) * (1 - gatherP * 0.7);

    // เงาหมอกทึบของลำพายุทอนาโด
    for (const fr of funnelRings) {
      const lv = fr.level;
      const y = funnelBottomY - lv * funnelH;
      const swayX = tableX + Math.sin(tSec * fr.speed + fr.phase) * (18 + lv * 34) + swayBase * lv;
      const ringRx = (rxBase * (0.48 + lv * 0.76)) * (1 - gatherP * 0.65);
      const ringRy = (26 + lv * 36) * (1 - gatherP * 0.45);

      // ชั้นเมฆพายุสีหม่น
      bgCtx.globalAlpha = stormAlpha * (0.22 + lv * 0.14);
      bgCtx.fillStyle = lv > 0.55 ? funnelDark : funnelMid;
      bgCtx.beginPath();
      bgCtx.ellipse(swayX, y, Math.max(24, ringRx), Math.max(12, ringRy), 0, 0, Math.PI * 2);
      bgCtx.fill();

      // ริ้วลมหมุนในลำกรวยพายุ
      const a0 = tSec * (4.5 + (1 - lv) * 2.5) + fr.phase;
      bgCtx.strokeStyle = lv > 0.4 ? windColor : colorB;
      bgCtx.lineWidth = 2.4 + (1 - lv) * 2.4;
      bgCtx.globalAlpha = stormAlpha * 0.38;
      bgCtx.beginPath();
      bgCtx.ellipse(
        swayX,
        y,
        Math.max(18, ringRx * 0.92),
        Math.max(10, ringRy * 0.85),
        0,
        a0,
        a0 + 2.3
      );
      bgCtx.stroke();
    }

    // ฟ้าแลบวาบในเมฆพายุช่วงโหมกระหน่ำ (จังหวะสั้นๆ ให้บรรยากาศพายุจริง)
    const boltPulse = Math.sin(tSec * 7.8) * Math.sin(tSec * 19.3);
    if (elapsed > 600 && elapsed < 3950 && boltPulse > 0.86) {
      const boltX = tableX + Math.sin(Math.floor(tSec * 4) * 2.1) * (rxBase * 0.58);
      bgCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(bgCtx, boltX, window.innerHeight * 0.16, isMobile ? 120 : 185, colorB, 0.38, '#FFFFFF');
      bgCtx.strokeStyle = '#FFFFFF';
      bgCtx.lineWidth = 2.4;
      bgCtx.globalAlpha = 0.72;
      bgCtx.beginPath();
      bgCtx.moveTo(boltX, 0);
      bgCtx.lineTo(boltX - 18, window.innerHeight * 0.12);
      bgCtx.lineTo(boltX + 12, window.innerHeight * 0.21);
      bgCtx.lineTo(boltX - 10, window.innerHeight * 0.34);
      bgCtx.stroke();
    }

    bgCtx.restore();
  }

  // =========================================================================
  // 2) แถบลมกรรโชกโอบรอบโต๊ะ 14 สาย (ครึ่งหลังอ้อมหลังผู้เล่น -> ครึ่งหน้าเฉี่ยวโต๊ะ)
  // =========================================================================
  if (stormAlpha > 0.01) {
    bgCtx.save();
    bgCtx.globalCompositeOperation = 'lighter';
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    for (const band of windBands) {
      const curCx = tableX + (nexusX - tableX) * gatherP;
      const curCy = tableY + band.yShift * (1 - gatherP) + (nexusY - tableY) * gatherP;
      const rx = Math.max(18, rxBase * band.radiusScale * (1 - gatherP * 0.76));
      const ry = Math.max(12, ryBase * band.radiusScale * (1 - gatherP * 0.72));
      const startA = band.startAng + tSec * band.speed;

      // ครึ่งหลัง: อ้อมหลังผู้เล่น (backCtx)
      drawSplitWindArc(
        bgCtx,
        curCx,
        curCy,
        rx,
        ry,
        startA,
        band.arcLen,
        false,
        band.tint,
        band.width * 0.9,
        stormAlpha * 0.46
      );

      // ครึ่งหน้า: พัดผ่านหน้าโต๊ะและหน้าผู้เล่น (frontCtx)
      drawSplitWindArc(
        frontCtx,
        curCx,
        curCy,
        rx,
        ry,
        startA,
        band.arcLen,
        true,
        band.tint,
        band.width * 1.25,
        stormAlpha * 0.62
      );
      drawSplitWindArc(
        frontCtx,
        curCx,
        curCy,
        rx,
        ry,
        startA + 0.12,
        band.arcLen * 0.7,
        true,
        '#FFFFFF',
        Math.max(1.2, band.width * 0.48),
        stormAlpha * 0.48
      );
    }

    // ละอองลมความเร็วสูงแยกหน้า-หลัง
    for (const d of debris) {
      const ang = d.startAng + tSec * d.speed;
      const isFront = Math.sin(ang) >= 0 || gatherP > 0.45;
      const targetCtx = isFront ? frontCtx : bgCtx;
      const orbX = tableX + Math.cos(ang) * (rxBase * d.radiusScale * (1 - gatherP * 0.85));
      const orbY =
        tableY +
        Math.sin(ang) * (ryBase * d.radiusScale * (1 - gatherP * 0.82)) +
        d.yOffset * (1 - gatherP);
      const x = orbX + (nexusX - orbX) * gatherP;
      const y = orbY + (nexusY - orbY) * gatherP;

      drawGlowSprite(
        targetCtx,
        x,
        y,
        d.size * (isFront ? 2.4 : 1.7),
        d.color,
        stormAlpha * (isFront ? 0.82 : 0.55)
      );
    }

    bgCtx.restore();
    frontCtx.restore();
  }

  // =========================================================================
  // 3) ผลเบอร์รี่จำนวนมาก (52-84 ลูก) ลอยว่อนอ้อมหลังผู้เล่นและเฉี่ยวหน้าจอ
  // =========================================================================
  if (elapsed < 4580) {
    const berryFadeOut = elapsed > 4260 ? Math.max(0, 1 - (elapsed - 4260) / 320) : 1;

    for (const b of berries) {
      const ang = b.startAng + tSec * b.angularSpeed;
      const sinA = Math.sin(ang);
      const isFront = sinA >= 0 || gatherP > 0.35;
      const targetCtx = isFront ? frontCtx : bgCtx;

      const orbX = tableX + Math.cos(ang) * (rxBase * b.radiusScale * (1 - gatherP * 0.88));
      const orbY =
        tableY +
        sinA * (ryBase * b.radiusScale * (1 - gatherP * 0.86)) +
        (b.yOffset + Math.sin(tSec * b.bobFreq + b.startAng) * b.bobAmp) * (1 - gatherP);

      const x = orbX + (nexusX - orbX) * gatherP;
      const y = orbY + (nexusY - orbY) * gatherP;

      // ลูกที่ผ่านด้านหน้าจะขยายใหญ่กว่าเหมือนเฉี่ยวใกล้กล้อง ลูกที่อ้อมหลังผู้เล่นจะเล็กลงดูมีมิติลึก
      const depthScale = 0.72 + (sinA + 1) * 0.32;
      const sz = b.size * depthScale * (1 - gatherP * 0.38);
      const alpha = rampIn * berryFadeOut * (isFront ? 0.96 : 0.78);

      if (b.hasTrail && isFront && gatherP < 0.7) {
        const prevAng = ang - 0.16;
        const px = tableX + Math.cos(prevAng) * (rxBase * b.radiusScale * (1 - gatherP * 0.88));
        const py =
          tableY +
          Math.sin(prevAng) * (ryBase * b.radiusScale * (1 - gatherP * 0.86)) +
          b.yOffset * (1 - gatherP);
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        targetCtx.strokeStyle = colorB;
        targetCtx.lineWidth = Math.max(1.5, sz * 0.14);
        targetCtx.lineCap = 'round';
        targetCtx.globalAlpha = alpha * 0.36;
        targetCtx.beginPath();
        targetCtx.moveTo(px, py);
        targetCtx.lineTo(x, y);
        targetCtx.stroke();
        targetCtx.restore();
      }

      drawBerrySprite(targetCtx, x, y, sz, suit, alpha, tSec * b.spinSpeed);
    }
  }

  // =========================================================================
  // 4) การ์ดเบอร์รี่ทุกใบของทุกคน:
  //    - 0.00 - 0.38s: พุ่งลอยออกจากมือ/ที่นั่งเข้าสู่วงพายุ
  //    - 0.38 - 3.70s: หมุนเหวี่ยงอ้อมหลังผู้เล่น (backCtx) และเฉี่ยวหน้าโต๊ะ (frontCtx)
  //    - 3.70 - 4.30s: ลอยพุ่งเกลียวขึ้นไปรวมตัวกันเหนือกลางโต๊ะ
  // =========================================================================
  if (cardTokens.length > 0 && elapsed <= 4380) {
    const cardW = isMobile ? 35 : 46;
    const cardH = isMobile ? 50 : 66;

    for (const tok of cardTokens) {
      const src = resolveAnchor(tok.sourceSelector, tok.fallbackX, tok.fallbackY, now);
      const ang = tok.orbitPhase + tSec * tok.orbitSpeed;
      const sinA = Math.sin(ang);
      const orbX = tableX + Math.cos(ang) * (rxBase * tok.orbitRadiusScale);
      const orbY = tableY + sinA * (ryBase * tok.orbitRadiusScale) + tok.orbitHeight;

      let x = orbX;
      let y = orbY;
      let scale = 0.78 + (sinA + 1) * 0.22;
      let alpha = 1;
      let tilt = Math.sin(ang) * 0.42;
      let flipX = Math.max(0.24, Math.abs(Math.cos(ang * 1.45)));
      let targetCtx = sinA >= 0 ? frontCtx : bgCtx;

      if (elapsed < 380) {
        const lp = easeOutCubic(elapsed / 380);
        x = src.x + (orbX - src.x) * lp;
        y = src.y + (orbY - src.y) * lp - Math.sin(lp * Math.PI) * 44;
        scale = 0.72 + lp * 0.3;
        alpha = Math.min(1, lp * 1.35);
        targetCtx = frontCtx;
      } else if (elapsed > 3700) {
        const gp = easeInOutCubic(Math.min(1, (elapsed - 3700) / 600));
        const swirlR = (1 - gp) * 76;
        const swirlA = ang + gp * Math.PI * 3.1;
        const targetX = nexusX + Math.cos(swirlA) * swirlR;
        const targetY = nexusY + Math.sin(swirlA) * (swirlR * 0.55);

        x = orbX + (targetX - orbX) * gp;
        y = orbY + (targetY - orbY) * gp - Math.sin(gp * Math.PI) * 34;
        scale = (1 - gp * 0.38) * 1.05;
        alpha = elapsed > 4260 ? Math.max(0, 1 - (elapsed - 4260) / 120) : 1;
        tilt = (1 - gp) * tilt + gp * 1.1;
        flipX = 0.35 + 0.65 * Math.abs(Math.cos(gp * Math.PI * 4));
        targetCtx = frontCtx;
      }

      targetCtx.save();
      targetCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(targetCtx, x, y, cardW * 0.88 * scale, colorB, alpha * 0.58, '#FFFFFF');
      targetCtx.restore();

      drawStormCardSprite(targetCtx, x, y, cardW * scale, cardH * scale, suit, alpha, tilt, flipX);
    }
  }

  // =========================================================================
  // 5) จุดรวมเหนือโต๊ะ + ระเบิดสลายการ์ดเป็นอนูเวท (3850 - 4720ms)
  // =========================================================================
  if (cardTokens.length > 0 && elapsed >= 3850 && elapsed <= 4720) {
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    if (elapsed < 4300) {
      const cp = (elapsed - 3850) / 450;
      const ringR = 88 * (1 - easeOutCubic(cp)) + 16;
      frontCtx.globalAlpha = cp * 0.92;
      frontCtx.strokeStyle = colorB;
      frontCtx.lineWidth = 3.8;
      frontCtx.beginPath();
      frontCtx.arc(nexusX, nexusY, ringR, 0, Math.PI * 2);
      frontCtx.stroke();

      drawGlowSprite(frontCtx, nexusX, nexusY, 32 + cp * 54, colorA, cp * 0.9, '#FFFFFF');
      drawStarSprite(frontCtx, nexusX, nexusY, 26 + cp * 28, '#FFFFFF', cp * 0.98, cp * 6);
    }

    if (elapsed >= 4280) {
      const bp = Math.min(1, (elapsed - 4280) / 440);
      drawCrispFlashBlink(frontCtx, nexusX, nexusY, Math.min(1, bp * 1.15), 165, colorA, colorB);

      const se = easeOutCubic(bp);
      for (const sp of dissolveSparks) {
        const sx = nexusX + sp.dx * se;
        const sy = nexusY + sp.dy * se;
        drawGlowSprite(frontCtx, sx, sy, sp.size * (1.9 - bp * 0.7), sp.color, (1 - bp) * 0.96);
      }
    }

    frontCtx.restore();
  }

  // =========================================================================
  // 6) อนูเวทพุ่งกลับเข้ามือทุกคนตามจำนวนเดิม (4420 - 5300ms)
  // =========================================================================
  if (cardTokens.length > 0 && elapsed >= 4420) {
    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';

    for (const tok of cardTokens) {
      const localElapsed = elapsed - (4420 + tok.returnDelay);
      if (localElapsed < 0) continue;

      const travelDur = 480;
      const ret = resolveAnchor(tok.returnSelector, tok.fallbackX, tok.fallbackY, now);
      const ctrlX = (nexusX + ret.x) / 2 + tok.curveSign * (isMobile ? 68 : 108);
      const ctrlY = (nexusY + ret.y) / 2 - 46;

      if (localElapsed <= travelDur) {
        const p = localElapsed / travelDur;
        const headT = easeInOutCubic(p);
        const tailT = easeInOutCubic(Math.max(0, p - 0.44));

        frontCtx.strokeStyle = colorB;
        frontCtx.lineWidth = 6;
        frontCtx.lineCap = 'round';
        frontCtx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
        frontCtx.beginPath();
        const segs = 10;
        for (let s = 0; s <= segs; s += 1) {
          const st = tailT + ((headT - tailT) * s) / segs;
          const px = quadBezier(nexusX, ctrlX, ret.x, st);
          const py = quadBezier(nexusY, ctrlY, ret.y, st);
          if (s === 0) frontCtx.moveTo(px, py);
          else frontCtx.lineTo(px, py);
        }
        frontCtx.stroke();

        for (let m = 0; m < 4; m += 1) {
          const mt = Math.max(0, headT - m * 0.065);
          const mx = quadBezier(nexusX, ctrlX + (m - 1.5) * 15, ret.x, mt);
          const my = quadBezier(nexusY, ctrlY + (m - 1.5) * 10, ret.y, mt);
          const col = m === 0 ? '#FFFFFF' : m % 2 === 0 ? colorA : colorB;
          drawGlowSprite(frontCtx, mx, my, 16 - m * 2.5, col, 0.95);
        }

        const hx = quadBezier(nexusX, ctrlX, ret.x, headT);
        const hy = quadBezier(nexusY, ctrlY, ret.y, headT);
        drawStarSprite(frontCtx, hx, hy, 20, '#FFFFFF', 0.98, p * 6.5);
      }

      if (localElapsed >= 370 && localElapsed <= 760) {
        drawCrispFlashBlink(frontCtx, ret.x, ret.y, (localElapsed - 370) / 390, 82, colorA, colorB);
      }
    }

    frontCtx.restore();
  }
}