import React, { useEffect, useRef } from 'react';
import {
  drawGlowSprite,
  drawStarSprite,
  getAdaptiveDpr,
  isMobileViewport
} from './vfxSprites';

/**
 * บรรยากาศละอองแสงและฝุ่นดาว 2 ชั้น (30 FPS Throttled + Resize Guard + Zero-Remount Pause)
 */
function AtmosphereCanvas({ layer = 'back', enabled = true, paused = false }) {
  const canvasRef = useRef(null);
  const pausedRef = useRef(Boolean(paused));
  const restartLoopRef = useRef(null);
  const clearAndStopRef = useRef(null);

  useEffect(() => {
    pausedRef.current = Boolean(paused);
    if (paused) {
      clearAndStopRef.current?.();
    } else if (enabled) {
      restartLoopRef.current?.();
    }
  }, [paused, enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    let rafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let lastDrawAt = 0;
    const FRAME_MS = 33; // ~30 FPS (ประหยัด GPU ลงครึ่งหนึ่งโดยยังลอยนุ่มเท่าเดิม)

    const mobile = isMobileViewport();
    const isFront = layer === 'front';
    const count = mobile ? (isFront ? 9 : 13) : isFront ? 14 : 20;
    const colors = ['#E6A66C', '#D49A2A', '#B191DC', '#E193AE', '#7EC5BE', '#FFFDF9'];

    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: isFront ? 1.8 + Math.random() * 2.4 : 2.8 + Math.random() * 4.0,
      vx: (Math.random() - 0.5) * (isFront ? 0.52 : 0.26),
      vy: -(0.18 + Math.random() * (isFront ? 0.48 : 0.26)),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.02 + Math.random() * 0.032,
      isStar: isFront && idx % 3 === 0,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    const drawFrame = (advance = true) => {
      ctx.clearRect(0, 0, width, height);
      if (pausedRef.current) return;

      for (const p of particles) {
        if (advance) {
          p.x += p.vx + Math.sin(p.phase) * 0.24;
          p.y += p.vy;
          p.phase += p.phaseSpeed;

          if (p.y < -24) {
            p.y = height + 24;
            p.x = Math.random() * width;
          }
          if (p.x < -24) p.x = width + 24;
          if (p.x > width + 24) p.x = -24;
        }

        const alpha = (isFront ? 0.28 : 0.18) + (Math.sin(p.phase) + 1) * (isFront ? 0.22 : 0.14);
        drawGlowSprite(ctx, p.x, p.y, p.r * 3.2, p.color, alpha, p.color);

        if (p.isStar) {
          drawStarSprite(ctx, p.x, p.y, p.r * 2.0, '#FFFDF9', alpha * 0.85, 0);
        }
      }
      ctx.globalAlpha = 1;
    };

    const setupSize = () => {
      const dpr = Math.min(1, getAdaptiveDpr('ambient'));
      const nextCssW = window.innerWidth;
      const nextCssH = window.innerHeight;
      const targetW = Math.max(1, Math.floor(nextCssW * dpr));
      const targetH = Math.max(1, Math.floor(nextCssH * dpr));

      if (
        canvas.width === targetW &&
        canvas.height === targetH &&
        canvas.style.width === `${nextCssW}px` &&
        canvas.style.height === `${nextCssH}px`
      ) {
        return;
      }

      width = nextCssW;
      height = nextCssH;
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // วาดเฟรมปัจจุบันคืนทันทีหลังรีไซส์เพื่อไม่ให้เกิดเฟรมว่างแวบตอนแถบ URL มือถือขยับ
      if (!pausedRef.current && !document.hidden) {
        drawFrame(false);
      }
    };

    const render = (now) => {
      if (document.hidden || pausedRef.current) {
        rafId = null;
        return;
      }

      if (now - lastDrawAt < FRAME_MS) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDrawAt = now;
      drawFrame(true);
      rafId = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (rafId || document.hidden || pausedRef.current) return;
      lastDrawAt = 0;
      rafId = requestAnimationFrame(render);
    };

    const clearAndStop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, width, height);
    };

    restartLoopRef.current = startLoop;
    clearAndStopRef.current = clearAndStop;

    setupSize();
    window.addEventListener('resize', setupSize);

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    startLoop();

    return () => {
      restartLoopRef.current = null;
      clearAndStopRef.current = null;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', setupSize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [layer, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none transition-opacity duration-200 ${
        layer === 'front' ? 'z-30' : 'z-0'
      } ${paused ? 'opacity-0' : 'opacity-100'}`}
    />
  );
}

export default React.memo(AtmosphereCanvas);