import React from 'react';

/**
 * ลำแสงประกอบตัวเป็นการ์ดแบบ CSS 3D Native
 * ฝังลงบนตัวการ์ดโดยตรงเพื่อให้เอียงตามมุม Isometric 3D บนโต๊ะและองศาพัดในมือเป๊ะ 100%
 */
export default function CardLightAssembly({
  colorA = '#D98A4E',
  colorB = '#FEF5D6',
  delay = '0s'
}) {
  return (
    <div
      aria-hidden="true"
      className="card-light-assembly"
      style={{
        '--asm-a': colorA,
        '--asm-b': colorB,
        '--asm-delay': delay
      }}
    >
      {/* แสงพื้นหลังก่อรูปการ์ด */}
      <div className="card-asm-fill" />

      {/* เส้นลำแสง 4 ด้านวิ่งประกอบขอบการ์ดจริง */}
      <div className="card-asm-edge-h top-0" />
      <div className="card-asm-edge-h bottom-0" />
      <div className="card-asm-edge-v left-0" />
      <div className="card-asm-edge-v right-0" />

      {/* แถบลำแสงสแกนประกอบหน้าการ์ดจากบนลงล่าง */}
      <div className="card-asm-scanbar" />

      {/* ประกายดาว 4 มุมการ์ด */}
      <span className="card-asm-corner top-0.5 left-0.5" />
      <span className="card-asm-corner top-0.5 right-0.5" />
      <span className="card-asm-corner bottom-0.5 left-0.5" />
      <span className="card-asm-corner bottom-0.5 right-0.5" />
    </div>
  );
}