import React, { useId } from 'react';

export default function RuneIcon({ type = 'rune_stone', size = 24, className = '' }) {
  const uid = useId().replace(/:/g, '');

  if (type === 'carousel') {
    // ไอคอนวงเวียนสลับการ์ด: วงแหวนทอง-มรกตพร้อมลูกศรหมุนคู่และผลึกกลาง
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`carA-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE89E" />
            <stop offset="50%" stopColor="#E5A93B" />
            <stop offset="100%" stopColor="#2A9D8F" />
          </linearGradient>
          <linearGradient id={`carB-${uid}`} x1="56" y1="10" x2="10" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#72F5C8" />
            <stop offset="100%" stopColor="#1F8A7D" />
          </linearGradient>
        </defs>

        <circle cx="32" cy="32" r="26" stroke={`url(#carA-${uid})`} strokeWidth="2.5" strokeDasharray="5 4" opacity="0.85" />
        {/* แขนโค้งหมุนบน */}
        <path
          d="M14 28 C16 16 28 11 40 14 C46 15.5 50 19.5 52 24"
          stroke={`url(#carA-${uid})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path d="M46 24 L53.5 25 L51.5 17.5" stroke="#FFF7D6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

        {/* แขนโค้งหมุนล่าง */}
        <path
          d="M50 36 C48 48 36 53 24 50 C18 48.5 14 44.5 12 40"
          stroke={`url(#carB-${uid})`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path d="M18 40 L10.5 39 L12.5 46.5" stroke="#B8FFEE" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

        {/* ผลึกดาว 4 แฉกใจกลาง */}
        <path
          d="M32 19 L36.5 27.5 L45 32 L36.5 36.5 L32 45 L27.5 36.5 L19 32 L27.5 27.5 Z"
          fill="#FFFDF5"
          stroke={`url(#carA-${uid})`}
          strokeWidth="2.2"
        />
        <circle cx="32" cy="32" r="4.2" fill="#2A9D8F" />
      </svg>
    );
  }

  if (type === 'astral_peek') {
    // ไอคอนเนตรคริสตัลส่องมือ: ดวงตาเวทมนตร์คริสตัลพร้อมม่านตาเรืองแสงและรัศมี
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`eyeGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6D28D9" />
          </radialGradient>
          <linearGradient id={`eyeRim-${uid}`} x1="6" y1="20" x2="58" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* รัศมีเปล่งแสงบน-ล่าง */}
        <path d="M32 6 V13 M17 11 L21 16 M47 11 L43 16 M32 51 V58" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />

        {/* รูปทรงดวงตาคริสตัล */}
        <path
          d="M6 32 Q32 10 58 32 Q32 54 6 32 Z"
          fill="#160E2E"
          stroke={`url(#eyeRim-${uid})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M12 32 Q32 16 52 32 Q32 48 12 32 Z"
          fill="#261752"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />

        {/* ม่านตาคริสตัลและรูม่านตาแนวตั้ง */}
        <circle cx="32" cy="32" r="11" fill={`url(#eyeGlow-${uid})`} stroke="#FFFFFF" strokeWidth="1.5" />
        <ellipse cx="32" cy="32" rx="3.4" ry="8.5" fill="#0B061C" />
        <circle cx="28.5" cy="28" r="2.6" fill="#FFFFFF" />
        <circle cx="35.5" cy="35.5" r="1.3" fill="#E0F2FE" opacity="0.9" />
      </svg>
    );
  }

  if (type === 'black_hole') {
    // ไอคอนหลุมดำดูดการ์ด: ทรงกลม Event Horizon สีดำสนิทพร้อมวงแหวน Accretion Disk 3 มิติ
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`bhHalo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="35%" stopColor="#9333EA" stopOpacity="0.85" />
            <stop offset="68%" stopColor="#D946EF" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3B0764" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`bhDisk-${uid}`} x1="4" y1="24" x2="60" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="30%" stopColor="#F0ABFC" />
            <stop offset="55%" stopColor="#FFFFFF" />
            <stop offset="82%" stopColor="#D946EF" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
        </defs>

        {/* รัศมีแรงโน้มถ่วง */}
        <circle cx="32" cy="32" r="29" fill={`url(#bhHalo-${uid})`} />

        {/* ครึ่งหลังของวงแหวน Accretion Disk + โค้งเลนส์ความโน้มถ่วงด้านบน */}
        <path
          d="M10 34 C10 25 22 19 34 19 C46 19 56 23 56 30"
          stroke={`url(#bhDisk-${uid})`}
          strokeWidth="3.6"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M19 25 C22 14 42 14 45 25"
          stroke="#F5D0FE"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* ลูกทรงกลมหลุมดำมืดสนิท + ขอบ Photon Ring */}
        <circle cx="32" cy="32" r="13.5" fill="#06020F" stroke="#F0ABFC" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="11.4" fill="#030108" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.8" />

        {/* ครึ่งหน้าของวงแหวน Accretion Disk พาดผ่านหน้าทรงกลม */}
        <path
          d="M6 34 C12 43 30 47 46 42 C54 39.5 59 35 58 30"
          stroke={`url(#bhDisk-${uid})`}
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          d="M11 36 C19 42 35 44 50 38.5"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.95"
        />

        {/* เศษแสงถูกดูดรอบนอก */}
        <circle cx="13" cy="18" r="2" fill="#BAE6FD" />
        <circle cx="52" cy="48" r="1.8" fill="#F0ABFC" />
      </svg>
    );
  }

  if (type === 'tornado' || type === 'storm') {
    // ไอคอนพายุทอนาโดหมุน
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`torG-${uid}`} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#C4B5FD" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="14" rx="22" ry="6" stroke={`url(#torG-${uid})`} strokeWidth="4" />
        <path d="M14 23 C22 27 42 27 50 23" stroke={`url(#torG-${uid})`} strokeWidth="4" strokeLinecap="round" />
        <path d="M18 32 C25 35.5 39 35.5 46 32" stroke={`url(#torG-${uid})`} strokeWidth="3.8" strokeLinecap="round" />
        <path d="M23 41 C28 43.5 36 43.5 41 41" stroke={`url(#torG-${uid})`} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M28 49 C31 51 35 51 37 49" stroke={`url(#torG-${uid})`} strokeWidth="3" strokeLinecap="round" />
        <path d="M31 56 L35 55" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  // Fallback: ศิลารูนอักขระ
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`stG-${uid}`} x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <polygon
        points="32,6 50,24 44,56 20,56 14,24"
        fill="#1E1338"
        stroke={`url(#stG-${uid})`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M32 16 V46 M24 26 L32 18 L40 26 M24 38 L32 30 L40 38" stroke="#E0F2FE" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}