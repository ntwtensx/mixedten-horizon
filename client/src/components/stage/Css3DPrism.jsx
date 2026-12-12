import React, { useMemo } from 'react';

/**
 * วัตถุ 3D ทรงกองการ์ดขอบมนแท้ (CSS 3D Rounded Card Stack)
 * เรียงชั้นการ์ดมุมโค้งตามแกน Z ให้รับกับ borderRadius 100% พร้อมจำกัดจำนวนชั้นบนมือถือ/Lite Mode
 */
export default function Css3DPrism({
  width = 76,
  length = 104,
  height = 24,
  topBackground = 'linear-gradient(135deg, #D98A4E, #D49A2A)',
  sideColor = '#D9C7B0',
  borderRadius = 14,
  onClick,
  title,
  children,
  className = ''
}) {
  const safeHeight = Math.max(2, Number(height) || 2);

  const slices = useMemo(() => {
    const isLiteOrMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 640 || document.documentElement.classList.contains('perf-lite-mode'));
    const maxSlices = isLiteOrMobile ? 4 : 7;
    const step = isLiteOrMobile ? 4.5 : 3;
    const count = Math.max(2, Math.min(maxSlices, Math.ceil(safeHeight / step)));
    const arr = [];
    for (let i = 0; i < count; i += 1) {
      const ratio = i / count;
      arr.push({
        idx: i,
        z: Number((ratio * safeHeight).toFixed(2)),
        shadeAlpha: Number((0.26 - ratio * 0.2).toFixed(3)),
        isStripe: i % 2 === 1
      });
    }
    return arr;
  }, [safeHeight]);

  return (
    <div
      onClick={onClick}
      title={title}
      className={`relative preserve-3d select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
      style={{ width, height: length }}
    >
      {/* เงาฐานใต้สุดของกองการ์ด (translateZ(-1px) อยู่ใต้ slice-0 เสมอ) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          borderRadius,
          background: 'rgba(59, 49, 43, 0.22)',
          boxShadow: '0 6px 14px rgba(59, 49, 43, 0.26)',
          transform: 'translateZ(-1px) scale(0.98)'
        }}
      />

      {/* ชั้นการ์ดซ้อนขอบมนเรียงตามแกน Z */}
      {slices.map((sl) => (
        <div
          key={`slice-${sl.idx}`}
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius,
            backgroundColor: sideColor,
            backgroundImage: `linear-gradient(135deg, rgba(255,255,255,${sl.isStripe ? 0.16 : 0.06}) 0%, rgba(59,49,43,${sl.shadeAlpha}) 100%)`,
            border: sl.isStripe
              ? '1px solid rgba(255, 253, 249, 0.34)'
              : '1px solid rgba(59, 49, 43, 0.14)',
            transform: `translateZ(${sl.z}px)`
          }}
        />
      ))}

      {/* ด้านบน (Top Face — brightness 1.0) */}
      <div
        className="absolute inset-0 prism-face-top flex flex-col items-center justify-center border border-white/90 transition-shadow duration-200 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_0_14px_rgba(255,248,225,0.48),0_2px_6px_rgba(59,49,43,0.22)]"
        style={{
          background: topBackground,
          borderRadius,
          transform: `translateZ(${safeHeight}px)`,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65), 0 1px 2px rgba(59,49,43,0.18)'
        }}
      >
        {children}
      </div>
    </div>
  );
}