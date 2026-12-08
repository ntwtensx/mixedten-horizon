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
  const intensity = p < 0.22 ? p / 0.22 : Math.pow(1 - (p - 0.22) / 0.78, 1.6);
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

  const flareLen = (26 + eased * maxRadius * 0.95) * intensity;
  ctx.globalAlpha = intensity * 0.9;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x, y, flareLen, Math.max(1.5, 4.5 * intensity), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.5, 3.8 * intensity), flareLen * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = intensity * 0.85;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1, 4.5 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, 10 + eased * maxRadius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  drawFourPointStar(ctx, x, y, 36 * intensity, 7 * intensity, '#FFFFFF', intensity, p * 0.6);
}

/**
 * วาดลำแสงเวทมนตร์ 1 เส้นพร้อมแกนสว่างและคลื่นพลังสั่นสะเทือน
 */
function drawEnergyBeam(ctx, x1, y1, x2, y2, colorA, colorB, width, now) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;

  const nx = -dy / dist;
  const ny = dx / dist;

  // ชั้นเรืองแสงด้านนอก
  const outerGrad = ctx.createLinearGradient(x1, y1, x2, y2);
  outerGrad.addColorStop(0, colorA);
  outerGrad.addColorStop(0.6, colorB);
  outerGrad.addColorStop(1, '#FFFFFF');

  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = width * 2.2;
  ctx.globalAlpha = 0.34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // ชั้นลำแสงหลัก
  ctx.lineWidth = width;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // แกนกลางสีขาวสว่าง
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, width * 0.38);
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // เส้นสายฟ้าพันรอบลำแสง
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  const segs = 12;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const wave =
      i === 0 || i === segs
        ? 0
        : Math.sin(t * 14 - now * 0.018) * (width * 0.75) + (Math.random() - 0.5) * 4;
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
  const duelBeamRef = useRef(null); // สถานะลำแสงดวลต่อเนื่องบนโต๊ะ 3D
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

      // 1. วาดลำแสงดวลพลังเวทต่อเนื่อง (หากกำลังดวลกันอยู่)
      const duelBeam = duelBeamRef.current;
      if (duelBeam) {
        renderContinuousDuelBeam(ctx, duelBeam, now);
      }

      // 2. วาดเอฟเฟกต์จังหวะสั้นทั้งหมด (วาบ / วาร์ป / สลายทิ้ง / ระเบิดดวล / ไพ่สลับ)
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
          renderRainbowBurn(ctx, fx, elapsed);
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

    // ไล่ค่าระดับการดันลำแสงให้นุ่มนวล (-100..100)
    smoothBalanceRef.current += (beam.targetBalance - smoothBalanceRef.current) * 0.1;
    const t = Math.max(0.06, Math.min(0.94, 0.5 + (smoothBalanceRef.current / 100) * 0.44));

    const jitterX = Math.sin(now * 0.032) * 3.5;
    const jitterY = Math.cos(now * 0.027) * 3.5;
    const clashX = cPos.x + (dPos.x - cPos.x) * t + jitterX;
    const clashY = cPos.y + (dPos.y - cPos.y) * t + jitterY;

    const pulse = 1 + Math.sin(now * 0.015) * 0.14;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // ลำแสงฝั่ง Challenger พุ่งเข้าหาจุดปะทะ
    drawEnergyBeam(
      ctx,
      cPos.x,
      cPos.y,
      clashX,
      clashY,
      beam.challengerColorA,
      beam.challengerColorB,
      (11 + Math.max(0, smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    // ลำแสงฝั่ง Defender พุ่งสวนเข้าหาจุดปะทะ
    drawEnergyBeam(
      ctx,
      dPos.x,
      dPos.y,
      clashX,
      clashY,
      beam.defenderColorA,
      beam.defenderColorB,
      (11 + Math.max(0, -smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    // ลูกบอลพลังงานกลางจุดปะทะ
    const orbR = 36 * pulse;
    const orbGrad = ctx.createRadialGradient(clashX, clashY, 0, clashX, clashY, orbR * 1.9);
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.32, '#FFF5D6');
    orbGrad.addColorStop(0.62, beam.challengerColorA);
    orbGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');

    ctx.globalAlpha = 0.94;
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(clashX, clashY, orbR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // ประกายดาวปะทะหมุนเร็ว
    drawFourPointStar(ctx, clashX, clashY, 34 * pulse, 7 * pulse, '#FFFFFF', 0.95, now * 0.006);
    drawFourPointStar(
      ctx,
      clashX,
      clashY,
      24 * pulse,
      5 * pulse,
      beam.defenderColorB,
      0.85,
      -now * 0.008
    );

    // สะเก็ดพลังกระจายออกจากจุดปะทะ
    for (let i = 0; i < 8; i += 1) {
      const phase = ((now * 0.003 + i * 0.125) % 1);
      const ang = (i * Math.PI) / 4 + now * 0.002;
      const dist = 14 + phase * 62;
      const sx = clashX + Math.cos(ang) * dist;
      const sy = clashY + Math.sin(ang) * dist;
      ctx.globalAlpha = (1 - phase) * 0.9;
      ctx.fillStyle = i % 2 === 0 ? beam.challengerColorB : beam.defenderColorB;
      ctx.beginPath();
      ctx.arc(sx, sy, (1 - phase) * 4.5 + 1, 0, Math.PI * 2);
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

    // 1. แสงระเบิดใหญ่ใส่ผู้แพ้ (0 - 900ms)
    if (elapsed < 900) {
      const p = elapsed / 900;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, loserPos.x, loserPos.y, Math.min(1, p * 1.4), 175, fx.winColorA, fx.winColorB);

      // วงแหวนแรงอัด 2 ชั้น
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = fx.winColorB;
      ctx.lineWidth = (1 - p) * 7;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 16 + eased * 155, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = (1 - p) * 4;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 8 + eased * 115, 0, Math.PI * 2);
      ctx.stroke();

      // สะเก็ดระเบิดพุ่งกระจาย
      for (const sh of fx.shards) {
        const sp = Math.min(1, elapsed / sh.life);
        if (sp >= 1) continue;
        const se = easeOutCubic(sp);
        const sx = loserPos.x + sh.dx * se;
        const sy = loserPos.y + sh.dy * se;
        ctx.globalAlpha = (1 - sp) * 0.95;
        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.arc(sx, sy, sh.size * (1 - sp * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. เส้นแสงไพ่ 2 ใบลอยสลับข้ามโต๊ะระหว่างผู้ชนะกับผู้แพ้ (450 - 1550ms)
    if (elapsed >= 450 && elapsed <= 1550) {
      const p = (elapsed - 450) / 1100;
      const eased = easeInOutCubic(p);

      const midX = (winnerPos.x + loserPos.x) / 2;
      const midY = (winnerPos.y + loserPos.y) / 2;

      // ไพ่จากผู้แพ้พุ่งมาหาผู้ชนะ (โค้งฝั่งซ้าย)
      const xA = quadBezier(loserPos.x, midX - 95, winnerPos.x, eased);
      const yA = quadBezier(loserPos.y, midY - 25, winnerPos.y, eased);
      // ไพ่จากผู้ชนะพุ่งไปหาผู้แพ้ (โค้งฝั่งขวา)
      const xB = quadBezier(winnerPos.x, midX + 95, loserPos.x, eased);
      const yB = quadBezier(winnerPos.y, midY + 25, loserPos.y, eased);

      const glowA = ctx.createRadialGradient(xA, yA, 0, xA, yA, 32);
      glowA.addColorStop(0, '#FFFFFF');
      glowA.addColorStop(0.45, fx.winColorB);
      glowA.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowA;
      ctx.beginPath();
      ctx.arc(xA, yA, 32, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xA, yA, 18, 4.5, '#FFFFFF', Math.sin(p * Math.PI));

      const glowB = ctx.createRadialGradient(xB, yB, 0, xB, yB, 32);
      glowB.addColorStop(0, '#FFFFFF');
      glowB.addColorStop(0.45, fx.loseColorB);
      glowB.addColorStop(1, 'rgba(255,253,249,0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.96;
      ctx.fillStyle = glowB;
      ctx.beginPath();
      ctx.arc(xB, yB, 32, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, xB, yB, 18, 4.5, '#FFFFFF', Math.sin(p * Math.PI));
    }

    ctx.restore();
  };

  const renderRainbowBurn = (ctx, fx, elapsed) => {
    const { deckSelector, targets, embers, palette } = fx;
    const deckPos = resolveAnchorCenter(
      deckSelector,
      window.innerWidth * 0.45,
      window.innerHeight * 0.44
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // จังหวะที่ 1: ระเบิดเพลิงสีรุ้งกลางกองจั่ว (0 - 460ms)
    if (elapsed < 460) {
      const p = elapsed / 460;
      const eased = easeOutQuart(p);
      const maxR = 148;
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, Math.min(1, p * 1.4), 128, '#D94B5A', '#7FD1FF');

      palette.forEach((col, idx) => {
        const ringR = Math.max(4, 10 + eased * (maxR - idx * 14));
        ctx.globalAlpha = (1 - p) * 0.78;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.5, (1 - p) * 5.2);
        ctx.beginPath();
        ctx.arc(deckPos.x, deckPos.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // จังหวะที่ 2: เปลวไฟสีรุ้งพุ่งไปเผาไพ่ของทุกคน (140 - 600ms)
    if (elapsed >= 140 && elapsed <= 620) {
      const p = (elapsed - 140) / 480;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.38));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 58 : -58);
        const ctrlY = (deckPos.y + pos.y) / 2 - 48;

        const hx = quadBezier(deckPos.x, ctrlX, pos.x, headT);
        const hy = quadBezier(deckPos.y, ctrlY, pos.y, headT);
        const tx = quadBezier(deckPos.x, ctrlX, pos.x, tailT);
        const ty = quadBezier(deckPos.y, ctrlY, pos.y, tailT);

        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, 'rgba(255,253,249,0)');
        grad.addColorStop(0.3, palette[idx % palette.length]);
        grad.addColorStop(0.65, palette[(idx + 2) % palette.length]);
        grad.addColorStop(1, '#FFFFFF');

        ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.95;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 14; s += 1) {
          const st = tailT + ((headT - tailT) * s) / 14;
          const px = quadBezier(deckPos.x, ctrlX, pos.x, st);
          const py = quadBezier(deckPos.y, ctrlY, pos.y, st);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        drawFourPointStar(ctx, hx, hy, 22, 5, '#FFFFFF', 0.92, p * 4);
      });
    }

    // จังหวะที่ 3: เผาไพ่ทุกคนสลายเป็นเถ้าสีรุ้งไหลกลับเข้ากองจั่ว (520 - 980ms)
    if (elapsed >= 480 && elapsed <= 1020) {
      const p = (elapsed - 480) / 540;
      const eased = easeInOutCubic(Math.min(1, p));

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        if (p < 0.4) {
          drawCrispFlashBlink(
            ctx,
            pos.x,
            pos.y,
            p / 0.4,
            84,
            palette[idx % palette.length],
            palette[(idx + 3) % palette.length]
          );
        }

        const ctrlX = (pos.x + deckPos.x) / 2 + (idx % 2 === 0 ? -64 : 64);
        const ctrlY = (pos.y + deckPos.y) / 2 - 42;
        const bx = quadBezier(pos.x, ctrlX, deckPos.x, eased);
        const by = quadBezier(pos.y, ctrlY, deckPos.y, eased);

        const col = palette[(idx + 1) % palette.length];
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 26);
        glow.addColorStop(0, '#FFFFFF');
        glow.addColorStop(0.5, col);
        glow.addColorStop(1, 'rgba(255,253,249,0)');
        ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.92;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 26, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // จังหวะที่ 4: สับแล้วแจกไพ่ใบใหม่สีรุ้งพุ่งกลับคืนให้ทุกคน (840 - 1440ms)
    if (elapsed >= 840 && elapsed <= 1440) {
      const p = (elapsed - 840) / 600;
      const eased = easeOutCubic(Math.min(1, p));

      if (p < 0.35) {
        drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, p / 0.35, 92, '#D49A2A', '#C5A6FF');
      }

      targets.forEach((tgt, idx) => {
        const pos = resolveAnchorCenter(tgt.selector, tgt.fallbackX, tgt.fallbackY);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 44 : -44);
        const ctrlY = (deckPos.y + pos.y) / 2 - 36;
        const rx = quadBezier(deckPos.x, ctrlX, pos.x, eased);
        const ry = quadBezier(deckPos.y, ctrlY, pos.y, eased);

        const col = palette[(idx + 4) % palette.length];
        const orb = ctx.createRadialGradient(rx, ry, 0, rx, ry, 24);
        orb.addColorStop(0, '#FFFFFF');
        orb.addColorStop(0.45, col);
        orb.addColorStop(1, 'rgba(255,253,249,0)');
        ctx.globalAlpha = (1 - Math.max(0, (p - 0.72) / 0.28)) * 0.95;
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(rx, ry, 24, 0, Math.PI * 2);
        ctx.fill();

        if (p >= 0.68) {
          drawCrispFlashBlink(ctx, pos.x, pos.y, (p - 0.68) / 0.32, 76, col, '#FFFDF9');
        }
      });
    }

    // ละอองไฟสีรุ้งฟุ้งรอบโต๊ะตลอดเหตุการณ์
    for (const em of embers) {
      if (elapsed < em.delay) continue;
      const lp = Math.min(1, (elapsed - em.delay) / em.life);
      if (lp >= 1) continue;
      const ex = deckPos.x + em.dx * easeOutCubic(lp);
      const ey = deckPos.y + em.dy * easeOutCubic(lp) - lp * 28;
      ctx.globalAlpha = (1 - lp) * 0.9;
      ctx.fillStyle = em.color;
      ctx.beginPath();
      ctx.arc(ex, ey, em.size * (1 - lp * 0.4), 0, Math.PI * 2);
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

  const renderDeckWarp = (ctx, fx, elapsed) => {
    const { fromX, fromY, targetSelector, colorA, colorB, sparks } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;

    const toX = liveTarget.x;
    const toY = liveTarget.y;
    const ctrlX = (fromX + toX) / 2 + fx.curveDir * 52;
    const ctrlY = (fromY + toY) / 2 - 58;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (!fx.skipOriginFlash && elapsed < 270) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 270, 96, colorA, colorB);
    }

    if (elapsed >= 50 && elapsed <= 450) {
      const p = (elapsed - 50) / 400;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.36));

      const hx = quadBezier(fromX, ctrlX, toX, headT);
      const hy = quadBezier(fromY, ctrlY, toY, headT);
      const tx = quadBezier(fromX, ctrlX, toX, tailT);
      const ty = quadBezier(fromY, ctrlY, toY, tailT);

      const beamGrad = ctx.createLinearGradient(tx, ty, hx, hy);
      beamGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      beamGrad.addColorStop(0.45, colorA);
      beamGrad.addColorStop(0.82, colorB);
      beamGrad.addColorStop(1, '#FFFFFF');

      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.96;
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 7.5;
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

      const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 28);
      headGlow.addColorStop(0, '#FFFFFF');
      headGlow.addColorStop(0.45, colorB);
      headGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(hx, hy, 28, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointStar(ctx, hx, hy, 20, 5, '#FFFFFF', 0.95);
    }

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

      const r = sp.size * (1 - localP * 0.25);
      const pg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.45, sp.color);
      pg.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (elapsed >= 300 && elapsed <= 435) {
      const p = (elapsed - 300) / 135;
      const ringR = 54 * (1 - easeOutCubic(p)) + 6;
      ctx.globalAlpha = p * 0.85;
      ctx.strokeStyle = colorB;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(toX, toY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (elapsed >= 405 && elapsed <= 740) {
      const p = (elapsed - 405) / 335;
      drawCrispFlashBlink(ctx, toX, toY, p, 92, colorA, colorB);
    }

    ctx.restore();
  };

  const renderDiscardDissolve = (ctx, fx, elapsed) => {
    const { cx, cy, targetSelector, color, sparkColor, mistPuffs, particles } = fx;

    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;
    const toX = liveTarget.x;
    const toY = liveTarget.y;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 220) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 220, 108, color, sparkColor);
    }

    if (elapsed < 440) {
      for (const puff of mistPuffs) {
        const p = Math.min(1, elapsed / puff.life);
        if (p >= 1) continue;
        const eased = easeOutCubic(p);
        const px = cx + puff.dx * eased;
        const py = cy + puff.dy * eased - eased * 18;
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

      ctx.globalAlpha = alpha * 0.48;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.2, pt.size * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(x, y);
      ctx.stroke();

      const glow = ctx.createRadialGradient(x, y, 0, x, y, pt.size * 2.5);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.45, pt.color);
      glow.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.94;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (elapsed >= 560 && elapsed <= 960) {
      const p = (elapsed - 560) / 400;
      const eased = easeOutCubic(p);

      if (p < 0.45) {
        const ip = p / 0.45;
        ctx.globalAlpha = ip * 0.85;
        ctx.strokeStyle = sparkColor;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(toX, toY, 54 * (1 - ip) + 10, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const bp = (p - 0.45) / 0.55;
        drawCrispFlashBlink(ctx, toX, toY, bp, 72, color, sparkColor);
      }

      const baseGlow = ctx.createRadialGradient(toX, toY, 0, toX, toY, 26 + eased * 32);
      baseGlow.addColorStop(0, '#FFFFFF');
      baseGlow.addColorStop(0.5, sparkColor);
      baseGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.arc(toX, toY, 26 + eased * 32, 0, Math.PI * 2);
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

      const shards = Array.from({ length: 42 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const dist = 55 + Math.random() * 145;
        return {
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          life: 480 + Math.random() * 380,
          size: 3 + Math.random() * 4.2,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? winColorA : winColorB
        };
      });

      effectsRef.current.push({
        kind: 'duel_explosion',
        startTime: performance.now(),
        duration: 1600,
        winnerSeatIndex,
        loserSeatIndex,
        winColorA,
        winColorB,
        loseColorB,
        shards
      });
      ensureLoopRunning();
    },

    triggerRainbowBurn({ affectedSeatIndices = [], mySeatIndex = -1 }) {
      const palette = ['#E55362', '#D98A4E', '#D49A2A', '#2A9D8F', '#3B9AB2', '#8A6BC1', '#D9548B'];
      const targets = affectedSeatIndices.map((sIdx) => {
        const isMe = sIdx === mySeatIndex;
        return {
          seatIndex: sIdx,
          selector: isMe ? '[data-vfx-anchor="hand"]' : `[data-seat-orbit="${sIdx}"]`,
          fallbackX: window.innerWidth * 0.5,
          fallbackY: isMe ? window.innerHeight * 0.84 : window.innerHeight * 0.24
        };
      });

      const embers = Array.from({ length: 48 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.25;
        const dist = 50 + Math.random() * 190;
        return {
          delay: Math.random() * 180,
          life: 620 + Math.random() * 680,
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          size: 2.2 + Math.random() * 3.4,
          color: palette[i % palette.length]
        };
      });

      effectsRef.current.push({
        kind: 'rainbow_burn',
        startTime: performance.now(),
        duration: 1480,
        deckSelector: '[data-vfx-anchor="deck"]',
        targets,
        embers,
        palette
      });
      ensureLoopRunning();
    },
    triggerInstantFlash({ x, y, maxRadius = 96, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      effectsRef.current.push({
        kind: 'instant_flash',
        startTime: performance.now(),
        duration: 270,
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

      const sparks = Array.from({ length: 34 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.25;
        const burstDist = 26 + Math.random() * 62;
        return {
          delay: Math.random() * 50,
          life: 390 + Math.random() * 110,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlJitterX: (Math.random() - 0.5) * 120,
          ctrlJitterY: (Math.random() - 0.5) * 90,
          endOx: (Math.random() - 0.5) * 40,
          endOy: (Math.random() - 0.5) * 52,
          size: 2.2 + Math.random() * 2.8,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 760,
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

      const mistPuffs = Array.from({ length: 14 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
        const dist = 30 + Math.random() * 68;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          startR: 12 + Math.random() * 14,
          endR: 34 + Math.random() * 28,
          life: 280 + Math.random() * 150,
          color: i % 2 === 0 ? sparkColor : color
        };
      });

      const cols = 8;
      const rows = 9;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW;
          const sy = originTop + v * baseH;

          const angle = Math.atan2(sy - cy, sx - cx) + (Math.random() - 0.5) * 0.7;
          const burstDist = 34 + Math.random() * 76;

          particles.push({
            sx,
            sy,
            burstDx: Math.cos(angle) * burstDist,
            burstDy: Math.sin(angle) * burstDist - 12,
            targetOx: (u - 0.5) * 46,
            targetOy: (v - 0.5) * 62,
            swirlX: (Math.random() - 0.5) * 165,
            swirlY: -50 - Math.random() * 95,
            delay: Math.random() * 65,
            totalDuration: 620 + Math.random() * 210,
            size: 2 + Math.random() * 2.6,
            color: (r + c) % 3 === 0 ? '#FFFFFF' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 980,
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