import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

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
 * วาดเปลวไฟจริง 1 ยอด (ทรงหยดไฟพริ้วไหว) สำหรับฉากเผาไพ่
 */
function drawFireTongue(ctx, x, y, width, height, sway, alpha, rainbowTipColor = '#D94B5A') {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const grad = ctx.createLinearGradient(0, height * 0.25, sway, -height);
  grad.addColorStop(0, '#FFFDF2');
  grad.addColorStop(0.26, '#FFD24C');
  grad.addColorStop(0.58, '#F25C2A');
  grad.addColorStop(0.84, rainbowTipColor);
  grad.addColorStop(1, 'rgba(138, 107, 193, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.25);
  ctx.bezierCurveTo(-width, height * 0.05, -width * 0.75 + sway * 0.4, -height * 0.55, sway, -height);
  ctx.bezierCurveTo(width * 0.75 + sway * 0.4, -height * 0.55, width, height * 0.05, 0, height * 0.25);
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
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  const segs = 14;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const wave =
      i === 0 || i === segs
        ? 0
        : Math.sin(t * 14 - now * 0.015) * (width * 0.78) + (Math.random() - 0.5) * 4;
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

    smoothBalanceRef.current += (beam.targetBalance - smoothBalanceRef.current) * 0.08;
    const t = Math.max(0.06, Math.min(0.94, 0.5 + (smoothBalanceRef.current / 100) * 0.44));

    const jitterX = Math.sin(now * 0.026) * 3.5;
    const jitterY = Math.cos(now * 0.022) * 3.5;
    const clashX = cPos.x + (dPos.x - cPos.x) * t + jitterX;
    const clashY = cPos.y + (dPos.y - cPos.y) * t + jitterY;

    const pulse = 1 + Math.sin(now * 0.012) * 0.16;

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

    drawFourPointStar(ctx, clashX, clashY, 38 * pulse, 8 * pulse, '#FFFFFF', 0.96, now * 0.005);
    drawFourPointStar(ctx, clashX, clashY, 26 * pulse, 5.5 * pulse, beam.defenderColorB, 0.86, -now * 0.007);

    for (let i = 0; i < 10; i += 1) {
      const phase = (now * 0.0024 + i * 0.1) % 1;
      const ang = (i * Math.PI) / 5 + now * 0.0018;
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

  /** ระเบิดดวลพลังเวท + แสงไพ่ลอยสลับข้ามโต๊ะ (ช้าและชัดขึ้น: 2.4 วิ) */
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

    if (elapsed < 1280) {
      const p = elapsed / 1280;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, loserPos.x, loserPos.y, Math.min(1, p * 1.35), 190, fx.winColorA, fx.winColorB);

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = fx.winColorB;
      ctx.lineWidth = (1 - p) * 8;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 18 + eased * 175, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.76;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = (1 - p) * 4.5;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 8 + eased * 130, 0, Math.PI * 2);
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

    if (elapsed >= 640 && elapsed <= 2300) {
      const p = (elapsed - 640) / 1660;
      const eased = easeInOutCubic(p);

      const midX = (winnerPos.x + loserPos.x) / 2;
      const midY = (winnerPos.y + loserPos.y) / 2;

      const xA = quadBezier(loserPos.x, midX - 110, winnerPos.x, eased);
      const yA = quadBezier(loserPos.y, midY - 30, winnerPos.y, eased);
      const xB = quadBezier(winnerPos.x, midX + 110, loserPos.x, eased);
      const yB = quadBezier(winnerPos.y, midY + 30, loserPos.y, eased);

      const glowA = ctx.createRadialGradient(xA, yA, 0, xA, yA, 36);
      glowA.addColorStop(0, '#FFFFFF');
      glowA.addColorStop(0.45, fx.winColorB);
      glowA.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowA;
      ctx.beginPath();
      ctx.arc(xA, yA, 36, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xA, yA, 22, 5.5, '#FFFFFF', Math.sin(p * Math.PI), p * 5);

      const glowB = ctx.createRadialGradient(xB, yB, 0, xB, yB, 36);
      glowB.addColorStop(0, '#FFFFFF');
      glowB.addColorStop(0.45, fx.loseColorB);
      glowB.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowB;
      ctx.beginPath();
      ctx.arc(xB, yB, 36, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xB, yB, 22, 5.5, '#FFFFFF', Math.sin(p * Math.PI), -p * 5);
    }

    ctx.restore();
  };

  /**
   * ไพ่เวทเพลิงสีรุ้งเผาการ์ด (2.65 วิ):
   * 1) ระเบิดไฟ "ฟุ่ม..!" กลางกองจั่ว (0 - 580ms)
   * 2) เปลวเพลิงพุ่งตรงเข้าหาตัวการ์ดที่จะถูกเผาของทุกคน (140 - 780ms)
   * 3) ลุกไหม้เป็นไฟจริงพร้อมสะเก็ดไฟปลิวตรงตัวการ์ดนั้นเต็มตา (450 - 1600ms)
   * 4) เถ้าเปลวไฟหมุนวนไหลกลับเข้ากองจั่ว (1250 - 1950ms)
   * 5) ลำแสงไพ่ใบใหม่พุ่งลงช่องการ์ดเดิมพร้อมแสงวาบเผยไพ่ใหม่ (1750 - 2620ms)
   */
  const renderRainbowBurn = (ctx, fx, elapsed, now) => {
    const { deckSelector, targets, embers, palette } = fx;
    const deckPos = resolveAnchorCenter(
      deckSelector,
      window.innerWidth * 0.45,
      window.innerHeight * 0.44
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // จังหวะที่ 1: ระเบิดเพลิงสีรุ้ง "ฟุ่ม..!" ที่กองจั่ว (0 - 600ms)
    if (elapsed < 600) {
      const p = elapsed / 600;
      const eased = easeOutQuart(p);
      const maxR = 175;
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, Math.min(1, p * 1.25), 148, '#F2542D', '#FFD24C');

      // เปลวไฟพวยพุ่งออกจากกองจั่ว 6 ยอด
      for (let i = 0; i < 6; i += 1) {
        const ox = (i - 2.5) * 14;
        const sway = Math.sin(now * 0.02 + i) * 10;
        drawFireTongue(
          ctx,
          deckPos.x + ox,
          deckPos.y + 16,
          16 * (1 - p * 0.35),
          (58 + (i % 2) * 26) * Math.sin(p * Math.PI),
          sway,
          (1 - p) * 0.95,
          palette[i % palette.length]
        );
      }

      palette.forEach((col, idx) => {
        const ringR = Math.max(6, 12 + eased * (maxR - idx * 16));
        ctx.globalAlpha = (1 - p) * 0.82;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.8, (1 - p) * 5.8);
        ctx.beginPath();
        ctx.arc(deckPos.x, deckPos.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // จังหวะที่ 2: เปลวเพลิงพุ่งไปเผาไพ่ของทุกคน (140 - 780ms)
    if (elapsed >= 140 && elapsed <= 780) {
      const p = (elapsed - 140) / 640;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.42));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 66 : -66);
        const ctrlY = (deckPos.y + pos.y) / 2 - 54;

        const hx = quadBezier(deckPos.x, ctrlX, pos.x, headT);
        const hy = quadBezier(deckPos.y, ctrlY, pos.y, headT);
        const tx = quadBezier(deckPos.x, ctrlX, pos.x, tailT);
        const ty = quadBezier(deckPos.y, ctrlY, pos.y, tailT);

        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, 'rgba(255,253,249,0)');
        grad.addColorStop(0.28, '#F2542D');
        grad.addColorStop(0.62, '#FFB830');
        grad.addColorStop(0.84, palette[idx % palette.length]);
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

        // หัวลูกไฟนำทาง
        drawFireTongue(ctx, hx, hy + 8, 15, 36, Math.sin(now * 0.03) * 8, 0.95, palette[idx % palette.length]);
        drawFourPointStar(ctx, hx, hy, 22, 5, '#FFFDF2', 0.92, p * 4);
      });
    }

    // จังหวะที่ 3: เปลวไฟลุกเผาไหม้จริงๆ บนตัวการ์ดใบนั้น (450 - 1620ms)
    if (elapsed >= 450 && elapsed <= 1620) {
      const p = (elapsed - 450) / 1170;
      const fireIntensity = p < 0.16 ? p / 0.16 : p > 0.78 ? (1 - p) / 0.22 : 1;

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);

        // แสงวาบจุดติดไฟตอนชนการ์ด
        if (p < 0.26) {
          drawCrispFlashBlink(ctx, pos.x, pos.y, p / 0.26, 110, '#F2542D', '#FFD24C');
        }

        // แสงไฟสีส้มแดงเรืองคลุมตัวการ์ด
        const fireHalo = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, 76 * fireIntensity);
        fireHalo.addColorStop(0, '#FFF8D6');
        fireHalo.addColorStop(0.35, 'rgba(255, 168, 44, 0.78)');
        fireHalo.addColorStop(0.68, 'rgba(232, 74, 42, 0.45)');
        fireHalo.addColorStop(1, 'rgba(138, 107, 193, 0)');
        ctx.globalAlpha = fireIntensity * 0.88;
        ctx.fillStyle = fireHalo;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 76 * fireIntensity, 0, Math.PI * 2);
        ctx.fill();

        // เปลวไฟ 7 ยอดพริ้วไหวเผาคลุมทั่วหน้าการ์ด
        for (let f = 0; f < 7; f += 1) {
          const ox = (f - 3) * (tgt.isMe ? 12 : 9);
          const oy = 22 + Math.sin(f * 1.7 + now * 0.025) * 6;
          const sway = Math.sin(now * 0.024 + f * 1.4) * 11;
          const h = (tgt.isMe ? 68 : 48) + Math.sin(now * 0.03 + f * 2.1) * 18;
          drawFireTongue(
            ctx,
            pos.x + ox,
            pos.y + oy,
            tgt.isMe ? 16 : 12,
            h * fireIntensity,
            sway,
            fireIntensity * 0.94,
            palette[(idx + f) % palette.length]
          );
        }

        // สะเก็ดไฟสีทอง-ส้มลอยพวยพุ่งเหนือการ์ดที่กำลังไหม้
        for (let s = 0; s < 8; s += 1) {
          const sp = ((elapsed * 0.0018 + s * 0.125) % 1);
          const sx = pos.x + Math.sin(s * 2.5 + sp * 6) * 28;
          const sy = pos.y + 18 - sp * 96;
          ctx.globalAlpha = (1 - sp) * fireIntensity * 0.95;
          ctx.fillStyle = s % 3 === 0 ? '#FFFFFF' : s % 2 === 0 ? '#FFD24C' : '#F25C2A';
          ctx.beginPath();
          ctx.arc(sx, sy, (1 - sp) * 3.4 + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // จังหวะที่ 4: เถ้าไฟสีรุ้งลอยไหลกลับเข้ากองจั่วกลาง (1260 - 1960ms)
    if (elapsed >= 1260 && elapsed <= 1960) {
      const p = (elapsed - 1260) / 700;
      const eased = easeInOutCubic(Math.min(1, p));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (pos.x + deckPos.x) / 2 + (idx % 2 === 0 ? -74 : 74);
        const ctrlY = (pos.y + deckPos.y) / 2 - 48;

        for (let k = 0; k < 4; k += 1) {
          const kt = Math.max(0, Math.min(1, eased - k * 0.06));
          const bx = quadBezier(pos.x, ctrlX + (k - 1.5) * 16, deckPos.x, kt);
          const by = quadBezier(pos.y, ctrlY + (k - 1.5) * 12, deckPos.y, kt);
          const col = k === 0 ? '#FFD24C' : palette[(idx + k) % palette.length];

          const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 24 - k * 3);
          glow.addColorStop(0, '#FFFFFF');
          glow.addColorStop(0.5, col);
          glow.addColorStop(1, 'rgba(255,253,249,0)');
          ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.9;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(bx, by, 24 - k * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // จังหวะที่ 5: ยิงลำแสงไพ่ใบใหม่ลงช่องการ์ดเดิมพร้อมแสงวาบ (1760 - 2620ms)
    if (elapsed >= 1760 && elapsed <= 2620) {
      const p = (elapsed - 1760) / 860;
      const travelP = Math.min(1, p / 0.58);
      const eased = easeOutCubic(travelP);

      if (p < 0.32) {
        drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, p / 0.32, 108, '#D49A2A', '#C5A6FF');
      }

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 52 : -52);
        const ctrlY = (deckPos.y + pos.y) / 2 - 42;
        const rx = quadBezier(deckPos.x, ctrlX, pos.x, eased);
        const ry = quadBezier(deckPos.y, ctrlY, pos.y, eased);
        const col = palette[(idx + 4) % palette.length];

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

        if (p >= 0.48) {
          drawCrispFlashBlink(ctx, pos.x, pos.y, (p - 0.48) / 0.52, 98, col, '#FFFDF9');
        }
      });
    }

    // สะเก็ดไฟสีรุ้งกระจายทั่วโต๊ะ
    for (const em of embers) {
      if (elapsed < em.delay) continue;
      const lp = Math.min(1, (elapsed - em.delay) / em.life);
      if (lp >= 1) continue;
      const ex = deckPos.x + em.dx * easeOutCubic(lp);
      const ey = deckPos.y + em.dy * easeOutCubic(lp) - lp * 42;
      ctx.globalAlpha = (1 - lp) * 0.9;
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

  /** จั่วไพ่: ชะลอลงเป็น 1.38 วิ ให้เห็นแสงวาบ -> ลำแสงวาร์ป -> รวมตัว -> แสงวาบลงช่องการ์ดชัดเจน */
  const renderDeckWarp = (ctx, fx, elapsed) => {
    const { fromX, fromY, targetSelector, colorA, colorB, sparks } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;

    const toX = liveTarget.x;
    const toY = liveTarget.y;
    const ctrlX = (fromX + toX) / 2 + fx.curveDir * 64;
    const ctrlY = (fromY + toY) / 2 - 72;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) แสงวาบที่กองจั่ว (0 - 440ms)
    if (!fx.skipOriginFlash && elapsed < 440) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 440, 112, colorA, colorB);
    }

    // 2) ลำแสงวาร์ปโค้งยาวชัดเจน (120 - 930ms)
    if (elapsed >= 120 && elapsed <= 930) {
      const p = (elapsed - 120) / 810;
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
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 18;
      for (let s = 0; s <= steps; s += 1) {
        const st = tailT + ((headT - tailT) * s) / steps;
        const px = quadBezier(fromX, ctrlX, toX, st);
        const py = quadBezier(fromY, ctrlY, toY, st);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 34);
      headGlow.addColorStop(0, '#FFFFFF');
      headGlow.addColorStop(0.45, colorB);
      headGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(hx, hy, 34, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointStar(ctx, hx, hy, 24, 6, '#FFFFFF', 0.96, p * 4);
    }

    // 3) อนุภาคดาวแตกออกแล้วพุ่งบีบตัวมารวมตรงตำแหน่งไพ่เป๊ะ
    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.28) {
        const bp = easeOutCubic(localP / 0.28);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        const wp = easeInOutCubic((localP - 0.28) / 0.72);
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
      const pg = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.45, sp.color);
      pg.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) วงแหวนดูดพลังรวมตัวก่อนเปิดไพ่ (640 - 910ms)
    if (elapsed >= 640 && elapsed <= 910) {
      const p = (elapsed - 640) / 270;
      const ringR = 66 * (1 - easeOutCubic(p)) + 8;
      ctx.globalAlpha = p * 0.9;
      ctx.strokeStyle = colorB;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(toX, toY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5) แสงวาบตอนไพ่ปรากฏลงช่องในมือ (860 - 1370ms)
    if (elapsed >= 860 && elapsed <= 1370) {
      const p = (elapsed - 860) / 510;
      drawCrispFlashBlink(ctx, toX, toY, p, 108, colorA, colorB);
    }

    ctx.restore();
  };

  /** ทิ้งไพ่: ชะลอลงเป็น 1.65 วิ ให้เห็นแสงกะพริบ -> หมอกระเบิดฟุ้ง -> อนุภาควนรวมตัวบนกองทิ้งชัดเจน */
  const renderDiscardDissolve = (ctx, fx, elapsed) => {
    const { cx, cy, targetSelector, color, sparkColor, mistPuffs, particles } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;
    const toX = liveTarget.x;
    const toY = liveTarget.y;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) แสงกะพริบวาบหนึ่งที่มือ (0 - 380ms)
    if (elapsed < 380) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 380, 122, color, sparkColor);
    }

    // 2) หมอกแสงระเบิดฟุ้งกระจายรอบมือ (0 - 760ms)
    if (elapsed < 760) {
      for (const puff of mistPuffs) {
        const p = Math.min(1, elapsed / puff.life);
        if (p >= 1) continue;
        const eased = easeOutCubic(p);
        const px = cx + puff.dx * eased;
        const py = cy + puff.dy * eased - eased * 26;
        const r = puff.startR + (puff.endR - puff.startR) * eased;
        const alpha = (1 - p) * (1 - p) * 0.56;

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

    // 3) อนุภาคไพ่ระเบิดฟุ้งแล้วลอยโค้งช้าๆ ไปรวมตัวเป็นรูปไพ่บนแท่นกองทิ้ง
    for (const pt of particles) {
      if (elapsed < pt.delay) continue;
      const localP = Math.min(1, (elapsed - pt.delay) / pt.totalDuration);
      if (localP >= 1) continue;

      let x;
      let y;
      let prevX;
      let prevY;
      let alpha;

      if (localP < 0.34) {
        const bp = easeOutCubic(localP / 0.34);
        const prevBp = easeOutCubic(Math.max(0, (localP - 0.04) / 0.34));
        x = pt.sx + pt.burstDx * bp;
        y = pt.sy + pt.burstDy * bp;
        prevX = pt.sx + pt.burstDx * prevBp;
        prevY = pt.sy + pt.burstDy * prevBp;
        alpha = 0.96;
      } else {
        const fp = easeInOutCubic((localP - 0.34) / 0.66);
        const prevFp = easeInOutCubic(Math.max(0, (localP - 0.39) / 0.66));
        const bx = pt.sx + pt.burstDx;
        const by = pt.sy + pt.burstDy;
        const tx = toX + pt.targetOx;
        const ty = toY + pt.targetOy;
        const cX = (bx + tx) / 2 + pt.swirlX;
        const cY = Math.min(by, ty) + pt.swirlY;

        x = quadBezier(bx, cX, tx, fp);
        y = quadBezier(by, cY, ty, fp);
        prevX = quadBezier(bx, cX, tx, prevFp);
        prevY = quadBezier(by, cY, ty, prevFp);
        alpha = fp > 0.88 ? (1 - fp) / 0.12 : 0.95;
      }

      ctx.globalAlpha = alpha * 0.54;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.4, pt.size * 0.9);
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

    // 4) รวมตัวก่อรูปไพ่และแฟลชผนึกที่กองทิ้ง (960 - 1640ms)
    if (elapsed >= 960 && elapsed <= 1640) {
      const p = (elapsed - 960) / 680;
      const eased = easeOutCubic(p);

      if (p < 0.44) {
        const ip = p / 0.44;
        ctx.globalAlpha = ip * 0.9;
        ctx.strokeStyle = sparkColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(toX, toY, 64 * (1 - ip) + 10, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const bp = (p - 0.44) / 0.56;
        drawCrispFlashBlink(ctx, toX, toY, bp, 88, color, sparkColor);
      }

      const baseGlow = ctx.createRadialGradient(toX, toY, 0, toX, toY, 30 + eased * 38);
      baseGlow.addColorStop(0, '#FFFFFF');
      baseGlow.addColorStop(0.5, sparkColor);
      baseGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.arc(toX, toY, 30 + eased * 38, 0, Math.PI * 2);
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
          life: 750 + Math.random() * 520,
          size: 3.2 + Math.random() * 4.6,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? winColorA : winColorB
        };
      });

      effectsRef.current.push({
        kind: 'duel_explosion',
        startTime: performance.now(),
        duration: 2400,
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
      const palette = ['#F2542D', '#FF9F1C', '#FFD24C', '#2A9D8F', '#3B9AB2', '#8A6BC1', '#D9548B'];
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

      const embers = Array.from({ length: 62 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 62 + (Math.random() - 0.5) * 0.28;
        const dist = 60 + Math.random() * 230;
        return {
          delay: Math.random() * 260,
          life: 1000 + Math.random() * 1100,
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          size: 2.5 + Math.random() * 4,
          color: i % 3 === 0 ? '#FFD24C' : i % 2 === 0 ? '#F2542D' : palette[i % palette.length]
        };
      });

      effectsRef.current.push({
        kind: 'rainbow_burn',
        startTime: performance.now(),
        duration: 2660,
        deckSelector: '[data-vfx-anchor="deck"]',
        targets,
        embers,
        palette
      });
      ensureLoopRunning();
    },

    triggerInstantFlash({ x, y, maxRadius = 112, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      effectsRef.current.push({
        kind: 'instant_flash',
        startTime: performance.now(),
        duration: 440,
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

      const sparks = Array.from({ length: 42 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const burstDist = 30 + Math.random() * 74;
        return {
          delay: Math.random() * 90,
          life: 720 + Math.random() * 210,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlJitterX: (Math.random() - 0.5) * 145,
          ctrlJitterY: (Math.random() - 0.5) * 110,
          endOx: (Math.random() - 0.5) * 44,
          endOy: (Math.random() - 0.5) * 56,
          size: 2.4 + Math.random() * 3.1,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 1390,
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

      const mistPuffs = Array.from({ length: 20 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.4;
        const dist = 36 + Math.random() * 88;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          startR: 14 + Math.random() * 16,
          endR: 42 + Math.random() * 34,
          life: 480 + Math.random() * 260,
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

          const angle = Math.atan2(sy - cy, sx - cx) + (Math.random() - 0.5) * 0.7;
          const burstDist = 42 + Math.random() * 92;

          particles.push({
            sx,
            sy,
            burstDx: Math.cos(angle) * burstDist,
            burstDy: Math.sin(angle) * burstDist - 16,
            targetOx: (u - 0.5) * 48,
            targetOy: (v - 0.5) * 64,
            swirlX: (Math.random() - 0.5) * 195,
            swirlY: -65 - Math.random() * 115,
            delay: Math.random() * 110,
            totalDuration: 1020 + Math.random() * 320,
            size: 2.2 + Math.random() * 2.9,
            color: (r + c) % 3 === 0 ? '#FFFFFF' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 1660,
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