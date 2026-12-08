import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const RAINBOW_SPECTRUM = [
  '#FF4D79',
  '#FF9E3D',
  '#FFE45E',
  '#4DE1B0',
  '#4DA6FF',
  '#A66CFF',
  '#FF66C4'
];

const FRUIT_STORM_COLORS = {
  hearts: { a: '#E55362', b: '#FF9AA8' },
  diamonds: { a: '#D9548B', b: '#FF94C6' },
  clubs: { a: '#4C93CE', b: '#7FD1FF' },
  spades: { a: '#795CB5', b: '#C5A6FF' }
};

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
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

function resolveAnchorCenter(selector, fallbackX, fallbackY) {
  if (!selector) return { x: fallbackX, y: fallbackY };
  const el = document.querySelector(selector);
  if (!el) return { x: fallbackX, y: fallbackY };
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return { x: fallbackX, y: fallbackY };
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height
  };
}

function drawFourPointStar(ctx, x, y, outerR, innerR, color, alpha, rotation = 0) {
  if (alpha <= 0.01 || outerR <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrispFlashBlink(ctx, x, y, p, maxRadius, colorA, colorB) {
  if (p < 0 || p > 1) return;
  const intensity = p < 0.2 ? p / 0.2 : Math.pow(1 - (p - 0.2) / 0.8, 1.45);
  const eased = easeOutQuart(p);
  const r = 18 + eased * maxRadius;

  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.24, '#FFFDF9');
  grad.addColorStop(0.52, colorB);
  grad.addColorStop(0.8, colorA);
  grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

  ctx.globalAlpha = intensity * 0.96;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  const flareLen = (26 + eased * maxRadius * 0.92) * intensity;
  ctx.globalAlpha = intensity * 0.9;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x, y, flareLen, Math.max(1.8, 4.6 * intensity), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.8, 4 * intensity), flareLen * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = intensity * 0.86;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, 4.5 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, 10 + eased * maxRadius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  drawFourPointStar(ctx, x, y, 38 * intensity, 7.5 * intensity, '#FFFFFF', intensity, p * 0.9);
}

/**
 * แอนิเมชันลำแสงประกอบตัวเป็นการ์ดอย่างรวดเร็ว (ใช้ทั้งตอนจั่วเข้ามือและตอนวางลงกองทิ้ง)
 * - 0..0.48: เส้นลำแสง 4 มุมวิ่งตีกรอบรูปไพ่อย่างรวดเร็ว
 * - 0.35..0.85: แถบลำแสงสแกนสว่างวาบเติมเต็มหน้าไพ่จากบนลงล่าง
 * - 0.72..1.0: เฟดแสงกรอบออกเผยหน้าไพ่จริงคมชัด
 */
function drawCardLightAssembly(ctx, x, y, w, h, p, colorA, colorB) {
  if (p < 0 || p > 1) return;
  const cardW = Math.max(48, Math.min(92, w || 72));
  const cardH = Math.max(74, Math.min(136, h || 106));
  const left = x - cardW / 2;
  const top = y - cardH / 2;
  const right = x + cardW / 2;
  const bottom = y + cardH / 2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // เฟส 1: ลำแสงวาดขอบ 4 ด้านเข้าหากันอย่างรวดเร็ว (0..0.52)
  const edgeP = easeOutCubic(Math.min(1, p / 0.52));
  const fadeAlpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

  // เงารูปการ์ดโปร่งแสงค่อยๆ ก่อตัวขึ้น
  const fillGrad = ctx.createLinearGradient(left, top, right, bottom);
  fillGrad.addColorStop(0, colorA);
  fillGrad.addColorStop(0.5, '#FFFFFF');
  fillGrad.addColorStop(1, colorB);

  ctx.globalAlpha = fadeAlpha * edgeP * 0.42;
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.roundRect(left, top, cardW, cardH, 14);
  ctx.fill();

  // เส้นลำแสงวิ่งประกอบกรอบไพ่ทั้ง 4 ด้าน
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.globalAlpha = fadeAlpha * 0.96;

  // ขอบบน + ล่าง (วิ่งออกจากกึ่งกลางไปสองฝั่ง)
  ctx.beginPath();
  ctx.moveTo(x - (cardW / 2) * edgeP, top);
  ctx.lineTo(x + (cardW / 2) * edgeP, top);
  ctx.moveTo(x - (cardW / 2) * edgeP, bottom);
  ctx.lineTo(x + (cardW / 2) * edgeP, bottom);
  // ขอบซ้าย + ขวา
  ctx.moveTo(left, y - (cardH / 2) * edgeP);
  ctx.lineTo(left, y + (cardH / 2) * edgeP);
  ctx.moveTo(right, y - (cardH / 2) * edgeP);
  ctx.lineTo(right, y + (cardH / 2) * edgeP);
  ctx.stroke();

  // เส้นเรืองสีด้านนอก
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = colorB;
  ctx.globalAlpha = fadeAlpha * 0.55;
  ctx.beginPath();
  ctx.roundRect(left, top, cardW, cardH, 14);
  ctx.stroke();

  // เฟส 2: แถบลำแสงสแกนประกอบเนื้อการ์ดอย่างรวดเร็วจากบนลงล่าง (0.28..0.88)
  if (p >= 0.25 && p <= 0.92) {
    const scanP = (p - 0.25) / 0.67;
    const scanY = top + cardH * easeInOutCubic(scanP);
    const barGrad = ctx.createLinearGradient(left, scanY - 14, left, scanY + 14);
    barGrad.addColorStop(0, 'rgba(255,255,255,0)');
    barGrad.addColorStop(0.5, '#FFFFFF');
    barGrad.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.globalAlpha = Math.sin(scanP * Math.PI) * 0.95;
    ctx.fillStyle = barGrad;
    ctx.fillRect(left - 4, scanY - 12, cardW + 8, 24);
  }

  // ประกายดาวตรง 4 มุมการ์ดตอนประกอบครบ
  if (edgeP > 0.82 && fadeAlpha > 0.1) {
    const corners = [
      [left, top],
      [right, top],
      [left, bottom],
      [right, bottom]
    ];
    for (const [cx, cy] of corners) {
      drawFourPointStar(ctx, cx, cy, 11 * fadeAlpha, 2.5 * fadeAlpha, '#FFFFFF', fadeAlpha * 0.9, p * 4);
    }
  }

  ctx.restore();
}

/**
 * วาดสายฟ้าแตกแขนงและสะเก็ดไฟฟ้าพุ่งออกจากจุดปะทะลำแสงดวลเวท
 */
