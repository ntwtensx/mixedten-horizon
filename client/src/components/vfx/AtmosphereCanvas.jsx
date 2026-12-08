import React, { useEffect, useRef } from 'react';
import {
  drawGlowSprite,
  drawStarSprite,
  getAdaptiveDpr,
  isMobileViewport
} from './vfxSprites';

/**
 * บรรยากาศละอองแสงและฝุ่นดาว 2 ชั้น (60 FPS Mobile Optimized)
 * - ใช้ Pre-baked Glow & Star Sprites แทน createRadialGradient รายเฟรม
 * - หยุดวาดอัตโนมัติเมื่อพับแท็บหรือช่วงดวลเวทเพื่อคืน GPU ให้ลำแสงดวล
 */
export default function AtmosphereCanvas({ layer = 'back', enabled = true, paused = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled || paused) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    let rafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const setupSize = () => {
      const dpr = getAdaptiveDpr('ambient');
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupSize();
    window.addEventListener('resize', setupSize);

    const mobile = isMobileViewport();
    const isFront = layer === 'front';
    const count = mobile ? (isFront ? 16 : 20) : isFront ? 24 : 32;
    const colors = ['#E6A66C', '#D49A2A', '#B191DC', '#E193AE', '#7EC5BE', '#FFFDF9'];

    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: isFront ? 1.8 + Math.random() * 2.6 : 2.8 + Math.random() * 4.4,
      vx: (Math.random() - 0.5) * (isFront ? 0.28 : 0.14),
      vy: -(0.1 + Math.random() * (isFront ? 0.26 : 0.14)),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.01 + Math.random() * 0.018,
      isStar: isFront && idx % 3 === 0,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(p.phase) * 0.14;
        p.y += p.vy;
        p.phase += p.phaseSpeed;

        if (p.y < -24) {
          p.y = height + 24;
          p.x = Math.random() * width;
        }
        if (p.x < -24) p.x = width + 24;
        if (p.x > width + 24) p.x = -24;

        const alpha = (isFront ? 0.3 : 0.19) + (Math.sin(p.phase) + 1) * (isFront ? 0.24 : 0.15);
        drawGlowSprite(ctx, p.x, p.y, p.r * 3.3, p.color, alpha, p.color);

        if (p.isStar) {
          drawStarSprite(ctx, p.x, p.y, p.r * 2.1, '#FFFDF9', alpha * 0.88, 0);
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', setupSize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [layer, enabled, paused]);

  if (!enabled || paused) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${layer === 'front' ? 'z-30' : 'z-0'}`}
    />
  );
}