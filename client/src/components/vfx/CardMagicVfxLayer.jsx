import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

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

function drawFourPointStar(ctx, x, y, outerR, innerR, color, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * HTML5 Canvas Layer เฉพาะทางสำหรับแอนิเมชันเวทมนตร์ของไพ่:
 * 1) triggerDeckWarp: ระเบิดแสงที่กองจั่วกลาง แล้ววาร์ปเป็นลำแสง+ละอองดาวเข้าสู่กองมือ
 * 2) triggerDiscardDissolve: ไพ่แตกสลายเป็นอนุภาคแสง แล้วลอยโค้งไปรวมตัวประกอบเป็นไพ่ที่กองทิ้ง
 */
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

        if (fx.kind === 'deck_warp') {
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

  const renderDeckWarp = (ctx, fx, elapsed) => {
    const { fromX, fromY, toX, toY, ctrlX, ctrlY, colorA, colorB, sparks } = fx;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // ช่วงที่ 1: แสงระเบิดที่กองจั่วกลาง (0 - 380ms)
    if (elapsed < 380) {
      const p = elapsed / 380;
      const eased = easeOutCubic(p);
      const radius = 14 + eased * 78;

      const grad = ctx.createRadialGradient(fromX, fromY, 0, fromX, fromY, radius);
      grad.addColorStop(0, '#FFFDF9');
      grad.addColorStop(0.35, colorB);
      grad.addColorStop(0.7, colorA);
      grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fromX, fromY, radius, 0, Math.PI * 2);
      ctx.fill();

      // วงแหวนแสงระเบิด
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = Math.max(1, (1 - p) * 4.5);
      ctx.beginPath();
      ctx.arc(fromX, fromY, 12 + eased * 66, 0, Math.PI * 2);
      ctx.stroke();

      drawFourPointStar(ctx, fromX, fromY, 26 * (1 - p * 0.5), 6 * (1 - p * 0.5), '#FFFDF9', 1 - p);
    }

    // ช่วงที่ 2: ลำแสงวาร์ปพุ่งจากกองจั่วเข้าสู่มือ (90 - 520ms)
    if (elapsed >= 90 && elapsed <= 540) {
      const p = (elapsed - 90) / 450;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.34));

      const hx = quadBezier(fromX, ctrlX, toX, headT);
      const hy = quadBezier(fromY, ctrlY, toY, headT);
      const tx = quadBezier(fromX, ctrlX, toX, tailT);
      const ty = quadBezier(fromY, ctrlY, toY, tailT);

      const beamGrad = ctx.createLinearGradient(tx, ty, hx, hy);
      beamGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      beamGrad.addColorStop(0.5, colorA);
      beamGrad.addColorStop(0.85, colorB);
      beamGrad.addColorStop(1, '#FFFDF9');

      // เส้นโค้งลำแสงหลัก
      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.95;
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 7;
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

      // ดาวนำขบวนวาร์ป
      const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 28);
      headGlow.addColorStop(0, '#FFFDF9');
      headGlow.addColorStop(0.45, colorB);
      headGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(hx, hy, 28, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointStar(ctx, hx, hy, 18, 4.5, '#FFFDF9', 0.95);
    }

    // ละอองแสงที่ระเบิดออกแล้วดูดวาร์ปเข้าสู่มือ
    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.34) {
        // จังหวะแตกกระจายจากกองจั่ว
        const bp = easeOutCubic(localP / 0.34);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        // จังหวะถูกดูดวาร์ปเข้าสู่มือ
        const wp = easeInOutCubic((localP - 0.34) / 0.66);
        const sx = fromX + sp.burstDx;
        const sy = fromY + sp.burstDy;
        x = quadBezier(sx, sp.ctrlX, toX + sp.endOx, wp);
        y = quadBezier(sy, sp.ctrlY, toY + sp.endOy, wp);
        alpha = wp > 0.85 ? (1 - wp) / 0.15 : 1;
      }

      const r = sp.size * (1 - localP * 0.35);
      const pg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      pg.addColorStop(0, '#FFFDF9');
      pg.addColorStop(0.45, sp.color);
      pg.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // ช่วงที่ 3: แสงวาร์ปแตกบานตอนไพ่เข้ามือ (420 - 760ms)
    if (elapsed >= 420 && elapsed <= 760) {
      const p = (elapsed - 420) / 340;
      const eased = easeOutCubic(p);
      const r = 10 + eased * 62;

      const bloom = ctx.createRadialGradient(toX, toY, 0, toX, toY, r);
      bloom.addColorStop(0, '#FFFDF9');
      bloom.addColorStop(0.4, colorB);
      bloom.addColorStop(0.75, colorA);
      bloom.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = (1 - p) * 0.8;
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(toX, toY, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.strokeStyle = colorB;
      ctx.lineWidth = (1 - p) * 3;
      ctx.beginPath();
      ctx.arc(toX, toY, 8 + eased * 54, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  };

  const renderDiscardDissolve = (ctx, fx, elapsed) => {
    const { rect, toX, toY, color, sparkColor, particles } = fx;

    ctx.save();

    // ช่วงที่ 1: เงาไพ่เรืองแสงแล้วค่อยๆ สลายหายไป (0 - 260ms)
    if (rect && elapsed < 260) {
      const p = elapsed / 260;
      const alpha = (1 - p) * 0.72;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2 - p * 18;
      const w = rect.width * (1 + p * 0.06);
      const h = rect.height * (1 - p * 0.12);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sparkColor;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // ช่วงที่ 2: อนุภาคไพ่สลายตัวแล้วลอยโค้งไปรวมตัวเป็นรูปไพ่ที่กองทิ้ง
    ctx.globalCompositeOperation = 'lighter';

    for (const pt of particles) {
      if (elapsed < pt.delay) {
        // จุดเรืองแสงเกาะบนไพ่ก่อนปลิวออก
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const localP = Math.min(1, (elapsed - pt.delay) / pt.flightDuration);
      const eased = easeInOutCubic(localP);

      // ระยะสลายและลอยโค้งไปยังพิกัดรูปสี่เหลี่ยมไพ่บนแท่นกองทิ้ง
      const x = quadBezier(pt.sx, pt.ctrlX, pt.tx, eased);
      const y = quadBezier(pt.sy, pt.ctrlY, pt.ty, eased);

      // จุดก่อนหน้าสำหรับวาดหางแสง
      const prevT = Math.max(0, eased - 0.08);
      const px = quadBezier(pt.sx, pt.ctrlX, pt.tx, prevT);
      const py = quadBezier(pt.sy, pt.ctrlY, pt.ty, prevT);

      const fadeOut = localP > 0.9 ? (1 - localP) / 0.1 : 1;

      // หางละอองเวท
      ctx.globalAlpha = fadeOut * 0.52;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.2, pt.size * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();

      // เม็ดแสงหลัก
      const glow = ctx.createRadialGradient(x, y, 0, x, y, pt.size * 2.4);
      glow.addColorStop(0, '#FFFDF9');
      glow.addColorStop(0.45, pt.color);
      glow.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = fadeOut * 0.92;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // ช่วงที่ 3: รวมตัวกันก่อรูปไพ่บนกองทิ้ง (520 - 940ms)
    if (elapsed >= 520 && elapsed <= 940) {
      const p = (elapsed - 520) / 420;
      const eased = easeOutCubic(p);

      // วงแหวนดูดแสงเข้า (Implosion) แล้วกระจายแฟลช
      const ringR = p < 0.45 ? 54 * (1 - p / 0.45) + 12 : 12 + ((p - 0.45) / 0.55) * 58;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = sparkColor;
      ctx.lineWidth = 3 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(toX, toY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // เงาไพ่เรืองแสงที่เพิ่งรวมตัวเสร็จ
      const flashAlpha = p < 0.35 ? (p / 0.35) * 0.85 : ((1 - p) / 0.65) * 0.85;
      const cardGlow = ctx.createRadialGradient(toX, toY, 0, toX, toY, 30 + eased * 32);
      cardGlow.addColorStop(0, '#FFFDF9');
      cardGlow.addColorStop(0.45, sparkColor);
      cardGlow.addColorStop(0.8, color);
      cardGlow.addColorStop(1, 'rgba(255, 253, 249, 0)');

      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = cardGlow;
      ctx.beginPath();
      ctx.arc(toX, toY, 30 + eased * 32, 0, Math.PI * 2);
      ctx.fill();

      drawFourPointStar(ctx, toX, toY, 24 * flashAlpha, 5 * flashAlpha, '#FFFDF9', flashAlpha);
    }

    ctx.restore();
  };

  useImperativeHandle(ref, () => ({
    triggerDeckWarp({ fromX, fromY, toX, toY, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      const midX = (fromX + toX) / 2;
      const midY = (fromY + toY) / 2;
      const curveOffset = (fromX > toX ? -1 : 1) * 55;
      const ctrlX = midX + curveOffset;
      const ctrlY = midY - 68;

      const sparks = Array.from({ length: 28 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.3;
        const burstDist = 28 + Math.random() * 54;
        return {
          delay: Math.random() * 65,
          life: 440 + Math.random() * 190,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlX: ctrlX + (Math.random() - 0.5) * 110,
          ctrlY: ctrlY + (Math.random() - 0.5) * 80,
          endOx: (Math.random() - 0.5) * 34,
          endOy: (Math.random() - 0.5) * 20,
          size: 2.2 + Math.random() * 2.8,
          color: i % 3 === 0 ? '#FFF3D1' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 780,
        fromX,
        fromY,
        toX,
        toY,
        ctrlX,
        ctrlY,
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
      color = '#D98A4E',
      sparkColor = '#FDECD8'
    }) {
      const hasRect = Boolean(rect && rect.width > 10 && rect.height > 10);
      const baseW = hasRect ? rect.width : 58;
      const baseH = hasRect ? rect.height : 84;
      const originLeft = hasRect ? rect.left : fromX - baseW / 2;
      const originTop = hasRect ? rect.top : fromY - baseH / 2;

      const cols = 7;
      const rows = 9;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW + (Math.random() - 0.5) * 5;
          const sy = originTop + v * baseH + (Math.random() - 0.5) * 5;

          // เป้าหมายเรียงตัวเป็นสี่เหลี่ยมไพ่บนกองทิ้ง
          const tx = toX + (u - 0.5) * 46;
          const ty = toY + (v - 0.5) * 62;

          // โค้งหมุนวนกลางอากาศก่อนพุ่งรวมตัว
          const swirlX = (Math.random() - 0.5) * 160;
          const swirlY = -55 - Math.random() * 90;

          particles.push({
            sx,
            sy,
            tx,
            ty,
            ctrlX: (sx + tx) / 2 + swirlX,
            ctrlY: Math.min(sy, ty) + swirlY,
            delay: v * 110 + Math.random() * 75, // สลายไล่จากขอบบนลงล่าง
            flightDuration: 470 + Math.random() * 190,
            size: 2.1 + Math.random() * 2.5,
            color: (r + c) % 3 === 0 ? '#FFFDF9' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 960,
        rect: hasRect ? rect : null,
        toX,
        toY,
        color,
        sparkColor,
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