function drawElectricClashSparks(ctx, clashX, clashY, colorA, colorB, now) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 6 สายฟ้าแตกแขนงแบบหยัก (Jagged Lightning Bolts)
  const boltCount = 6;
  for (let b = 0; b < boltCount; b += 1) {
    const baseAngle =
      (b * Math.PI * 2) / boltCount +
      Math.sin(now * 0.019 + b * 2.3) * 0.55;
    const boltLen = 44 + ((Math.sin(now * 0.043 + b * 5.1) + 1) * 0.5) * 58;
    const segments = 5;

    let px = clashX;
    let py = clashY;
    const pts = [[px, py]];

    for (let s = 1; s <= segments; s += 1) {
      const frac = s / segments;
      const jitterAng = (Math.random() - 0.5) * 0.95;
      const stepDist = (boltLen / segments) * (0.8 + Math.random() * 0.45);
      px += Math.cos(baseAngle + jitterAng) * stepDist;
      py += Math.sin(baseAngle + jitterAng) * stepDist;
      pts.push([px, py]);

      // กิ่งสายฟ้าย่อยแตกแขนง
      if (s === 2 || s === 3) {
        const branchAng = baseAngle + (Math.random() < 0.5 ? -0.75 : 0.75);
        const branchLen = stepDist * 1.15;
        const bx = px + Math.cos(branchAng) * branchLen;
        const by = py + Math.sin(branchAng) * branchLen;

        ctx.strokeStyle = b % 2 === 0 ? colorB : colorA;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      if (frac > 1) break;
    }

    // เส้นเรืองแสงสีรอบสายฟ้า
    ctx.strokeStyle = b % 2 === 0 ? colorA : colorB;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // แกนสายฟ้าสีขาวคมชัด
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.7;
    ctx.globalAlpha = 0.98;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // สะเก็ดไฟฟ้าเส้นสั้นความเร็วสูงวิ่งพุ่งแตกออกรอบทิศ
  for (let i = 0; i < 14; i += 1) {
    const phase = (now * 0.0055 + i * 0.071) % 1;
    const ang = i * 0.45 + Math.floor(now / 120) * 0.35;
    const r1 = 14 + easeOutCubic(phase) * 95;
    const r2 = r1 + (1 - phase) * 18;
    const x1 = clashX + Math.cos(ang) * r1;
    const y1 = clashY + Math.sin(ang) * r1;
    const x2 = clashX + Math.cos(ang) * r2;
    const y2 = clashY + Math.sin(ang) * r2;

    ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorB : colorA;
    ctx.lineWidth = (1 - phase) * 2.4 + 0.8;
    ctx.globalAlpha = (1 - phase) * 0.95;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRainbowFireTongue(ctx, x, y, width, height, sway, alpha, colorOffset = 0) {
  if (alpha <= 0.02 || height <= 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const len = RAINBOW_SPECTRUM.length;
  const c1 = RAINBOW_SPECTRUM[colorOffset % len];
  const c2 = RAINBOW_SPECTRUM[(colorOffset + 2) % len];
  const c3 = RAINBOW_SPECTRUM[(colorOffset + 4) % len];
  const c4 = RAINBOW_SPECTRUM[(colorOffset + 5) % len];

  const grad = ctx.createLinearGradient(0, height * 0.25, sway, -height);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.2, c1);
  grad.addColorStop(0.46, c2);
  grad.addColorStop(0.72, c3);
  grad.addColorStop(0.9, c4);
  grad.addColorStop(1, 'rgba(166, 108, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.25);
  ctx.bezierCurveTo(-width, height * 0.05, -width * 0.75 + sway * 0.4, -height * 0.55, sway, -height);
  ctx.bezierCurveTo(width * 0.75 + sway * 0.4, -height * 0.55, width, height * 0.05, 0, height * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.16);
  ctx.bezierCurveTo(-width * 0.42, 0, -width * 0.3 + sway * 0.25, -height * 0.28, sway * 0.45, -height * 0.48);
  ctx.bezierCurveTo(width * 0.3 + sway * 0.25, -height * 0.28, width * 0.42, 0, 0, height * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawEnergyBeam(ctx, x1, y1, x2, y2, colorA, colorB, width, now) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;

  const nx = -dy / dist;
  const ny = dx / dist;

  const outerGrad = ctx.createLinearGradient(x1, y1, x2, y2);
  outerGrad.addColorStop(0, colorA);
  outerGrad.addColorStop(0.6, colorB);
  outerGrad.addColorStop(1, '#FFFFFF');

  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = width * 2.4;
  ctx.globalAlpha = 0.42;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = width;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.6, width * 0.4);
  ctx.globalAlpha = 0.98;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.9;
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  const segs = 14;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const wave =
      i === 0 || i === segs
        ? 0
        : Math.sin(t * 14 - now * 0.02) * (width * 0.86) + (Math.random() - 0.5) * 5;
    const px = x1 + dx * t + nx * wave;
    const py = y1 + dy * t + ny * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

const CardMagicVfxLayer = forwardRef(function CardMagicVfxLayer(_, ref) {
  const canvasRef = useRef(null);
  const effectsRef = useRef([]);
  const duelBeamRef = useRef(null);
  const smoothBalanceRef = useRef(0);
  const rafRef = useRef(null);

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const ensureLoopRunning = () => {
    if (rafRef.current) return;

    const tick = (now) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const duelBeam = duelBeamRef.current;
      if (duelBeam) {
        renderContinuousDuelBeam(ctx, duelBeam, now);
      }

      const active = [];
      for (const fx of effectsRef.current) {
        const elapsed = now - fx.startTime;
        if (elapsed > fx.duration) continue;

        if (fx.kind === 'instant_flash') {
          renderInstantFlash(ctx, fx, elapsed);
        } else if (fx.kind === 'deck_warp') {
          renderDeckWarp(ctx, fx, elapsed);
        } else if (fx.kind === 'discard_dissolve') {
          renderDiscardDissolve(ctx, fx, elapsed);
        } else if (fx.kind === 'duel_explosion') {
          renderDuelExplosion(ctx, fx, elapsed);
        } else if (fx.kind === 'rainbow_burn') {
          renderRainbowBurn(ctx, fx, elapsed, now);
        } else if (fx.kind === 'berry_storm') {
          renderBerryStorm(ctx, fx, elapsed, now);
        }

        active.push(fx);
      }

      effectsRef.current = active;

      if (active.length > 0 || duelBeamRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const drawStaffChargeAura = (ctx, tipX, tipY, colorA, colorB, chargeP, now, seedOffset = 0) => {
    // 1) อนูเวทมนตร์ 26 เม็ดรวบรวมหมุนวนพุ่งดูดเข้าที่ปลายไม้คทา
    for (let i = 0; i < 26; i += 1) {
      const speed = 0.0014 + (i % 4) * 0.00035 + chargeP * 0.0009;
      const cycle = ((now * speed + i * 0.077 + seedOffset) % 1);
      const inv = 1 - easeInOutCubic(cycle); // 1 (ไกล) -> 0 (ดูดเข้าปลายไม้)
      const prevInv = 1 - easeInOutCubic(Math.max(0, cycle - 0.14));

      const baseAng = (i * Math.PI * 2) / 26 + seedOffset;
      const maxR = 68 + (i % 5) * 16;
      const r = inv * maxR;
      const prevR = prevInv * maxR;
      const swirl = (1 - inv) * 2.6;
      const prevSwirl = (1 - prevInv) * 2.6;

      const x = tipX + Math.cos(baseAng + swirl) * r;
      const y = tipY + Math.sin(baseAng + swirl) * r;
      const px = tipX + Math.cos(baseAng + prevSwirl) * prevR;
      const py = tipY + Math.sin(baseAng + prevSwirl) * prevR;

      const col = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB;
      const alpha = Math.sin(cycle * Math.PI) * (0.65 + chargeP * 0.35);

      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6 + (1 - inv) * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();

      const mg = ctx.createRadialGradient(x, y, 0, x, y, 6);
      mg.addColorStop(0, '#FFFFFF');
      mg.addColorStop(0.5, col);
      mg.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2) วงแหวนพลังเวท 2 ชั้นหดบีบเข้าหาปลายไม้คทา
    for (let ring = 0; ring < 2; ring += 1) {
      const rp = (now * (0.002 + chargeP * 0.0014) + ring * 0.5 + seedOffset) % 1;
      const ringR = (1 - easeOutCubic(rp)) * (56 + chargeP * 24) + 5;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (0.55 + chargeP * 0.4);
      ctx.strokeStyle = ring === 0 ? colorB : '#FFFFFF';
      ctx.lineWidth = 2.2 + chargeP * 1.4;
      ctx.beginPath();
      ctx.arc(tipX, tipY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3) แสงวุบวาบกะพริบที่ปลายไม้คทา (ถี่และสว่างขึ้นเรื่อยๆ ก่อนยิง)
    const flickerWave =
      0.55 +
      0.45 * Math.sin(now * (0.028 + chargeP * 0.032) + seedOffset * 7) *
      Math.cos(now * 0.017 + seedOffset * 3);
    const blinkSpike = Math.sin(now * 0.048 + seedOffset * 11) > 0.72 ? 1.42 : 1.0;
    const coreR = (14 + chargeP * 26) * (0.82 + flickerWave * 0.35) * blinkSpike;

    const orbGrad = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, coreR * 1.9);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.28, '#FFFDF5');
    orbGrad.addColorStop(0.58, colorB);
    orbGrad.addColorStop(0.84, colorA);
    orbGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

    ctx.globalAlpha = Math.min(1, (0.58 + chargeP * 0.42) * flickerWave * blinkSpike);
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(tipX, tipY, coreR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // เส้นแฟลร์วุบวาบแนวนอน-แนวตั้ง + ดาวหมุนที่ปลายคทา
    const flare = coreR * 1.65;
    ctx.globalAlpha = Math.min(1, flickerWave * 0.92);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, flare, 2.4 + chargeP * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, 2.2 + chargeP * 1.8, flare * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    drawFourPointStar(
      ctx,
      tipX,
      tipY,
      (18 + chargeP * 24) * blinkSpike,
      4.5 + chargeP * 3,
      '#FFFFFF',
      Math.min(1, flickerWave * 0.96),
      now * 0.008 + seedOffset
    );

    // 4) ประจุไฟฟ้าเล็กๆ เต้นเปรี๊ยะรอบปลายไม้ช่วงครึ่งหลังของการชาร์จ
    if (chargeP > 0.35) {
      for (let b = 0; b < 3; b += 1) {
        const ang = (b * Math.PI * 2) / 3 + now * 0.02 + seedOffset;
        const len = 16 + chargeP * 24;
        const midX = tipX + Math.cos(ang + 0.35) * (len * 0.55);
        const midY = tipY + Math.sin(ang + 0.35) * (len * 0.55);
        const ex = tipX + Math.cos(ang) * len;
        const ey = tipY + Math.sin(ang) * len;

        ctx.strokeStyle = b % 2 === 0 ? '#FFFFFF' : colorB;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.75 * flickerWave;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(midX, midY);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
  };

  const renderContinuousDuelBeam = (ctx, beam, now) => {
    const cSeatFallback = resolveAnchorCenter(
      `[data-seat-index="${beam.challengerSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.72
    );
    const dSeatFallback = resolveAnchorCenter(
      `[data-seat-index="${beam.defenderSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.25
    );
    const cPos = resolveAnchorCenter(
      `[data-staff-tip="${beam.challengerSeatIndex}"]`,
      cSeatFallback.x,
      cSeatFallback.y - 24
    );
    const dPos = resolveAnchorCenter(
      `[data-staff-tip="${beam.defenderSeatIndex}"]`,
      dSeatFallback.x,
      dSeatFallback.y - 24
    );

    // =================================================================
    // เฟส 1: ชาร์จพลัง — อนูเวทรวบรวมเข้าปลายคทา + แสงวุบวาบ (ยังไม่ยิง)
    // =================================================================
    if (beam.mode === 'charging') {
      const chargeElapsed = Math.max(0, now - (beam.chargeStartTime || now));
      const chargeP = Math.min(1, chargeElapsed / 1320);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawStaffChargeAura(ctx, cPos.x, cPos.y, beam.challengerColorA, beam.challengerColorB, chargeP, now, 0.3);
      drawStaffChargeAura(ctx, dPos.x, dPos.y, beam.defenderColorA, beam.defenderColorB, chargeP, now, 2.7);
      ctx.restore();
      return;
    }

    // =================================================================
    // เฟส 2: ยิงลำแสงพุ่งออกจากปลายคทาวิ่งเข้าชนกัน (0-280ms) -> ดวลไฟฟ้าต่อเนื่อง
    // =================================================================
    const fireElapsed = Math.max(0, now - (beam.fireStartTime || now));
    const launchDuration = 280;
    const launchP = Math.min(1, fireElapsed / launchDuration);
    const launchEased = easeOutQuart(launchP);

    smoothBalanceRef.current += (beam.targetBalance - smoothBalanceRef.current) * 0.09;
    const t = Math.max(0.06, Math.min(0.94, 0.5 + (smoothBalanceRef.current / 100) * 0.44));

    const jitterX = Math.sin(now * 0.032) * 4;
    const jitterY = Math.cos(now * 0.027) * 4;
    const clashX = cPos.x + (dPos.x - cPos.x) * t + jitterX;
    const clashY = cPos.y + (dPos.y - cPos.y) * t + jitterY;

    // ปลายลำแสงที่กำลังพุ่งออกไป (ช่วง 0-280ms จะวิ่งจากปลายไม้คทาไปชนกันตรง clashX, clashY)
    const cTipX = cPos.x + (clashX - cPos.x) * launchEased;
    const cTipY = cPos.y + (clashY - cPos.y) * launchEased;
    const dTipX = dPos.x + (clashX - dPos.x) * launchEased;
    const dTipY = dPos.y + (clashY - dPos.y) * launchEased;

    const pulse = 1 + Math.sin(now * 0.015) * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // แฟลชปล่อยพลังออกจากปลายคทาทั้งสองข้างตอนเริ่มยิง (0 - 340ms)
    if (fireElapsed < 340) {
      const mp = fireElapsed / 340;
      drawCrispFlashBlink(ctx, cPos.x, cPos.y, mp, 96, beam.challengerColorA, beam.challengerColorB);
      drawCrispFlashBlink(ctx, dPos.x, dPos.y, mp, 96, beam.defenderColorA, beam.defenderColorB);
    }

    drawEnergyBeam(
      ctx,
      cPos.x,
      cPos.y,
      cTipX,
      cTipY,
      beam.challengerColorA,
      beam.challengerColorB,
      (13 + Math.max(0, smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    drawEnergyBeam(
      ctx,
      dPos.x,
      dPos.y,
      dTipX,
      dTipY,
      beam.defenderColorA,
      beam.defenderColorB,
      (13 + Math.max(0, -smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    // ระหว่างที่ลำแสงกำลังวิ่งเข้าหากัน แสดงหัวหอกแสงนำทางทั้งสองสาย
    if (launchP < 1) {
      drawFourPointStar(ctx, cTipX, cTipY, 26, 6, '#FFFFFF', 0.98, now * 0.015);
      drawFourPointStar(ctx, dTipX, dTipY, 26, 6, '#FFFFFF', 0.98, -now * 0.015);
      ctx.restore();
      return;
    }

    // จังหวะชนกันเปรี้ยงตรงกลาง! (260ms - 660ms)
    if (fireElapsed < 660) {
      const impactP = Math.max(0, (fireElapsed - 250) / 410);
      drawCrispFlashBlink(ctx, clashX, clashY, impactP, 148, beam.challengerColorA, beam.defenderColorB);
    }

    // ลูกบอลพลังงานกลางจุดปะทะ
    const orbR = 42 * pulse;
    const orbGrad = ctx.createRadialGradient(clashX, clashY, 0, clashX, clashY, orbR * 2.1);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.32, '#FFF5D6');
    orbGrad.addColorStop(0.62, beam.challengerColorA);
    orbGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

    ctx.globalAlpha = 0.96;
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(clashX, clashY, orbR * 2.1, 0, Math.PI * 2);
    ctx.fill();

    drawFourPointStar(ctx, clashX, clashY, 40 * pulse, 8 * pulse, '#FFFFFF', 0.98, now * 0.007);
    drawFourPointStar(ctx, clashX, clashY, 28 * pulse, 6 * pulse, beam.defenderColorB, 0.9, -now * 0.009);

    ctx.restore();

    drawElectricClashSparks(
      ctx,
      clashX,
      clashY,
      beam.challengerColorB,
      beam.defenderColorB,
      now
    );
  };

  /** พายุเบอร์รี่ (Berry Storm): พายุหมุนสีประจำผลไม้ดูดไพ่ใบบนสุดจากกองทิ้งลงก้นกองจั่ว */
  const renderBerryStorm = (ctx, fx, elapsed, now) => {
    const discardPos = resolveAnchorCenter(
      '[data-vfx-anchor="discard"]',
      window.innerWidth * 0.56,
      window.innerHeight * 0.42
    );
    const deckPos = resolveAnchorCenter(
      '[data-vfx-anchor="deck"]',
      window.innerWidth * 0.44,
      window.innerHeight * 0.45
    );
    const { colorA, colorB, petals } = fx;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) พายุหมุนเหนือแท่นไพ่ทิ้ง (0 - 650ms)
    if (elapsed < 650) {
      const p = elapsed / 650;
      const intensity = Math.sin(p * Math.PI);
      for (let ring = 0; ring < 3; ring += 1) {
        const r = (24 + ring * 22) * (1 - p * 0.35);
        ctx.globalAlpha = intensity * (0.85 - ring * 0.18);
        ctx.strokeStyle = ring % 2 === 0 ? colorA : colorB;
        ctx.lineWidth = 4 - ring * 0.8;
        ctx.beginPath();
        const startA = now * 0.014 + ring * 2.1;
        ctx.arc(discardPos.x, discardPos.y, Math.max(6, r), startA, startA + Math.PI * 1.45);
        ctx.stroke();
      }
      drawCrispFlashBlink(ctx, discardPos.x, discardPos.y, p, 95, colorA, colorB);
    }

    // 2) สายพายุหมุนดูดไพ่จากกองทิ้งพุ่งโค้งลงสู่ก้นกองจั่ว (180 - 1020ms)
    const ctrlX = (discardPos.x + deckPos.x) / 2;
    const ctrlY = Math.min(discardPos.y, deckPos.y) - 82;

    for (const pt of petals) {
      if (elapsed < pt.delay) continue;
      const lp = Math.min(1, (elapsed - pt.delay) / pt.life);
      if (lp >= 1) continue;
      const eased = easeInOutCubic(lp);

      const baseX = quadBezier(discardPos.x, ctrlX, deckPos.x, eased);
      const baseY = quadBezier(discardPos.y, ctrlY, deckPos.y, eased);
      const spiralR = Math.sin(eased * Math.PI) * pt.orbitR;
      const ang = pt.startAng + eased * Math.PI * 5;
      const x = baseX + Math.cos(ang) * spiralR;
      const y = baseY + Math.sin(ang) * spiralR * 0.65;

      const glow = ctx.createRadialGradient(x, y, 0, x, y, pt.size * 2.8);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.45, pt.color);
      glow.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(lp * Math.PI) * 0.95;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) แสงวาบกลืนเข้ากองจั่ว (720 - 1150ms)
    if (elapsed >= 720 && elapsed <= 1150) {
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, (elapsed - 720) / 430, 88, colorA, colorB);
    }

    ctx.restore();
  };

  const renderDuelExplosion = (ctx, fx, elapsed) => {
    const winnerPos = resolveAnchorCenter(
      `[data-seat-index="${fx.winnerSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.72
    );
    const loserPos = resolveAnchorCenter(
      `[data-seat-index="${fx.loserSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.25
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 1150) {
      const p = elapsed / 1150;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, loserPos.x, loserPos.y, Math.min(1, p * 1.35), 185, fx.winColorA, fx.winColorB);

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = fx.winColorB;
      ctx.lineWidth = (1 - p) * 8;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 18 + eased * 170, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.76;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = (1 - p) * 4.5;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 8 + eased * 125, 0, Math.PI * 2);
      ctx.stroke();

      for (const sh of fx.shards) {
        const sp = Math.min(1, elapsed / sh.life);
        if (sp >= 1) continue;
        const se = easeOutCubic(sp);
        const sx = loserPos.x + sh.dx * se;
        const sy = loserPos.y + sh.dy * se;
        ctx.globalAlpha = (1 - sp) * 0.95;
        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.arc(sx, sy, sh.size * (1 - sp * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (elapsed >= 520 && elapsed <= 2000) {
      const p = (elapsed - 520) / 1480;
      const eased = easeInOutCubic(p);

      const midX = (winnerPos.x + loserPos.x) / 2;
      const midY = (winnerPos.y + loserPos.y) / 2;

      const xA = quadBezier(loserPos.x, midX - 105, winnerPos.x, eased);
      const yA = quadBezier(loserPos.y, midY - 28, winnerPos.y, eased);
      const xB = quadBezier(winnerPos.x, midX + 105, loserPos.x, eased);
      const yB = quadBezier(winnerPos.y, midY + 28, loserPos.y, eased);

      const glowA = ctx.createRadialGradient(xA, yA, 0, xA, yA, 34);
      glowA.addColorStop(0, '#FFFFFF');
      glowA.addColorStop(0.45, fx.winColorB);
      glowA.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowA;
      ctx.beginPath();
      ctx.arc(xA, yA, 34, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xA, yA, 22, 5.5, '#FFFFFF', Math.sin(p * Math.PI), p * 5);

      const glowB = ctx.createRadialGradient(xB, yB, 0, xB, yB, 34);
      glowB.addColorStop(0, '#FFFFFF');
      glowB.addColorStop(0.45, fx.loseColorB);
      glowB.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowB;
      ctx.beginPath();
      ctx.arc(xB, yB, 34, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xB, yB, 22, 5.5, '#FFFFFF', Math.sin(p * Math.PI), -p * 5);
    }

    ctx.restore();
  };

  const renderRainbowBurn = (ctx, fx, elapsed, now) => {
    const { deckSelector, targets, embers, palette } = fx;
    const deckPos = resolveAnchorCenter(
      deckSelector,
      window.innerWidth * 0.45,
      window.innerHeight * 0.44
    );
    const hueTick = Math.floor(now * 0.012);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 500) {
      const p = elapsed / 500;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, Math.min(1, p * 1.25), 145, '#FF66C4', '#4DA6FF');

      for (let i = 0; i < 7; i += 1) {
        const ox = (i - 3) * 13;
        const sway = Math.sin(now * 0.022 + i) * 11;
        drawRainbowFireTongue(
          ctx,
          deckPos.x + ox,
          deckPos.y + 14,
          15 * (1 - p * 0.3),
          (62 + (i % 2) * 24) * Math.sin(p * Math.PI),
          sway,
          (1 - p) * 0.95,
          i + hueTick
        );
      }

      palette.forEach((col, idx) => {
        const ringR = Math.max(6, 12 + eased * (172 - idx * 16));
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.8, (1 - p) * 5.6);
        ctx.beginPath();
        ctx.arc(deckPos.x, deckPos.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    if (elapsed >= 100 && elapsed <= 620) {
      const p = (elapsed - 100) / 520;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.42));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 64 : -64);
        const ctrlY = (deckPos.y + pos.y) / 2 - 52;

        const hx = quadBezier(deckPos.x, ctrlX, pos.x, headT);
        const hy = quadBezier(deckPos.y, ctrlY, pos.y, headT);
        const tx = quadBezier(deckPos.x, ctrlX, pos.x, tailT);
        const ty = quadBezier(deckPos.y, ctrlY, pos.y, tailT);

        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, 'rgba(255,253,249,0)');
        grad.addColorStop(0.2, '#FF4D79');
        grad.addColorStop(0.4, '#FFE45E');
        grad.addColorStop(0.6, '#4DE1B0');
        grad.addColorStop(0.8, '#4DA6FF');
        grad.addColorStop(0.92, '#A66CFF');
        grad.addColorStop(1, '#FFFFFF');

        ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.96;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 16; s += 1) {
          const st = tailT + ((headT - tailT) * s) / 16;
          const px = quadBezier(deckPos.x, ctrlX, pos.x, st);
          const py = quadBezier(deckPos.y, ctrlY, pos.y, st);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        drawRainbowFireTongue(ctx, hx, hy + 8, 15, 36, Math.sin(now * 0.03) * 9, 0.95, idx + hueTick);
        drawFourPointStar(ctx, hx, hy, 22, 5, '#FFFFFF', 0.94, p * 4.5);
      });
    }

    if (elapsed >= 340 && elapsed <= 1340) {
      const p = (elapsed - 340) / 1000;
      const fireIntensity = p < 0.16 ? p / 0.16 : p > 0.78 ? (1 - p) / 0.22 : 1;

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);

        if (p < 0.26) {
          drawCrispFlashBlink(
            ctx,
            pos.x,
            pos.y,
            p / 0.26,
            106,
            palette[(idx + hueTick) % palette.length],
            palette[(idx + 3 + hueTick) % palette.length]
          );
        }

        const haloColor1 = palette[(idx + hueTick) % palette.length];
        const haloColor2 = palette[(idx + 2 + hueTick) % palette.length];
        const haloColor3 = palette[(idx + 4 + hueTick) % palette.length];
        const rainbowHalo = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, 82 * fireIntensity);
        rainbowHalo.addColorStop(0, '#FFFFFF');
        rainbowHalo.addColorStop(0.28, haloColor1);
        rainbowHalo.addColorStop(0.58, haloColor2);
        rainbowHalo.addColorStop(0.82, haloColor3);
        rainbowHalo.addColorStop(1, 'rgba(166, 108, 255, 0)');
        ctx.globalAlpha = fireIntensity * 0.84;
        ctx.fillStyle = rainbowHalo;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 82 * fireIntensity, 0, Math.PI * 2);
        ctx.fill();

        for (let f = 0; f < 7; f += 1) {
          const ox = (f - 3) * (tgt.isMe ? 12 : 9);
          const oy = 20 + Math.sin(f * 1.7 + now * 0.028) * 6;
          const sway = Math.sin(now * 0.026 + f * 1.4) * 11;
          const h = (tgt.isMe ? 68 : 48) + Math.sin(now * 0.032 + f * 2.1) * 18;
          drawRainbowFireTongue(
            ctx,
            pos.x + ox,
            pos.y + oy,
            tgt.isMe ? 15 : 11,
            h * fireIntensity,
            sway,
            fireIntensity * 0.95,
            idx + f + hueTick
          );
        }

        for (let s = 0; s < 10; s += 1) {
          const sp = (elapsed * 0.0021 + s * 0.1) % 1;
          const sx = pos.x + Math.sin(s * 2.5 + sp * 6) * 32;
          const sy = pos.y + 18 - sp * 96;
          const col = palette[(s + hueTick) % palette.length];
          ctx.globalAlpha = (1 - sp) * fireIntensity * 0.96;
          ctx.fillStyle = s % 3 === 0 ? '#FFFFFF' : col;
          ctx.beginPath();
          ctx.arc(sx, sy, (1 - sp) * 3.6 + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    if (elapsed >= 960 && elapsed <= 1540) {
      const p = (elapsed - 960) / 580;
      const eased = easeInOutCubic(Math.min(1, p));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (pos.x + deckPos.x) / 2 + (idx % 2 === 0 ? -72 : 72);
        const ctrlY = (pos.y + deckPos.y) / 2 - 46;

        for (let k = 0; k < 5; k += 1) {
          const kt = Math.max(0, Math.min(1, eased - k * 0.055));
          const bx = quadBezier(pos.x, ctrlX + (k - 2) * 15, deckPos.x, kt);
          const by = quadBezier(pos.y, ctrlY + (k - 2) * 11, deckPos.y, kt);
          const col = palette[(idx + k + hueTick) % palette.length];

          const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 24 - k * 2.5);
          glow.addColorStop(0, '#FFFFFF');
          glow.addColorStop(0.5, col);
          glow.addColorStop(1, 'rgba(255,253,249,0)');
          ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.92;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(bx, by, 24 - k * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    if (elapsed >= 1360 && elapsed <= 2120) {
      const p = (elapsed - 1360) / 760;
      const travelP = Math.min(1, p / 0.56);
      const eased = easeOutCubic(travelP);

      if (p < 0.32) {
        drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, p / 0.32, 108, '#4DE1B0', '#A66CFF');
      }

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 52 : -52);
        const ctrlY = (deckPos.y + pos.y) / 2 - 40;
        const rx = quadBezier(deckPos.x, ctrlX, pos.x, eased);
        const ry = quadBezier(deckPos.y, ctrlY, pos.y, eased);
        const col = palette[(idx + 4 + hueTick) % palette.length];

        if (travelP < 1) {
          const orb = ctx.createRadialGradient(rx, ry, 0, rx, ry, 28);
          orb.addColorStop(0, '#FFFFFF');
          orb.addColorStop(0.45, col);
          orb.addColorStop(1, 'rgba(255,253,249,0)');
          ctx.globalAlpha = 0.96;
          ctx.fillStyle = orb;
          ctx.beginPath();
          ctx.arc(rx, ry, 28, 0, Math.PI * 2);
          ctx.fill();
          drawFourPointStar(ctx, rx, ry, 20, 5, '#FFFFFF', 0.95, p * 6);
        }

        if (p >= 0.44) {
          drawCardLightAssembly(ctx, pos.x, pos.y, pos.width, pos.height, (p - 0.44) / 0.56, col, '#FFFFFF');
        }
      });
    }

    for (const em of embers) {
      if (elapsed < em.delay) continue;
      const lp = Math.min(1, (elapsed - em.delay) / em.life);
      if (lp >= 1) continue;
      const ex = deckPos.x + em.dx * easeOutCubic(lp);
      const ey = deckPos.y + em.dy * easeOutCubic(lp) - lp * 44;
      ctx.globalAlpha = (1 - lp) * 0.92;
      ctx.fillStyle = em.color;
      ctx.beginPath();
      ctx.arc(ex, ey, em.size * (1 - lp * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const renderInstantFlash = (ctx, fx, elapsed) => {
    const p = elapsed / fx.duration;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCrispFlashBlink(ctx, fx.x, fx.y, p, fx.maxRadius, fx.colorA, fx.colorB);
    ctx.restore();
  };

  /**
   * จั่วไพ่ (860ms): ลำแสงวิ่งเร็ว -> รวมตัวประกอบกรอบลำแสงเป็นการ์ดอย่างรวดเร็วตรงช่องจริง
   */
  const renderDeckWarp = (ctx, fx, elapsed) => {
    const { fromX, fromY, targetSelector, colorA, colorB, sparks } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;

    const toX = liveTarget.x;
    const toY = liveTarget.y;
    const ctrlX = (fromX + toX) / 2 + fx.curveDir * 56;
    const ctrlY = (fromY + toY) / 2 - 64;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (!fx.skipOriginFlash && elapsed < 260) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 260, 104, colorA, colorB);
    }

    if (elapsed >= 40 && elapsed <= 460) {
      const p = (elapsed - 40) / 420;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.44));

      const hx = quadBezier(fromX, ctrlX, toX, headT);
      const hy = quadBezier(fromY, ctrlY, toY, headT);
      const tx = quadBezier(fromX, ctrlX, toX, tailT);
      const ty = quadBezier(fromY, ctrlY, toY, tailT);

      const beamGrad = ctx.createLinearGradient(tx, ty, hx, hy);
      beamGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      beamGrad.addColorStop(0.42, colorA);
      beamGrad.addColorStop(0.8, colorB);
      beamGrad.addColorStop(1, '#FFFFFF');

      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.96;
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 16;
      for (let s = 0; s <= steps; s += 1) {
        const st = tailT + ((headT - tailT) * s) / steps;
        const px = quadBezier(fromX, ctrlX, toX, st);
        const py = quadBezier(fromY, ctrlY, toY, st);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 32);
      headGlow.addColorStop(0, '#FFFFFF');
      headGlow.addColorStop(0.45, colorB);
      headGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(hx, hy, 32, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointStar(ctx, hx, hy, 22, 5.5, '#FFFFFF', 0.96, p * 4.5);
    }

    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.24) {
        const bp = easeOutCubic(localP / 0.24);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        const wp = easeInOutCubic((localP - 0.24) / 0.76);
        const sx = fromX + sp.burstDx;
        const sy = fromY + sp.burstDy;
        const cX = ctrlX + sp.ctrlJitterX;
        const cY = ctrlY + sp.ctrlJitterY;
        const convergeScale = 1 - wp;
        const finalX = toX + sp.endOx * convergeScale;
        const finalY = toY + sp.endOy * convergeScale;

        x = quadBezier(sx, cX, finalX, wp);
        y = quadBezier(sy, cY, finalY, wp);
        alpha = wp > 0.88 ? (1 - wp) / 0.12 : 1;
      }

      const r = sp.size * (1 - localP * 0.22);
      const pg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.9);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.45, sp.color);
      pg.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // ประกอบตัวเป็นรูปไพ่ด้วยลำแสงอย่างรวดเร็วตรงช่องการ์ดจริง (340 - 760ms)
    if (elapsed >= 340 && elapsed <= 760) {
      drawCardLightAssembly(
        ctx,
        toX,
        toY,
        liveTarget.width,
        liveTarget.height,
        (elapsed - 340) / 420,
        colorA,
        colorB
      );
    }

    // แสงวาบปิดท้ายตอนไพ่เข้ามือ (410 - 820ms)
    if (elapsed >= 410 && elapsed <= 820) {
      drawCrispFlashBlink(ctx, toX, toY, (elapsed - 410) / 410, 96, colorA, colorB);
    }

    ctx.restore();
  };

  /**
   * ทิ้งไพ่ (1.06 วิ):
   * 1) ระเบิดฟุ้งเฉพาะบริเวณบนมือเท่านั้น (0 - 300ms)
   * 2) รวมกลุ่มละอองแสงเป็นสายเกลียวหางยาว (Long-Tailed Swirling Stream) พุ่งวนเข้ากองทิ้ง (220 - 760ms)
   * 3) ลำแสงประกอบตัวเป็นการ์ดอย่างรวดเร็วบนแท่นกองทิ้ง (580 - 1020ms)
   */
  const renderDiscardDissolve = (ctx, fx, elapsed) => {
    const { cx, cy, targetSelector, color, sparkColor, mistPuffs, particles, spiralSign } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;
    const toX = liveTarget.x;
    const toY = liveTarget.y;

    const ctrlX = (cx + toX) / 2 + spiralSign * 85;
    const ctrlY = Math.min(cy, toY) - 72;

    // ฟังก์ชันหาพิกัดบนสายเกลียวหางยาวที่พุ่งจากบริเวณมือเข้าสู่กองทิ้ง
    const getSpiralPoint = (pt, progress) => {
      const baseX = quadBezier(pt.gatherX, ctrlX, toX + pt.targetOx, progress);
      const baseY = quadBezier(pt.gatherY, ctrlY, toY + pt.targetOy, progress);
      // วงเกลียวกว้างช่วงกลางแล้วบีบแคบเข้าสู่จุดวางการ์ด
      const env = Math.sin(progress * Math.PI);
      const radius = pt.helixRadius * env;
      const angle = pt.helixPhase + spiralSign * progress * pt.helixTurns * Math.PI * 2;
      return {
        x: baseX + Math.cos(angle) * radius,
        y: baseY + Math.sin(angle) * radius * 0.65
      };
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) แสงกะพริบวาบเฉพาะตรงไพ่บนมือ (0 - 250ms)
    if (elapsed < 250) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 250, 98, color, sparkColor);
    }

    // 2) หมอกแสงฟุ้งเฉพาะบริเวณบนมือ (ไม่กระจายออกนอกมือ) (0 - 420ms)
    if (elapsed < 420) {
      for (const puff of mistPuffs) {
        const p = Math.min(1, elapsed / puff.life);
        if (p >= 1) continue;
        const eased = easeOutCubic(p);
        const px = cx + puff.dx * eased;
        const py = cy + puff.dy * eased - eased * 14;
        const r = puff.startR + (puff.endR - puff.startR) * eased;
        const alpha = (1 - p) * (1 - p) * 0.56;

        const mGrad = ctx.createRadialGradient(px, py, 0, px, py, r);
        mGrad.addColorStop(0, '#FFFDF9');
        mGrad.addColorStop(0.42, puff.color);
        mGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

        ctx.globalAlpha = alpha;
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3) สายลำแสงเกลียวหลักหางยาว (Core Swirling Ribbon) พุ่งเข้ากองทิ้ง (180 - 700ms)
    if (elapsed >= 180 && elapsed <= 700) {
      const p = (elapsed - 180) / 520;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.55)); // หางยาวชัดเจน

      const steps = 22;
      const headPt = getSpiralPoint(fx.ribbonGuide, headT);
      const tailPt = getSpiralPoint(fx.ribbonGuide, tailT);
      const ribbonGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
      ribbonGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      ribbonGrad.addColorStop(0.38, color);
      ribbonGrad.addColorStop(0.78, sparkColor);
      ribbonGrad.addColorStop(1, '#FFFFFF');

      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.92;
      ctx.strokeStyle = ribbonGrad;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const st = tailT + ((headT - tailT) * s) / steps;
        const pt = getSpiralPoint(fx.ribbonGuide, st);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      drawFourPointStar(ctx, headPt.x, headPt.y, 18, 4.5, '#FFFFFF', 0.95, p * 6);
    }

    // 4) ละอองแสงฟุ้งสั้นๆ รอบมือ แล้วรวมกลุ่มพุ่งเป็นเกลียวหางยาวเข้ากองทิ้ง
    for (const pt of particles) {
      if (elapsed < pt.delay) continue;
      const localP = Math.min(1, (elapsed - pt.delay) / pt.totalDuration);
      if (localP >= 1) continue;

      const split = 0.28;
      if (localP < split) {
        // ฟุ้งกระจายสั้นๆ แถวบริเวณมือ
        const bp = easeOutCubic(localP / split);
        const x = pt.sx + (pt.gatherX - pt.sx) * bp;
        const y = pt.sy + (pt.gatherY - pt.sy) * bp;

        const glow = ctx.createRadialGradient(x, y, 0, x, y, pt.size * 2.5);
        glow.addColorStop(0, '#FFFFFF');
        glow.addColorStop(0.5, pt.color);
        glow.addColorStop(1, 'rgba(255, 253, 249, 0)');
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, pt.size * 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // รวมกลุ่มลอยวนเป็นเกลียวหางยาวพุ่งเข้ากองทิ้ง
        const sp = easeInOutCubic((localP - split) / (1 - split));
        const head = getSpiralPoint(pt, sp);
        const tailSpan = 0.22; // หางยาวชัดเจน
        const tailStart = Math.max(0, sp - tailSpan);
        const fade = sp > 0.88 ? (1 - sp) / 0.12 : 0.95;

        ctx.globalAlpha = fade * 0.62;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.3, pt.size * 0.88);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const segs = 6;
        for (let k = 0; k <= segs; k += 1) {
          const kt = tailStart + ((sp - tailStart) * k) / segs;
          const pos = getSpiralPoint(pt, kt);
          if (k === 0) ctx.moveTo(pos.x, pos.y);
          else ctx.lineTo(pos.x, pos.y);
        }
        ctx.stroke();

        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, pt.size * 2.4);
        glow.addColorStop(0, '#FFFFFF');
        glow.addColorStop(0.45, pt.color);
        glow.addColorStop(1, 'rgba(255, 253, 249, 0)');
        ctx.globalAlpha = fade * 0.96;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, pt.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5) ลำแสงประกอบตัวเป็นการ์ดอย่างรวดเร็วบนแท่นกองทิ้ง (560 - 980ms)
    if (elapsed >= 560 && elapsed <= 980) {
      drawCardLightAssembly(
        ctx,
        toX,
        toY,
        liveTarget.width || 66,
        liveTarget.height || 92,
        (elapsed - 560) / 420,
        color,
        sparkColor
      );
    }

    // แฟลชผนึกบนกองทิ้ง (640 - 1040ms)
    if (elapsed >= 640 && elapsed <= 1040) {
      drawCrispFlashBlink(ctx, toX, toY, (elapsed - 640) / 400, 82, color, sparkColor);
    }

    ctx.restore();
  };

  useImperativeHandle(ref, () => ({
    setDuelBeamState(config) {
      if (!config) {
        duelBeamRef.current = null;
        smoothBalanceRef.current = 0;
        return;
      }
      const prev = duelBeamRef.current;
      const now = performance.now();
      const sameDuel = prev && prev.duelId === config.duelId;

      if (!sameDuel) {
        smoothBalanceRef.current = config.targetBalance || 0;
      }

      const chargeStartTime =
        config.mode === 'charging'
          ? sameDuel && prev.mode === 'charging'
            ? prev.chargeStartTime
            : now
          : prev?.chargeStartTime || now;

      const fireStartTime =
        config.mode === 'clashing'
          ? sameDuel && prev.mode === 'clashing'
            ? prev.fireStartTime
            : now
          : null;

      duelBeamRef.current = {
        ...config,
        chargeStartTime,
        fireStartTime
      };
      ensureLoopRunning();
    },

    triggerBerryStorm({ suit = 'hearts' } = {}) {
      const palette = FRUIT_STORM_COLORS[suit] || FRUIT_STORM_COLORS.hearts;
      const petals = Array.from({ length: 34 }, (_, i) => ({
        delay: Math.random() * 190,
        life: 620 + Math.random() * 240,
        orbitR: 22 + Math.random() * 42,
        startAng: (Math.PI * 2 * i) / 34,
        size: 2.4 + Math.random() * 2.8,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? palette.a : palette.b
      }));

      effectsRef.current.push({
        kind: 'berry_storm',
        startTime: performance.now(),
        duration: 1180,
        colorA: palette.a,
        colorB: palette.b,
        petals
      });
      ensureLoopRunning();
    },

    triggerDuelExplosion({ winnerSeatIndex, loserSeatIndex, winnerTheme, loserTheme }) {
      const winColorA = winnerTheme?.start || '#D49A2A';
      const winColorB = winnerTheme?.end || '#FEF5D6';
      const loseColorB = loserTheme?.end || '#7FD1FF';

      const shards = Array.from({ length: 48 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.25;
        const dist = 65 + Math.random() * 170;
        return {
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          life: 680 + Math.random() * 440,
          size: 3.2 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? winColorA : winColorB
        };
      });

      effectsRef.current.push({
        kind: 'duel_explosion',
        startTime: performance.now(),
        duration: 2100,
        winnerSeatIndex,
        loserSeatIndex,
        winColorA,
        winColorB,
        loseColorB,
        shards
      });
      ensureLoopRunning();
    },

    triggerRainbowBurn({ affectedSeatIndices = [], mySeatIndex = -1, myCardSelector = null }) {
      const targets = affectedSeatIndices.map((sIdx) => {
        const isMe = sIdx === mySeatIndex;
        return {
          seatIndex: sIdx,
          isMe,
          selector: isMe
            ? myCardSelector || '[data-vfx-anchor="hand"]'
            : `[data-seat-orbit="${sIdx}"]`,
          fallbackX: window.innerWidth * 0.5,
          fallbackY: isMe ? window.innerHeight * 0.84 : window.innerHeight * 0.24
        };
      });

      const embers = Array.from({ length: 64 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.28;
        const dist = 60 + Math.random() * 230;
        return {
          delay: Math.random() * 200,
          life: 820 + Math.random() * 900,
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          size: 2.5 + Math.random() * 4,
          color: i % 4 === 0 ? '#FFFFFF' : RAINBOW_SPECTRUM[i % RAINBOW_SPECTRUM.length]
        };
      });

      effectsRef.current.push({
        kind: 'rainbow_burn',
        startTime: performance.now(),
        duration: 2160,
        deckSelector: '[data-vfx-anchor="deck"]',
        targets,
        embers,
        palette: RAINBOW_SPECTRUM
      });
      ensureLoopRunning();
    },

    triggerInstantFlash({ x, y, maxRadius = 104, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      effectsRef.current.push({
        kind: 'instant_flash',
        startTime: performance.now(),
        duration: 280,
        x,
        y,
        maxRadius,
        colorA,
        colorB
      });
      ensureLoopRunning();
    },

    triggerDeckWarp({
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = null,
      skipOriginFlash = false,
      colorA = '#D98A4E',
      colorB = '#FEF5D6'
    }) {
      const curveDir = fromX > toX ? -1 : 1;

      const sparks = Array.from({ length: 38 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 38 + (Math.random() - 0.5) * 0.25;
        const burstDist = 26 + Math.random() * 62;
        return {
          delay: Math.random() * 45,
          life: 390 + Math.random() * 120,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlJitterX: (Math.random() - 0.5) * 120,
          ctrlJitterY: (Math.random() - 0.5) * 85,
          endOx: (Math.random() - 0.5) * 38,
          endOy: (Math.random() - 0.5) * 48,
          size: 2.3 + Math.random() * 2.8,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 860,
        fromX,
        fromY,
        lastToX: toX,
        lastToY: toY,
        targetSelector,
        skipOriginFlash,
        curveDir,
        colorA,
        colorB,
        sparks
      });

      ensureLoopRunning();
    },

    triggerDiscardDissolve({
      rect,
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = '[data-vfx-anchor="discard"]',
      color = '#D98A4E',
      sparkColor = '#FDECD8'
    }) {
      const hasRect = Boolean(rect && rect.width > 10 && rect.height > 10);
      const baseW = hasRect ? rect.width : 64;
      const baseH = hasRect ? rect.height : 94;
      const originLeft = hasRect ? rect.left : fromX - baseW / 2;
      const originTop = hasRect ? rect.top : fromY - baseH / 2;
      const cx = originLeft + baseW / 2;
      const cy = originTop + baseH / 2;
      const spiralSign = cx <= toX ? 1 : -1;

      // หมอกแสงระเบิดฟุ้งเฉพาะบริเวณรอบมือเท่านั้น (รัศมีแคบ 24-58px)
      const mistPuffs = Array.from({ length: 14 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
        const dist = 20 + Math.random() * 44;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          startR: 12 + Math.random() * 12,
          endR: 32 + Math.random() * 22,
          life: 280 + Math.random() * 140,
          color: i % 2 === 0 ? sparkColor : color
        };
      });

      const ribbonGuide = {
        gatherX: cx,
        gatherY: cy - 22,
        targetOx: 0,
        targetOy: 0,
        helixRadius: 34,
        helixPhase: 0,
        helixTurns: 1.55
      };

      // ละอองแสงฟุ้งสั้นๆ แถวบนมือ แล้วรวมกลุ่มลอยวนเป็นเกลียวหางยาวเข้ากองทิ้ง
      const cols = 6;
      const rows = 8;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW;
          const sy = originTop + v * baseH;

          // ฟุ้งเฉพาะบริเวณรอบมือ (รัศมี 18-52px เหนือการ์ดเล็กน้อย)
          const burstAng = Math.atan2(sy - cy, sx - cx) + (Math.random() - 0.5) * 0.65;
          const burstDist = 18 + Math.random() * 34;

          particles.push({
            sx,
            sy,
            gatherX: cx + Math.cos(burstAng) * burstDist,
            gatherY: cy - 16 + Math.sin(burstAng) * burstDist,
            targetOx: (u - 0.5) * 42,
            targetOy: (v - 0.5) * 58,
            helixRadius: 22 + Math.random() * 24,
            helixPhase: ((r * cols + c) / (rows * cols)) * Math.PI * 2,
            helixTurns: 1.35 + Math.random() * 0.45,
            delay: Math.random() * 55,
            totalDuration: 620 + Math.random() * 150,
            size: 2.1 + Math.random() * 2.5,
            color: (r + c) % 3 === 0 ? '#FFFFFF' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 1060,
        cx,
        cy,
        lastToX: toX,
        lastToY: toY,
        targetSelector,
        color,
        sparkColor,
        spiralSign,
        ribbonGuide,
        mistPuffs,
        particles
      });

      ensureLoopRunning();
    }
  }));

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[45] pointer-events-none"
    />
  );
});

export default CardMagicVfxLayer;