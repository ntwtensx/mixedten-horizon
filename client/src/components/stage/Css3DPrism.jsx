import React from 'react';

/**
 * วัตถุ 3D ทรงเรขาคณิตแท้ (CSS 3D Prism)
 * ประกอบจากด้านบน ด้านหน้า และด้านขวา พร้อมไล่ความสว่างจริง (1.0 / 0.92 / 0.78)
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
  return (
    <div
      onClick={onClick}
      title={title}
      className={`relative preserve-3d select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
      style={{ width, height: length }}
    >
      {/* ฐานเงาใต้แท่งวัตถุ */}
      <div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          background: 'rgba(59, 49, 43, 0.22)',
          filter: 'blur(8px)',
          transform: 'translateZ(1px) scale(0.96)'
        }}
      />

      {/* ด้านหน้า (South Face — brightness 0.78) */}
      <div
        className="absolute left-0 bottom-0 prism-face-front pointer-events-none"
        style={{
          width,
          height,
          background: sideColor,
          transformOrigin: 'bottom center',
          transform: 'rotateX(-90deg)',
          borderBottomLeftRadius: 6,
          borderBottomRightRadius: 6
        }}
      />

      {/* ด้านขวา (East Face — brightness 0.92) */}
      <div
        className="absolute top-0 right-0 prism-face-right pointer-events-none"
        style={{
          width: height,
          height: length,
          background: sideColor,
          transformOrigin: 'right center',
          transform: 'rotateY(90deg)',
          borderTopRightRadius: 6,
          borderBottomRightRadius: 6
        }}
      />

      {/* ด้านบน (Top Face — brightness 1.0) */}
      <div
        className="absolute inset-0 prism-face-top flex flex-col items-center justify-center border border-white/90 transition-transform duration-200 group-hover:scale-[1.03]"
        style={{
          background: topBackground,
          borderRadius,
          transform: `translateZ(${height}px)`,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)'
        }}
      >
        {children}
      </div>
    </div>
  );
}