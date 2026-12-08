import React, { useEffect, useRef } from 'react';

/**
 * บรรยากาศละอองแสง 2 ชั้น (Depth Atmosphere)
 * - layer="back": วาดหลังฉาก 3D (ละอองใหญ่ ฟุ้งนุ่ม เคลื่อนที่ช้า)
 * - layer="front": วาดหน้าฉาก 3D แบบ pointer-events-none (หิ่งห้อยแสงอุ่นละเอียด)
 */
export default function AtmosphereCanvas({ layer = 'back', atmosphere = 'warm-cream', enabled = true }) {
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
    const count = isFront ? 24 : 32;
    const colors =
      atmosphere === 'warm-cream'
        ? ['#D98A4E', '#D49A2A', '#FFFDF9', '#C46D8A']
        : ['#5A9A6E', '#2A9D8F', '#FFFDF9', '#3B9AB2'];

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: isFront ? 1.6 + Math.random() * 2.4 : 2.6 + Math.random() * 4.5,
      vx: (Math.random() - 0.5) * (isFront ? 0.35 : 0.18),
      vy: -(0.12 + Math.random() * (isFront ? 0.34 : 0.18)),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.012 + Math.random() * 0.02,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(p.phase) * 0.16;
        p.y += p.vy;
        p.phase += p.phaseSpeed;

        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        const alpha = (isFront ? 0.28 : 0.18) + (Math.sin(p.phase) + 1) * (isFront ? 0.24 : 0.14);

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'rgba(255, 253, 249, 0)');

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [layer, atmosphere, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${layer === 'front' ? 'z-30' : 'z-0'}`}
    />
  );
}