import React, { useId } from 'react';

const WITCH_PALETTES = {
  hearts: {
    hatTop: '#FF758F',
    hatBot: '#C92A42',
    band: '#FFE45E',
    hair: '#FFF0F3',
    hairStroke: '#E55362',
    eye: '#9D174D',
    cheek: '#FF8FA3',
    gem: '#FF4D6D',
    leaf: '#38B000',
    glow: '#FFB3C1'
  },
  clubs: {
    hatTop: '#60A5FA',
    hatBot: '#1D4ED8',
    band: '#BAE6FD',
    hair: '#EFF6FF',
    hairStroke: '#3B7FB8',
    eye: '#1E3A8A',
    cheek: '#93C5FD',
    gem: '#38BDF8',
    leaf: '#22C55E',
    glow: '#93C5FD'
  },
  diamonds: {
    hatTop: '#F472B6',
    hatBot: '#9D174D',
    band: '#FDE68A',
    hair: '#FDF2F8',
    hairStroke: '#D9548B',
    eye: '#831843',
    cheek: '#F9A8D4',
    gem: '#EC4899',
    leaf: '#4ADE80',
    glow: '#F9A8D4'
  },
  spades: {
    hatTop: '#A855F7',
    hatBot: '#2E1065',
    band: '#E9D5FF',
    hair: '#F3E8FF',
    hairStroke: '#6A4FA3',
    eye: '#3B0764',
    cheek: '#C084FC',
    gem: '#9333EA',
    leaf: '#A3E635',
    glow: '#D8B4FE'
  }
};

export default function WitchIcon({ suit = 'hearts', size = 32, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const p = WITCH_PALETTES[suit] || WITCH_PALETTES.hearts;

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
        <linearGradient id={`wh-${uid}`} x1="16" y1="6" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.hatTop} />
          <stop offset="100%" stopColor={p.hatBot} />
        </linearGradient>
        <radialGradient id={`wg-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.65" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ออร่าเรืองหลังแม่มดจิ๋ว */}
      <circle cx="32" cy="34" r="28" fill={`url(#wg-${uid})`} />

      {/* ผ้าคลุมและผมด้านหลัง */}
      <path
        d="M17 44 C15 54 20 59 32 59 C44 59 49 54 47 44 Z"
        fill={p.hatBot}
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      <path
        d="M16 32 C14 44 19 52 24 52 H40 C45 52 50 44 48 32 Z"
        fill={p.hair}
        stroke={p.hairStroke}
        strokeWidth="1.6"
      />

      {/* ใบหน้าจิ๋ว */}
      <circle cx="32" cy="38" r="12.5" fill="#FFF1E6" stroke="#E6C2A8" strokeWidth="1.4" />

      {/* ผมหน้าม้า */}
      <path
        d="M20 35 C22 27 42 27 44 35 C40 31 36 33 32 30 C28 33 24 31 20 35 Z"
        fill={p.hair}
        stroke={p.hairStroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* ตาวิบวับและแก้มแดง */}
      <circle cx="27.2" cy="39" r="2.3" fill={p.eye} />
      <circle cx="36.8" cy="39" r="2.3" fill={p.eye} />
      <circle cx="26.5" cy="38.2" r="0.85" fill="#FFFFFF" />
      <circle cx="36.1" cy="38.2" r="0.85" fill="#FFFFFF" />
      <ellipse cx="23.5" cy="41.8" rx="2.4" ry="1.3" fill={p.cheek} opacity="0.72" />
      <ellipse cx="40.5" cy="41.8" rx="2.4" ry="1.3" fill={p.cheek} opacity="0.72" />
      <path d="M29.8 43.2 Q32 45.2 34.2 43.2" stroke="#B86B52" strokeWidth="1.5" strokeLinecap="round" />

      {/* ปีกหมวกแม่มด */}
      <ellipse cx="32" cy="28.5" rx="23" ry="6.2" fill={p.hatBot} stroke="#FFFFFF" strokeWidth="1.6" />

      {/* ยอดหมวกแม่มดทรงโค้งน่ารัก */}
      <path
        d="M17 28 C19 16 28 7 39 7 C35 12 37 15 44 15 C42 19 45 23 47 28 Z"
        fill={`url(#wh-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* สายคาดหมวก + ตราลูกเบอร์รีประจำตัว */}
      <path d="M18.5 26.5 Q32 30.5 45.5 26.5" stroke={p.band} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="32" cy="26.8" r="4.3" fill={p.gem} stroke="#FFFFFF" strokeWidth="1.3" />
      <path d="M29.5 22.8 Q32 20.5 34.5 22.8" stroke={p.leaf} strokeWidth="2.1" strokeLinecap="round" />

      {/* ประกายดาวเวทมนตร์ */}
      <path d="M52 13 L53.5 16.5 L57 18 L53.5 19.5 L52 23 L50.5 19.5 L47 18 L50.5 16.5 Z" fill="#FFFDF0" />
      <circle cx="11" cy="20" r="2.1" fill={p.band} />
    </svg>
  );
}