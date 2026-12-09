import React, { useId } from 'react';

const FAIRY_PALETTES = {
  hearts: {
    wingTop: '#FFE4E6',
    wingBot: '#FB7185',
    dressTop: '#FDA4AF',
    dressBot: '#E11D48',
    hair: '#FFF1F2',
    hairStroke: '#F43F5E',
    eye: '#9F1239',
    cheek: '#FDA4AF',
    gem: '#F43F5E',
    leaf: '#22C55E',
    glow: '#FECDD3'
  },
  clubs: {
    wingTop: '#E0F2FE',
    wingBot: '#38BDF8',
    dressTop: '#7DD3FC',
    dressBot: '#0284C7',
    hair: '#F0F9FF',
    hairStroke: '#0EA5E9',
    eye: '#075985',
    cheek: '#7DD3FC',
    gem: '#0EA5E9',
    leaf: '#34D399',
    glow: '#BAE6FD'
  },
  diamonds: {
    wingTop: '#FCE7F3',
    wingBot: '#F472B6',
    dressTop: '#F9A8D4',
    dressBot: '#DB2777',
    hair: '#FDF2F8',
    hairStroke: '#EC4899',
    eye: '#831843',
    cheek: '#F9A8D4',
    gem: '#EC4899',
    leaf: '#4ADE80',
    glow: '#FBCFE8'
  },
  spades: {
    wingTop: '#F3E8FF',
    wingBot: '#A855F7',
    dressTop: '#D8B4FE',
    dressBot: '#6D28D9',
    hair: '#FAF5FF',
    hairStroke: '#8B5CF6',
    eye: '#4C1D95',
    cheek: '#C4B5FD',
    gem: '#8B5CF6',
    leaf: '#A3E635',
    glow: '#DDD6FE'
  }
};

export default function FairyIcon({ suit = 'hearts', size = 32, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const p = FAIRY_PALETTES[suit] || FAIRY_PALETTES.hearts;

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
        <linearGradient id={`fw-${uid}`} x1="10" y1="14" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.wingTop} stopOpacity="0.95" />
          <stop offset="100%" stopColor={p.wingBot} stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id={`fd-${uid}`} x1="20" y1="36" x2="44" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.dressTop} />
          <stop offset="100%" stopColor={p.dressBot} />
        </linearGradient>
        <radialGradient id={`fg-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.72" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ออร่าเรืองแสงนางฟ้า */}
      <circle cx="32" cy="33" r="28" fill={`url(#fg-${uid})`} />

      {/* ปีกผีเสื้อโปร่งแสงซ้าย-ขวา */}
      <path
        d="M27 33 C15 17 4 19 6 31 C8 39 18 41 26 39 Z"
        fill={`url(#fw-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M37 33 C49 17 60 19 58 31 C56 39 46 41 38 39 Z"
        fill={`url(#fw-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M26 39 C15 41 11 49 17 53 C22 56 27 50 28 43 Z"
        fill={`url(#fw-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <path
        d="M38 39 C49 41 53 49 47 53 C42 56 37 50 36 43 Z"
        fill={`url(#fw-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />

      {/* ชุดนางฟ้ากลีบดอกไม้ */}
      <path
        d="M22 44 L42 44 L47 58 C41 55 36 60 32 58 C28 60 23 55 17 58 Z"
        fill={`url(#fd-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* ผมและใบหน้าจิ๋ว */}
      <circle cx="32" cy="31" r="14" fill={p.hair} stroke={p.hairStroke} strokeWidth="1.4" />
      <circle cx="32" cy="33" r="11.5" fill="#FFF3EB" stroke="#E8C6B0" strokeWidth="1.2" />

      {/* ผมหน้าม้า */}
      <path
        d="M21 30 C23 22 41 22 43 30 C39 26.5 35.5 28 32 25.5 C28.5 28 25 26.5 21 30 Z"
        fill={p.hair}
        stroke={p.hairStroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      {/* ดวงตา แก้มใส และรอยยิ้ม */}
      <circle cx="27.6" cy="34" r="2.2" fill={p.eye} />
      <circle cx="36.4" cy="34" r="2.2" fill={p.eye} />
      <circle cx="27" cy="33.2" r="0.85" fill="#FFFFFF" />
      <circle cx="35.8" cy="33.2" r="0.85" fill="#FFFFFF" />
      <ellipse cx="24" cy="36.8" rx="2.3" ry="1.2" fill={p.cheek} opacity="0.72" />
      <ellipse cx="40" cy="36.8" rx="2.3" ry="1.2" fill={p.cheek} opacity="0.72" />
      <path d="M29.8 38.2 Q32 40.3 34.2 38.2" stroke="#C27860" strokeWidth="1.4" strokeLinecap="round" />

      {/* มงกุฎกลีบดอกไม้ + ตราลูกเบอร์รีประจำตัว */}
      <path
        d="M21 21 Q26 15 32 18 Q38 15 43 21"
        stroke="#FDE047"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="17.5" r="4.2" fill={p.gem} stroke="#FFFFFF" strokeWidth="1.3" />
      <path d="M29.4 13.6 Q32 11.2 34.6 13.6" stroke={p.leaf} strokeWidth="2" strokeLinecap="round" />

      {/* ประกายดาวเวทมนตร์ */}
      <path d="M53 10 L54.4 13.4 L57.8 14.8 L54.4 16.2 L53 19.6 L51.6 16.2 L48.2 14.8 L51.6 13.4 Z" fill="#FFFBEB" />
      <circle cx="11" cy="15" r="2.1" fill="#FEF08A" />
    </svg>
  );
}
