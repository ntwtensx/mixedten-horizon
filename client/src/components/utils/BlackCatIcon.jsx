import React, { useId } from 'react';

export default function BlackCatIcon({ size = 32, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const auraId = `bc-moon-aura-${uid}`;
  const furId = `bc-fur-${uid}`;
  const goldId = `bc-gold-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#7C3AED" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1E1038" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={furId} x1="14" y1="10" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2A1F3D" />
          <stop offset="55%" stopColor="#140E21" />
          <stop offset="100%" stopColor="#090612" />
        </linearGradient>
        <linearGradient id={goldId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* ออร่าจันทร์เสี้ยวด้านหลัง */}
      <circle cx="32" cy="32" r="29" fill={`url(#${auraId})`} />
      <path
        d="M46 13C40.5 11.5 34.5 14.2 32.5 19.5C36.8 18.6 41.2 21.3 42.3 25.8C43.2 29.5 41.4 33.2 38.2 35.1C43.9 35.4 49.4 31.2 50.6 25.2C51.6 20.1 49.6 15.2 46 13Z"
        fill={`url(#${goldId})`}
        opacity="0.88"
      />

      {/* หางแมวม้วนโค้ง */}
      <path
        d="M46 49C53 47 56 41 53.5 35.5C51.5 31.5 47 32 46.5 35.2"
        stroke="#171026"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M46 49C53 47 56 41 53.5 35.5C51.5 31.5 47 32 46.5 35.2"
        stroke="#F59E0B"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* ลำตัว + หัว + หูแหลม */}
      <path
        d="M19 52C19 42 23 36 32 36C41 36 45 42 45 52C45 54.8 42.8 56 40 56H24C21.2 56 19 54.8 19 52Z"
        fill={`url(#${furId})`}
        stroke="#F59E0B"
        strokeOpacity="0.65"
        strokeWidth="1.4"
      />
      <path
        d="M17 28L16 14.5L26 21.5C27.9 20.8 29.9 20.5 32 20.5C34.1 20.5 36.1 20.8 38 21.5L48 14.5L47 28C48.2 30.1 48.8 32.5 48.5 35C47.7 41.2 40.7 45.2 32 45.2C23.3 45.2 16.3 41.2 15.5 35C15.2 32.5 15.8 30.1 17 28Z"
        fill={`url(#${furId})`}
        stroke="#FDE68A"
        strokeOpacity="0.82"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* หูด้านในสีม่วงหม่น */}
      <path d="M19.2 24.5L18.8 18.2L24.2 22.2Z" fill="#7C3AED" opacity="0.65" />
      <path d="M44.8 24.5L45.2 18.2L39.8 22.2Z" fill="#7C3AED" opacity="0.65" />

      {/* ดวงตาสีเหลืองอำพันเรืองแสง */}
      <ellipse cx="25.2" cy="32.2" rx="4.2" ry="3.2" fill="#FDE047" />
      <ellipse cx="38.8" cy="32.2" rx="4.2" ry="3.2" fill="#FDE047" />
      <ellipse cx="25.2" cy="32.2" rx="1.25" ry="2.7" fill="#12091E" />
      <ellipse cx="38.8" cy="32.2" rx="1.25" ry="2.7" fill="#12091E" />
      <circle cx="23.9" cy="31.1" r="0.95" fill="#FFFFFF" />
      <circle cx="37.5" cy="31.1" r="0.95" fill="#FFFFFF" />

      {/* จมูก + หนวด + ปลอกคอกระดิ่งทอง */}
      <polygon points="32,37.8 30.2,35.8 33.8,35.8" fill="#F9A8D4" />
      <path
        d="M11 33.5H18M12 37.5H18.5M46 33.5H53M45.5 37.5H52"
        stroke="#E9D5FF"
        strokeOpacity="0.72"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M23.5 44.8C26.5 47 37.5 47 40.5 44.8"
        stroke="#A855F7"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="32" cy="48.2" r="3" fill={`url(#${goldId})`} stroke="#FFFDF5" strokeWidth="1" />
    </svg>
  );
}
