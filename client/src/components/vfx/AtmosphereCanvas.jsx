import React, { useEffect, useRef } from 'react';

function drawTinyStar(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const ang = (i * Math.PI) / 4;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * บรรยากาศละอองแสงและฝุ่นดาว 2 ชั้นสำหรับโทน Cozy Fancy
 */
export default function AtmosphereCanvas({ layer = 'back', enabled = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    let rafId = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const isFront = layer === 'front';
    const count = isFront ? 26 : 36;
    const colors = ['#E6A66C', '#D49A2A', '#B191DC', '#E193AE', '#7EC5BE', '#FFFDF9'];

    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: isFront ? 1.8 + Math.random() * 2.8 : 2.8 + Math.random() * 4.8,
      vx: (Math.random() - 0.5) * (isFront ? 0.28 : 0.14),
      vy: -(0.10 + Math.random() * (isFront ? 0.26 : 0.14)),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.01 + Math.random() * 0.018,
      isStar: isFront && idx % 3 === 0,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    const render = () => {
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

        const alpha = (isFront ? 0.30 : 0.19) + (Math.sin(p.phase) + 1) * (isFront ? 0.25 : 0.15);

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.isStar) {
          drawTinyStar(ctx, p.x, p.y, p.r * 2.2, '#FFFDF9', alpha * 0.9);
        }
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [layer, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${layer === 'front' ? 'z-30' : 'z-0'}`}
    />
  );
}