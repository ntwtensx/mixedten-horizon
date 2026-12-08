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

/**
 * วาดแสงกะพริบวาบ 1 จังหวะ (คมชัด สว่างพุ่งขึ้นเร็วแล้วจางหายอย่างนุ่มนวล)
 */
function drawCrispFlashBlink(ctx, x, y, p, maxRadius, colorA, colorB) {
  if (p < 0 || p > 1) return;
  // แสงพุ่งสูงสุดเร็วในช่วง 0..0.22 แล้วลดระดับลง
  const intensity = p < 0.22 ? p / 0.22 : Math.pow(1 - (p - 0.22) / 0.78, 1.6);
  const eased = easeOutQuart(p);
  const r = 18 + eased * maxRadius;

  // แสงแฟลชทรงกลมแกนขาวสว่าง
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

  // เส้นแฟลร์แนวนอน + แนวตั้งให้ดูเหมือนแสงวาบจริง
  const flareLen = (26 + eased * maxRadius * 0.95) * intensity;
  ctx.globalAlpha = intensity * 0.9;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x, y, flareLen, Math.max(1.5, 4.5 * intensity), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.5, 3.8 * intensity), flareLen * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();

  // วงแหวนคลื่นกระแทกแสง
  ctx.globalAlpha = intensity * 0.85;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1, 4.5 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, 10 + eased * maxRadius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  drawFourPointStar(ctx, x, y, 36 * intensity, 7 * intensity, '#FFFFFF', intensity, p * 0.6);
}

const CardMagicVfxLayer = forwardRef(function CardMagicVfxLayer(_, ref) {
  const canvasRef = useRef(null);
  const effectsRef = useRef([]);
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
        }

        active.push(fx);
      }

      effectsRef.current = active;

      if (active.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const renderInstantFlash = (ctx, fx, elapsed) => {
    const p = elapsed / fx.duration;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCrispFlashBlink(ctx, fx.x, fx.y, p, fx.maxRadius, fx.colorA, fx.colorB);
    ctx.restore();
  };

  /**
   * แอนิเมชันจั่วไพ่:
   * 1) ระเบิดแสงวาบที่กองจั่วกลาง (0 - 250ms)
   * 2) ลำแสงและอนุภาคดาวพุ่งวาร์ปติดตามพิกัด DOM จริงของไพ่ใบใหม่ แล้วบีบตัวรวมกันตรงจุดที่ไพ่จะแสดง (60 - 440ms)
   * 3) ระเบิดแสงวาบอีกครั้งตรงตำแหน่งไพ่ในมือตอนรวมตัวครบ (400 - 700ms)
   */
  const renderDeckWarp = (ctx, fx, elapsed) => {
    const { fromX, fromY, targetSelector, colorA, colorB, sparks } = fx;

    // อัปเดตพิกัดปลายทางสดทุกเฟรมให้ตรงกับตำแหน่งจริงของไพ่ใบนั้นในมือ
    const liveTarget = resolveAnchorCenter(targetSelector, fx.lastToX, fx.lastToY);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;

    const toX = liveTarget.x;
    const toY = liveTarget.y;
    const ctrlX = (fromX + toX) / 2 + fx.curveDir * 52;
    const ctrlY = (fromY + toY) / 2 - 58;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // จังหวะที่ 1: แสงระเบิดวาบที่กองจั่วกลาง (0 - 270ms)
    if (!fx.skipOriginFlash && elapsed < 270) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 270, 96, colorA, colorB);
    }

    // จังหวะที่ 2: ลำแสงวาร์ปพุ่งเข้าหาตำแหน่งไพ่ใบใหม่ (50 - 445ms)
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

      // หัวลำแสงนำทาง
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

    // อนุภาคดาวที่ระเบิดออกแล้วพุ่งบีบตัวมารวมกันตรงพิกัดไพ่ใบใหม่เป๊ะ
    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.28) {
        // แตกกระจายออกจากกองจั่ว
        const bp = easeOutCubic(localP / 0.28);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        // พุ่งโค้งมารวมตัวกันเป็นจุดเดียวตรงกึ่งกลางช่องไพ่ใหม่ (endOx/endOy หดเข้าหา 0)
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

    // วงแหวนดึงพลังรวมตัว (Implosion Ring) ที่จุดแสดงไพ่ก่อนวาบ (300 - 430ms)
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

    // จังหวะที่ 3: ระเบิดแสงวาบหนึ่งตอนเข้ามาในมือ ตรงตำแหน่งไพ่เป๊ะ (405 - 740ms)
    if (elapsed >= 405 && elapsed <= 740) {
      const p = (elapsed - 405) / 335;
      drawCrispFlashBlink(ctx, toX, toY, p, 92, colorA, colorB);
    }

    ctx.restore();
  };

  /**
   * แอนิเมชันทิ้งไพ่:
   * 1) แสงกะพริบวาบหนึ่งตรงไพ่ในมือ (0 - 210ms)
   * 2) ระเบิดสลายแบบฟุ้งกระจายด้วยกลุ่มหมอกแสง+ละอองที่มือ (0 - 380ms)
   * 3) อนุภาคทั้งหมดหมุนวนลอยขึ้นไปรวมตัวกันก่อรูปเป็นไพ่ที่กองทิ้ง 3D (200 - 940ms)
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

    // จังหวะที่ 1: แสงกะพริบวาบหนึ่งตรงตำแหน่งไพ่ในมือ (0 - 220ms)
    if (elapsed < 220) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 220, 108, color, sparkColor);
    }

    // จังหวะที่ 2: หมอกแสงฟุ้งระเบิดกระจายรอบมือ (0 - 440ms)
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

    // จังหวะที่ 3: อนุภาคไพ่ระเบิดฟุ้งออกมาก่อนแล้วค่อยๆ ลอยไปรวมตัวที่กองไพ่ทิ้ง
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
        // เฟสระเบิดฟุ้งออกจากตัวไพ่ที่มือ
        const bp = easeOutCubic(localP / 0.34);
        const prevBp = easeOutCubic(Math.max(0, (localP - 0.04) / 0.34));
        x = pt.sx + pt.burstDx * bp;
        y = pt.sy + pt.burstDy * bp;
        prevX = pt.sx + pt.burstDx * prevBp;
        prevY = pt.sy + pt.burstDy * prevBp;
        alpha = 0.96;
      } else {
        // เฟสสลายลอยโค้งไปรวมตัวประกอบเป็นไพ่ที่กองทิ้ง 3D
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

      // หางละอองฟุ้ง
      ctx.globalAlpha = alpha * 0.48;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.2, pt.size * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(x, y);
      ctx.stroke();

      // เม็ดแสงหลัก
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

    // จังหวะที่ 4: รวมตัวกันก่อรูปไพ่และแสงวาบเบาๆ ที่กองทิ้ง (560 - 960ms)
    if (elapsed >= 560 && elapsed <= 960) {
      const p = (elapsed - 560) / 400;
      const eased = easeOutCubic(p);

      // วงแหวนดูดอนุภาคเข้าจุดรวมตัว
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

      // แสงเรืองรองฐานกองทิ้ง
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

      // หมอกแสงฟุ้งระเบิดรอบมือ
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

      // อนุภาคจากเนื้อไพ่ระเบิดฟุ้งออกแล้วหมุนวนรวมตัวเป็นไพ่ที่กองทิ้ง
      const cols = 8;
      const rows = 9;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW;
          const sy = originTop + v * baseH;

          // ทิศทางระเบิดฟุ้งออกจากกึ่งกลางไพ่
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
      className="fixed inset-0 z-50 pointer-events-none"
    />
  );
});

export default CardMagicVfxLayer;