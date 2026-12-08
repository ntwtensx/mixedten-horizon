import React from 'react';

/**
 * ไอคอนผลไม้ตระกูลเบอร์รี่สไตล์ Cozy Ceramic SVG (คมชัดทุกขนาด ไม่ชน ID เมื่อเรนเดอร์หลายใบ)
 * - hearts   -> Strawberry (สตรอเบอร์รี่)
 * - diamonds -> Raspberry  (ราสเบอร์รี่)
 * - clubs    -> Blueberry  (บลูเบอร์รี่)
 * - spades   -> Blackberry (แบล็กเบอร์รี่)
 */
export default function BerryIcon({ suit = 'hearts', size = 20, className = '' }) {
  // 0. เบอร์รี่ทองคำ (Golden Berry Wild — จับคู่ได้ทุกใบ)
  if (suit === 'golden') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="เบอร์รี่ทองคำ"
      >
        {/* มงกุฎทองเล็กๆ ด้านบน */}
        <path
          d="M10.2 9.2L11.6 4.8L14.6 7.5L16 3.8L17.4 7.5L20.4 4.8L21.8 9.2H10.2Z"
          fill="#FFE45E"
          stroke="#B87A14"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* ใบทองส่องแสง */}
        <path
          d="M16 10.2C13 7.6 8.4 8.2 7.8 11.2C10.4 12.2 13.4 11.8 16 10.9C18.6 11.8 21.6 12.2 24.2 11.2C23.6 8.2 19 7.6 16 10.2Z"
          fill="#F6C445"
          stroke="#A86E10"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* ผลเบอร์รี่ทองคำเปล่งประกาย */}
        <path
          d="M16 10.2C10.2 10.2 7 14.4 8.1 20C9 24.8 12.8 28.6 16 28.6C19.2 28.6 23 24.8 23.9 20C25 14.4 21.8 10.2 16 10.2Z"
          fill="#F4B62A"
          stroke="#A86E10"
          strokeWidth="1.4"
        />
        <ellipse cx="12.2" cy="16.2" rx="2.4" ry="4.2" transform="rotate(-14 12.2 16.2)" fill="#FFF8CC" fillOpacity="0.8" />
        {/* ดาวประกาย 4 แฉกกลางผล */}
        <path
          d="M16 14.2L17.2 17.4L20.4 18.6L17.2 19.8L16 23L14.8 19.8L11.6 18.6L14.8 17.4L16 14.2Z"
          fill="#FFFFFF"
        />
        <circle cx="20.4" cy="13.8" r="1.1" fill="#FFFDF5" />
        <circle cx="11.6" cy="22.4" r="1" fill="#FFFDF5" />
      </svg>
    );
  }

  // 1. สตรอเบอร์รี่ (Strawberry)
  if (suit === 'hearts') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="สตรอเบอร์รี่"
      >
        {/* ก้านและใบเขียว */}
        <path d="M16 4.5C16.2 6.8 16 8.2 16 8.2" stroke="#4F8A5B" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M16 9.5C13.2 6.2 8.2 6.8 7.6 10.2C10.2 11.4 13.4 11.2 16 10.2C18.6 11.2 21.8 11.4 24.4 10.2C23.8 6.8 18.8 6.2 16 9.5Z"
          fill="#62A871"
          stroke="#467E53"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* ผลสตรอเบอร์รี่ */}
        <path
          d="M16 9.5C10.2 9.5 6.8 13.6 7.8 19.2C8.7 24.2 12.8 28.5 16 28.5C19.2 28.5 23.3 24.2 24.2 19.2C25.2 13.6 21.8 9.5 16 9.5Z"
          fill="#E55362"
          stroke="#BE3544"
          strokeWidth="1.4"
        />
        {/* เงาสะท้อนด้านซ้าย */}
        <ellipse cx="11.8" cy="15.4" rx="2.1" ry="3.8" transform="rotate(-14 11.8 15.4)" fill="#FF9CA6" fillOpacity="0.55" />
        {/* เมล็ดสีครีมทอง */}
        <circle cx="12.2" cy="14.5" r="1" fill="#FFF3D1" />
        <circle cx="16.2" cy="14.2" r="1" fill="#FFF3D1" />
        <circle cx="20.1" cy="15.2" r="1" fill="#FFF3D1" />
        <circle cx="13.4" cy="19.2" r="1" fill="#FFF3D1" />
        <circle cx="18.5" cy="19.6" r="1" fill="#FFF3D1" />
        <circle cx="16" cy="23.5" r="1" fill="#FFF3D1" />
        {/* ใบแฉกกลางด้านบนทับขอบผล */}
        <path d="M12.5 9.8L16 12.6L19.5 9.8L16 8.4L12.5 9.8Z" fill="#76BA83" />
      </svg>
    );
  }

  // 2. ราสเบอร์รี่ (Raspberry)
  if (suit === 'diamonds') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="ราสเบอร์รี่"
      >
        {/* ก้านและใบมงกุฎ */}
        <path d="M16 4.2V8.2" stroke="#4D8A5A" strokeWidth="2.1" strokeLinecap="round" />
        <path
          d="M16 9.2C13 6.2 8.8 6.8 8.2 9.8C10.8 11 13.8 10.6 16 9.8C18.2 10.6 21.2 11 23.8 9.8C23.2 6.8 19 6.2 16 9.2Z"
          fill="#63AA73"
          stroke="#467E53"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* กลุ่มเม็ดราสเบอร์รี่เรียงกลมน่ารัก */}
        <g stroke="#A63263" strokeWidth="1.15">
          {/* แถวล่าง */}
          <circle cx="16" cy="24.4" r="3.6" fill="#D14B82" />
          <circle cx="12.2" cy="22.1" r="3.5" fill="#D9548B" />
          <circle cx="19.8" cy="22.1" r="3.5" fill="#C94279" />
          {/* แถวกลาง */}
          <circle cx="10.4" cy="17.5" r="3.6" fill="#E36397" />
          <circle cx="21.6" cy="17.5" r="3.6" fill="#D44D84" />
          <circle cx="16" cy="18.4" r="3.8" fill="#E86A9E" />
          {/* แถวบน */}
          <circle cx="12.2" cy="13.2" r="3.5" fill="#EC73A5" />
          <circle cx="19.8" cy="13.2" r="3.5" fill="#DF5C92" />
          <circle cx="16" cy="13.2" r="3.5" fill="#F07CA9" />
        </g>
        {/* จุดแสงสะท้อนแต่ละเม็ด */}
        <circle cx="11.3" cy="12.3" r="1.05" fill="#FFD3E5" fillOpacity="0.85" />
        <circle cx="15.2" cy="12.4" r="1.05" fill="#FFD3E5" fillOpacity="0.85" />
        <circle cx="9.6" cy="16.7" r="1" fill="#FFD3E5" fillOpacity="0.75" />
        <circle cx="15.2" cy="17.6" r="1.15" fill="#FFD3E5" fillOpacity="0.85" />
        <circle cx="15.3" cy="23.5" r="0.95" fill="#FFD3E5" fillOpacity="0.7" />
      </svg>
    );
  }

  // 3. บลูเบอร์รี่ (Blueberry)
  if (suit === 'clubs') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="บลูเบอร์รี่"
      >
        {/* ใบไม้คู่ด้านหลัง */}
        <path
          d="M17 11C17.5 6.8 21.8 4.8 25.5 6.4C24.8 10.4 21.2 12.6 17 11Z"
          fill="#69AF78"
          stroke="#467E53"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 11.4C12.8 7.4 8.6 6.2 5.6 8.4C7.2 11.8 10.8 13.2 14.5 11.4Z"
          fill="#5A9A6E"
          stroke="#467E53"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* ผลบลูเบอร์รี่ลูกหลัง (ขวา) */}
        <circle cx="20.6" cy="18.2" r="6.8" fill="#3B7FB8" stroke="#285C8A" strokeWidth="1.35" />
        <ellipse cx="18.6" cy="15.6" rx="1.8" ry="2.6" transform="rotate(-20 18.6 15.6)" fill="#9BD0FA" fillOpacity="0.5" />
        {/* ผลบลูเบอร์รี่ลูกหน้า (ซ้ายใหญ่) */}
        <circle cx="13.2" cy="19.6" r="8" fill="#4C93CE" stroke="#2B6293" strokeWidth="1.4" />
        {/* ไฮไลต์มันเงา */}
        <ellipse cx="9.8" cy="17.2" rx="2.1" ry="3.4" transform="rotate(-18 9.8 17.2)" fill="#C6E5FF" fillOpacity="0.65" />
        {/* จุกดาวด้านบนของบลูเบอร์รี่ */}
        <path
          d="M11.6 13.2L13.2 14.4L14.9 13.1L14.4 15.1L15.9 16.1L13.9 16.1L13.2 17.7L12.5 16.1L10.6 16.1L12.1 15L11.6 13.2Z"
          fill="#26547D"
        />
        <circle cx="13.2" cy="15.2" r="1.2" fill="#8CC4F2" />
      </svg>
    );
  }

  // 4. แบล็กเบอร์รี่ (Blackberry — spades)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="แบล็กเบอร์รี่"
    >
      {/* ก้านและใบเขียว */}
      <path d="M16 4V8.2" stroke="#4D8A5A" strokeWidth="2.1" strokeLinecap="round" />
      <path
        d="M16 9.2C12.8 6 8.4 6.6 7.8 9.8C10.5 11.2 13.6 10.8 16 9.8C18.4 10.8 21.5 11.2 24.2 9.8C23.6 6.6 19.2 6 16 9.2Z"
        fill="#5E9E6E"
        stroke="#41734E"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* กลุ่มเม็ดแบล็กเบอร์รี่โทนม่วงพลัมเข้มเงา */}
      <g stroke="#38255E" strokeWidth="1.2">
        {/* แถวล่าง */}
        <circle cx="16" cy="24.6" r="3.6" fill="#523A82" />
        <circle cx="12" cy="22.2" r="3.6" fill="#5C428F" />
        <circle cx="20" cy="22.2" r="3.6" fill="#4B3478" />
        {/* แถวกลาง */}
        <circle cx="10.2" cy="17.5" r="3.7" fill="#684DA0" />
        <circle cx="21.8" cy="17.5" r="3.7" fill="#573E8A" />
        <circle cx="16" cy="18.3" r="3.9" fill="#6F53AA" />
        {/* แถวบน */}
        <circle cx="12" cy="13.1" r="3.6" fill="#795CB5" />
        <circle cx="20" cy="13.1" r="3.6" fill="#64499B" />
        <circle cx="16" cy="13.1" r="3.6" fill="#8265BF" />
      </g>
      {/* แสงสะท้อนลาเวนเดอร์ */}
      <circle cx="11.1" cy="12.2" r="1.1" fill="#DFD1FA" fillOpacity="0.9" />
      <circle cx="15.1" cy="12.3" r="1.1" fill="#DFD1FA" fillOpacity="0.85" />
      <circle cx="9.4" cy="16.6" r="1.05" fill="#DFD1FA" fillOpacity="0.8" />
      <circle cx="15.1" cy="17.5" r="1.2" fill="#DFD1FA" fillOpacity="0.88" />
      <circle cx="19.1" cy="16.8" r="0.9" fill="#DFD1FA" fillOpacity="0.65" />
      <circle cx="15.2" cy="23.8" r="1" fill="#DFD1FA" fillOpacity="0.72" />
    </svg>
  );
}