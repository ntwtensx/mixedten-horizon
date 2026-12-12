import React from 'react';

/**
 * ไอคอนผลไม้ตระกูลเบอร์รี่สไตล์ Cozy Ceramic SVG (คมชัดทุกขนาด ไม่ชน ID เมื่อเรนเดอร์หลายใบ)
 * - hearts   -> Strawberry (สตรอว์เบอร์รี)
 * - diamonds -> Raspberry  (ราสป์เบอร์รี — ทรงป้อมกว้าง + มงกุฎใบ 5 แฉก + ชมพูคอรัลสด)
 * - clubs    -> Blueberry  (บลูเบอร์รี)
 * - spades   -> Blackberry (แบล็กเบอร์รี — ทรงพวงเรียวยาว + กิ่งโค้งใบเดี่ยวเฉียง + ม่วงนิลเข้ม)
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

  // 1. สตรอว์เบอร์รี (Strawberry)
  if (suit === 'hearts') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="สตรอว์เบอร์รี"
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
        {/* ผลสตรอว์เบอร์รี */}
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

  // 2. ราสป์เบอร์รี (Raspberry — ทรงป้อมอ้วน 7 เม็ดใหญ่ + มงกุฎกลีบเลี้ยง 5 แฉก + ชมพูคอรัลสด)
  if (suit === 'diamonds') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="ราสป์เบอร์รี"
      >
        {/* มงกุฎกลีบเลี้ยง 5 แฉกชี้ขึ้น */}
        <path
          d="M16 4.4L18.2 9.1L23.4 6.4L21.5 10.6L26.2 11.5L21.2 13.5H10.8L5.8 11.5L10.5 10.6L8.6 6.4L13.8 9.1L16 4.4Z"
          fill="#67B876"
          stroke="#3E7C4D"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* พวงเม็ดราสป์เบอร์รีทรงป้อมกว้าง (7 เม็ดกลมฟู ก้นมนคู่) */}
        <g stroke="#AD2454" strokeWidth="1.25">
          {/* แถวล่าง 2 เม็ดมนกว้าง */}
          <circle cx="12.6" cy="23.2" r="4.2" fill="#E33D74" />
          <circle cx="19.4" cy="23.2" r="4.2" fill="#D43168" />
          {/* แถวกลาง 3 เม็ดกว้าง */}
          <circle cx="9.2" cy="18.2" r="4.1" fill="#F24F85" />
          <circle cx="22.8" cy="18.2" r="4.1" fill="#E33E74" />
          <circle cx="16" cy="19.2" r="4.5" fill="#FF6699" />
          {/* แถวบน 2 เม็ดรับใต้กลีบมงกุฎ */}
          <circle cx="12.3" cy="14" r="4" fill="#FF77A5" />
          <circle cx="19.7" cy="14" r="4" fill="#F2568B" />
        </g>
        {/* จุดแสงสะท้อนเซรามิกสีชมพูพีช */}
        <ellipse cx="11.1" cy="12.9" rx="1.35" ry="1" transform="rotate(-24 11.1 12.9)" fill="#FFE0EB" fillOpacity="0.9" />
        <ellipse cx="8.1" cy="17.1" rx="1.25" ry="0.95" transform="rotate(-24 8.1 17.1)" fill="#FFE0EB" fillOpacity="0.82" />
        <ellipse cx="14.7" cy="17.9" rx="1.5" ry="1.1" transform="rotate(-20 14.7 17.9)" fill="#FFE5EE" fillOpacity="0.9" />
        <circle cx="11.5" cy="22.4" r="1.1" fill="#FFD6E5" fillOpacity="0.78" />
        <circle cx="18.7" cy="13.2" r="0.95" fill="#FFDCE8" fillOpacity="0.72" />
        {/* กลีบแฉกหน้ากลางทับขอบผล */}
        <path d="M13 11.4L16 14.2L19 11.4L16 10.2L13 11.4Z" fill="#7AC888" stroke="#3E7C4D" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  }

  // 3. บลูเบอร์รี (Blueberry)
  if (suit === 'clubs') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="บลูเบอร์รี"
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
        {/* ผลบลูเบอร์รีลูกหลัง (ขวา) */}
        <circle cx="20.6" cy="18.2" r="6.8" fill="#3B7FB8" stroke="#285C8A" strokeWidth="1.35" />
        <ellipse cx="18.6" cy="15.6" rx="1.8" ry="2.6" transform="rotate(-20 18.6 15.6)" fill="#9BD0FA" fillOpacity="0.5" />
        {/* ผลบลูเบอร์รีลูกหน้า (ซ้ายใหญ่) */}
        <circle cx="13.2" cy="19.6" r="8" fill="#4C93CE" stroke="#2B6293" strokeWidth="1.4" />
        {/* ไฮไลต์มันเงา */}
        <ellipse cx="9.8" cy="17.2" rx="2.1" ry="3.4" transform="rotate(-18 9.8 17.2)" fill="#C6E5FF" fillOpacity="0.65" />
        {/* จุกดาวด้านบนของบลูเบอร์รี */}
        <path
          d="M11.6 13.2L13.2 14.4L14.9 13.1L14.4 15.1L15.9 16.1L13.9 16.1L13.2 17.7L12.5 16.1L10.6 16.1L12.1 15L11.6 13.2Z"
          fill="#26547D"
        />
        <circle cx="13.2" cy="15.2" r="1.2" fill="#8CC4F2" />
      </svg>
    );
  }

  // 4. แบล็กเบอร์รี (Blackberry — ทรงพวงหยดน้ำเรียวยาว 4 ชั้น + กิ่งโค้งใบเดี่ยวเฉียงขวา + ม่วงนิลเข้ม)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="แบล็กเบอร์รี"
    >
      {/* ก้านไม้โค้งซ้าย */}
      <path
        d="M15.4 10.2C14.8 7.4 13.4 5.4 11.4 4.4"
        stroke="#3F724E"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* ใบใหญ่เดี่ยวพาดเฉียงขวา (ไม่สมมาตร แยกทรงจากราสป์เบอร์รีชัดเจน) */}
      <path
        d="M15.5 9.8C16.8 6.2 21.8 4.4 26 6.2C24.8 10.2 20.6 12.2 15.5 9.8Z"
        fill="#539468"
        stroke="#376445"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M16.8 9.2L22.8 7" stroke="#376445" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.65" />

      {/* พวงเม็ดแบล็กเบอร์รีทรงเรียวยาว 4 ชั้น (11 เม็ดแน่นเคลือบเงา) */}
      <g stroke="#1E1138" strokeWidth="1.15">
        {/* ชั้นที่ 4 (ปลายแหลม) */}
        <circle cx="15.4" cy="26.4" r="2.8" fill="#2E1C54" />
        {/* ชั้นที่ 3 */}
        <circle cx="12.9" cy="23.4" r="2.9" fill="#3B246B" />
        <circle cx="17.9" cy="23.4" r="2.9" fill="#2C1A50" />
        {/* ชั้นที่ 2 */}
        <circle cx="11.3" cy="19.6" r="2.95" fill="#492F82" />
        <circle cx="19.5" cy="19.6" r="2.95" fill="#372166" />
        <circle cx="15.4" cy="20.1" r="3.1" fill="#51348F" />
        {/* ชั้นที่ 1 */}
        <circle cx="11.5" cy="15.4" r="2.95" fill="#5C3D9E" />
        <circle cx="19.3" cy="15.4" r="2.95" fill="#462C7D" />
        <circle cx="15.4" cy="15.7" r="3.1" fill="#6544AD" />
        {/* ชั้นบนสุด (บ่าแคบเรียว) */}
        <circle cx="13.2" cy="11.8" r="2.85" fill="#704DB8" />
        <circle cx="17.6" cy="11.8" r="2.85" fill="#583999" />
      </g>

      {/* จุดแสงสะท้อนใสแบบเม็ดแก้วอเมทิสต์ */}
      <circle cx="12.4" cy="11.1" r="0.95" fill="#EFE6FF" fillOpacity="0.92" />
      <circle cx="10.7" cy="14.7" r="0.95" fill="#EFE6FF" fillOpacity="0.88" />
      <circle cx="14.6" cy="14.9" r="1.05" fill="#F5EEFF" fillOpacity="0.92" />
      <circle cx="10.6" cy="18.9" r="0.9" fill="#EFE6FF" fillOpacity="0.82" />
      <circle cx="14.6" cy="19.3" r="1" fill="#EFE6FF" fillOpacity="0.88" />
      <circle cx="12.2" cy="22.8" r="0.85" fill="#E6D8FF" fillOpacity="0.78" />
      <circle cx="14.8" cy="25.8" r="0.8" fill="#E6D8FF" fillOpacity="0.75" />
    </svg>
  );
}