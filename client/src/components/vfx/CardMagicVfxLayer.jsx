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
    y: rect.top + rect.height / 2
  };
}

function resolveTableCenter() {
  const deck = resolveAnchorCenter('[data-vfx-anchor="deck"]', window.innerWidth * 0.45, window.innerHeight * 0.44);
  const discard = resolveAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.55, window.innerHeight * 0.42);
  return {
    x: (deck.x + discard.x) / 2,
    y: (deck.y + discard.y) / 2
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
  const r = 20 + eased * maxRadius;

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

  const flareLen = (28 + eased * maxRadius * 0.98) * intensity;
  ctx.globalAlpha = intensity * 0.92;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x, y, flareLen, Math.max(1.8, 5 * intensity), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.8, 4.2 * intensity), flareLen * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = intensity * 0.88;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, 5 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, 10 + eased * maxRadius * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  drawFourPointStar(ctx, x, y, 42 * intensity, 8 * intensity, '#FFFFFF', intensity, p * 0.9);
}

/**
 * วาดเปลวไฟสีรุ้งสวยงาม (Prismatic Rainbow Fire Tongue) ไล่ครบ 7 เฉดพร้อมแกนขาวมุก
 */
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

  // แกนในขาวมุกเรืองแสง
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
  ctx.lineWidth = width * 2.3;
  ctx.globalAlpha = 0.36;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = width;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, width * 0.38);
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.8;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  const segs = 14;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const wave =
      i === 0 || i === segs
        ? 0
        : Math.sin(t * 14 - now * 0.018) * (width * 0.82) + (Math.random() - 0.5) * 4.5;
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

  const renderContinuousDuelBeam = (ctx, beam, now) => {
    const cPos = resolveAnchorCenter(
      `[data-seat-index="${beam.challengerSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.72
    );
    const dPos = resolveAnchorCenter(
      `[data-seat-index="${beam.defenderSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.25
    );

    smoothBalanceRef.current += (beam.targetBalance - smoothBalanceRef.current) * 0.09;
    const t = Math.max(0.06, Math.min(0.94, 0.5 + (smoothBalanceRef.current / 100) * 0.44));

    const jitterX = Math.sin(now * 0.03) * 3.8;
    const jitterY = Math.cos(now * 0.025) * 3.8;
    const clashX = cPos.x + (dPos.x - cPos.x) * t + jitterX;
    const clashY = cPos.y + (dPos.y - cPos.y) * t + jitterY;

    const pulse = 1 + Math.sin(now * 0.014) * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawEnergyBeam(
      ctx,
      cPos.x,
      cPos.y,
      clashX,
      clashY,
      beam.challengerColorA,
      beam.challengerColorB,
      (12 + Math.max(0, smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    drawEnergyBeam(
      ctx,
      dPos.x,
      dPos.y,
      clashX,
      clashY,
      beam.defenderColorA,
      beam.defenderColorB,
      (12 + Math.max(0, -smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    const orbR = 40 * pulse;
    const orbGrad = ctx.createRadialGradient(clashX, clashY, 0, clashX, clashY, orbR * 2);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.32, '#FFF5D6');
    orbGrad.addColorStop(0.62, beam.challengerColorA);
    orbGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

    ctx.globalAlpha = 0.95;
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(clashX, clashY, orbR * 2, 0, Math.PI * 2);
    ctx.fill();

    drawFourPointStar(ctx, clashX, clashY, 38 * pulse, 8 * pulse, '#FFFFFF', 0.96, now * 0.006);
    drawFourPointStar(ctx, clashX, clashY, 26 * pulse, 5.5 * pulse, beam.defenderColorB, 0.86, -now * 0.008);

    for (let i = 0; i < 10; i += 1) {
      const phase = (now * 0.0028 + i * 0.1) % 1;
      const ang = (i * Math.PI) / 5 + now * 0.002;
      const dist = 16 + phase * 68;
      const sx = clashX + Math.cos(ang) * dist;
      const sy = clashY + Math.sin(ang) * dist;
      ctx.globalAlpha = (1 - phase) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? beam.challengerColorB : beam.defenderColorB;
      ctx.beginPath();
      ctx.arc(sx, sy, (1 - phase) * 4.8 + 1, 0, Math.PI * 2);
      ctx.fill();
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

  /**
   * ไพ่เวทไฟสีรุ้งเผาการ์ด (2.15 วิ) — แสงสีรุ้งและเปลวไฟสีรุ้งเต็มสเปกตรัมสวยงาม
   */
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

    // 1) ระเบิดแสงสีรุ้งและเปลวไฟสีรุ้งกลางกองจั่ว (0 - 500ms)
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

    // 2) ลำไฟสีรุ้งพุ่งตรงไปเผาการ์ดของทุกคน (100 - 620ms)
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

    // 3) เปลวไฟสีรุ้งและแสงสีรุ้งลุกโชนเผาไหม้บนตัวการ์ดจริง (340 - 1340ms)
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

        // รัศมีแสงสีรุ้งหลากชั้นคลุมตัวการ์ด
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

        // เปลวไฟสีรุ้ง 7 ยอดพริ้วไหวทั่วหน้าการ์ด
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

        // สะเก็ดไฟและดาวสีรุ้งลอยพวยพุ่งเหนือการ์ด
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

    // 4) เถ้าแสงสีรุ้งหมุนไหลกลับเข้ากองจั่ว (960 - 1540ms)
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

    // 5) ลำแสงสีรุ้งแจกไพ่ใบใหม่ลงช่องเดิมพร้อมแสงวาบ (1360 - 2120ms)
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

        if (p >= 0.46) {
          drawCrispFlashBlink(ctx, pos.x, pos.y, (p - 0.46) / 0.54, 96, col, '#FFFFFF');
        }
      });
    }

    // สะเก็ดแสงสีรุ้งกระจายทั่วโต๊ะ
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
   * จั่วไพ่: อนูแสงวิ่งเร็วขึ้นและกระชับ (880ms) ซิงค์กับไพ่ในมือเฟดขึ้นที่ 420ms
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

    // 1) แสงวาบที่กองจั่ว (0 - 280ms)
    if (!fx.skipOriginFlash && elapsed < 280) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 280, 106, colorA, colorB);
    }

    // 2) ลำแสงวาร์ปวิ่งเร็วขึ้น (55 - 520ms)
    if (elapsed >= 55 && elapsed <= 520) {
      const p = (elapsed - 55) / 465;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.42));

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

    // 3) อนุภาคดาววิ่งเร็วพุ่งบีบตัวลงตรงช่องการ์ดจริง
    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.25) {
        const bp = easeOutCubic(localP / 0.25);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        const wp = easeInOutCubic((localP - 0.25) / 0.75);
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

    // 4) วงแหวนดูดพลัง (310 - 470ms)
    if (elapsed >= 310 && elapsed <= 470) {
      const p = (elapsed - 310) / 160;
      const ringR = 58 * (1 - easeOutCubic(p)) + 8;
      ctx.globalAlpha = p * 0.9;
      ctx.strokeStyle = colorB;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(toX, toY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5) แสงวาบตอนไพ่เข้ามือ (425 - 860ms)
    if (elapsed >= 425 && elapsed <= 860) {
      const p = (elapsed - 425) / 435;
      drawCrispFlashBlink(ctx, toX, toY, p, 102, colorA, colorB);
    }

    ctx.restore();
  };

  /**
   * ทิ้งไพ่ (1.18 วิ):
   * 1) แสงกะพริบวาบ + หมอกระเบิดฟุ้งที่มือ
   * 2) อนูแสงของการ์ดพุ่งฟุ้งกระจายไปทั่วหน้าโต๊ะก่อน (0 - 38%)
   * 3) จากนั้นลอยหมุนวนเป็นเกลียว (Swirling Vortex) พุ่งเข้ามารวมตัวกันที่กองไพ่ทิ้ง (38 - 100%)
   */
  const renderDiscardDissolve = (ctx, fx, elapsed) => {
    const { cx, cy, targetSelector, color, sparkColor, mistPuffs, particles } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;
    const toX = liveTarget.x;
    const toY = liveTarget.y;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) แสงกะพริบวาบที่มือ (0 - 270ms)
    if (elapsed < 270) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 270, 118, color, sparkColor);
    }

    // 2) หมอกแสงฟุ้งกระจายรอบมือและหน้าโต๊ะ (0 - 560ms)
    if (elapsed < 560) {
      for (const puff of mistPuffs) {
        const p = Math.min(1, elapsed / puff.life);
        if (p >= 1) continue;
        const eased = easeOutCubic(p);
        const px = puff.ox + puff.dx * eased;
        const py = puff.oy + puff.dy * eased - eased * 18;
        const r = puff.startR + (puff.endR - puff.startR) * eased;
        const alpha = (1 - p) * (1 - p) * 0.52;

        const mGrad = ctx.createRadialGradient(px, py, 0, px, py, r);
        mGrad.addColorStop(0, '#FFFDF9');
        mGrad.addColorStop(0.4, puff.color);
        mGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

        ctx.globalAlpha = alpha;
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3) อนูแสงการ์ดฟุ้งกระจายทั่วโต๊ะก่อน แล้วหมุนวนเป็นเกลียวรวมตัวที่กองไพ่ทิ้ง
    for (const pt of particles) {
      if (elapsed < pt.delay) continue;
      const localP = Math.min(1, (elapsed - pt.delay) / pt.totalDuration);
      if (localP >= 1) continue;

      let x;
      let y;
      let prevX;
      let prevY;
      let alpha;

      const split = 0.38;
      if (localP < split) {
        // เฟส 1: ฟุ้งกระจายไปทั่วหน้าโต๊ะกลม
        const sp = easeOutCubic(localP / split);
        const prevSp = easeOutCubic(Math.max(0, (localP - 0.05) / split));
        x = pt.sx + (pt.scatterX - pt.sx) * sp;
        y = pt.sy + (pt.scatterY - pt.sy) * sp;
        prevX = pt.sx + (pt.scatterX - pt.sx) * prevSp;
        prevY = pt.sy + (pt.scatterY - pt.sy) * prevSp;
        alpha = 0.96;
      } else {
        // เฟส 2: ลอยหมุนวนเป็นเกลียว (Polar Vortex) พุ่งเข้ารวมตัวที่กองไพ่ทิ้งแบบไร้รอยต่อ
        const vp = easeInOutCubic((localP - split) / (1 - split));
        const prevVp = easeInOutCubic(Math.max(0, (localP - 0.06 - split) / (1 - split)));

        const tx = toX + pt.targetOx;
        const ty = toY + pt.targetOy;
        const dx0 = pt.scatterX - tx;
        const dy0 = pt.scatterY - ty;
        const r0 = Math.hypot(dx0, dy0);
        const ang0 = Math.atan2(dy0, dx0);

        const curR = r0 * (1 - vp);
        const curAng = ang0 - vp * pt.swirlRad;
        x = tx + Math.cos(curAng) * curR;
        y = ty + Math.sin(curAng) * curR;

        const prevR = r0 * (1 - prevVp);
        const prevAng = ang0 - prevVp * pt.swirlRad;
        prevX = tx + Math.cos(prevAng) * prevR;
        prevY = ty + Math.sin(prevAng) * prevR;

        alpha = vp > 0.88 ? (1 - vp) / 0.12 : 0.95;
      }

      // หางแสงเกลียวหมุนวน
      ctx.globalAlpha = alpha * 0.56;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.4, pt.size * 0.92);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(x, y);
      ctx.stroke();

      const glow = ctx.createRadialGradient(x, y, 0, x, y, pt.size * 2.8);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.45, pt.color);
      glow.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) รวมตัวก่อรูปไพ่และแสงวาบที่กองทิ้ง (620 - 1160ms)
    if (elapsed >= 620 && elapsed <= 1160) {
      const p = (elapsed - 620) / 540;
      const eased = easeOutCubic(p);

      if (p < 0.42) {
        const ip = p / 0.42;
        ctx.globalAlpha = ip * 0.92;
        ctx.strokeStyle = sparkColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(toX, toY, 62 * (1 - ip) + 10, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const bp = (p - 0.42) / 0.58;
        drawCrispFlashBlink(ctx, toX, toY, bp, 88, color, sparkColor);
      }

      const baseGlow = ctx.createRadialGradient(toX, toY, 0, toX, toY, 28 + eased * 36);
      baseGlow.addColorStop(0, '#FFFFFF');
      baseGlow.addColorStop(0.5, sparkColor);
      baseGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.arc(toX, toY, 28 + eased * 36, 0, Math.PI * 2);
      ctx.fill();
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
      if (!duelBeamRef.current) {
        smoothBalanceRef.current = config.targetBalance || 0;
      }
      duelBeamRef.current = config;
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

    triggerInstantFlash({ x, y, maxRadius = 108, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      effectsRef.current.push({
        kind: 'instant_flash',
        startTime: performance.now(),
        duration: 300,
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

      const sparks = Array.from({ length: 40 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 40 + (Math.random() - 0.5) * 0.25;
        const burstDist = 28 + Math.random() * 68;
        return {
          delay: Math.random() * 55,
          life: 440 + Math.random() * 140,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlJitterX: (Math.random() - 0.5) * 130,
          ctrlJitterY: (Math.random() - 0.5) * 95,
          endOx: (Math.random() - 0.5) * 40,
          endOy: (Math.random() - 0.5) * 52,
          size: 2.4 + Math.random() * 3,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 880,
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
      const baseW = hasRect ? rect.width : 66;
      const baseH = hasRect ? rect.height : 96;
      const originLeft = hasRect ? rect.left : fromX - baseW / 2;
      const originTop = hasRect ? rect.top : fromY - baseH / 2;
      const cx = originLeft + baseW / 2;
      const cy = originTop + baseH / 2;

      // พิกัดกึ่งกลางโต๊ะสำหรับกระจายอนูแสงฟุ้งไปทั่วหน้าโต๊ะก่อนหมุนวนรวมตัว
      const tableCenter = resolveTableCenter();
      const spreadScale = Math.min(1, window.innerWidth / 520);

      const mistPuffs = Array.from({ length: 22 }, (_, i) => {
        const onTable = i >= 12;
        const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.45;
        const dist = onTable
          ? (80 + Math.random() * 145) * spreadScale
          : 36 + Math.random() * 82;
        return {
          ox: onTable ? tableCenter.x : cx,
          oy: onTable ? tableCenter.y : cy,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist * (onTable ? 0.68 : 1),
          startR: 14 + Math.random() * 16,
          endR: 40 + Math.random() * 34,
          life: 380 + Math.random() * 210,
          color: i % 2 === 0 ? sparkColor : color
        };
      });

      const cols = 8;
      const rows = 10;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW;
          const sy = originTop + v * baseH;

          // ฟุ้งกระจายไปทั่วหน้าโต๊ะกลมแบบวงรีรับมุมมอง Isometric
          const scatterAng = Math.random() * Math.PI * 2;
          const scatterRad = (95 + Math.random() * 175) * spreadScale;
          const scatterX = tableCenter.x + Math.cos(scatterAng) * scatterRad;
          const scatterY = tableCenter.y + Math.sin(scatterAng) * scatterRad * 0.68;

          particles.push({
            sx,
            sy,
            scatterX,
            scatterY,
            targetOx: (u - 0.5) * 48,
            targetOy: (v - 0.5) * 64,
            // หมุนวน 1.15 - 1.75 รอบก่อนรวมตัวลงกองไพ่ทิ้ง
            swirlRad: (1.15 + Math.random() * 0.6) * Math.PI * 2,
            delay: Math.random() * 70,
            totalDuration: 760 + Math.random() * 220,
            size: 2.2 + Math.random() * 2.9,
            color: (r + c) % 3 === 0 ? '#FFFFFF' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 1180,
        cx,
        cy,
        lastToX: toX,
        lastToY: toY,
        targetSelector,
        color,
        sparkColor,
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