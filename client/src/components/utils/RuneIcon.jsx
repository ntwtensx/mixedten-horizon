import React, { useId } from 'react';

export default function RuneIcon({ type = 'rune_stone', size = 24, className = '' }) {
  const uid = useId().replace(/:/g, '');

  if (type === 'carousel') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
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
        <path d="M14 28 C16 16 28 11 40 14 C46 15.5 50 19.5 52 24" stroke={`url(#carA-${uid})`} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M46 24 L53.5 25 L51.5 17.5" stroke="#FFF7D6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M50 36 C48 48 36 53 24 50 C18 48.5 14 44.5 12 40" stroke={`url(#carB-${uid})`} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M18 40 L10.5 39 L12.5 46.5" stroke="#B8FFEE" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M32 19 L36.5 27.5 L45 32 L36.5 36.5 L32 45 L27.5 36.5 L19 32 L27.5 27.5 Z" fill="#FFFDF5" stroke={`url(#carA-${uid})`} strokeWidth="2.2" />
        <circle cx="32" cy="32" r="4.2" fill="#2A9D8F" />
      </svg>
    );
  }

  if (type === 'astral_peek') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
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
        <path d="M32 6 V13 M17 11 L21 16 M47 11 L43 16 M32 51 V58" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
        <path d="M6 32 Q32 10 58 32 Q32 54 6 32 Z" fill="#160E2E" stroke={`url(#eyeRim-${uid})`} strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M12 32 Q32 16 52 32 Q32 48 12 32 Z" fill="#261752" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.65" />
        <circle cx="32" cy="32" r="11" fill={`url(#eyeGlow-${uid})`} stroke="#FFFFFF" strokeWidth="1.5" />
        <ellipse cx="32" cy="32" rx="3.4" ry="8.5" fill="#0B061C" />
        <circle cx="28.5" cy="28" r="2.6" fill="#FFFFFF" />
        <circle cx="35.5" cy="35.5" r="1.3" fill="#E0F2FE" opacity="0.9" />
      </svg>
    );
  }

  if (type === 'black_hole') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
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
        <circle cx="32" cy="32" r="29" fill={`url(#bhHalo-${uid})`} />
        <path d="M10 34 C10 25 22 19 34 19 C46 19 56 23 56 30" stroke={`url(#bhDisk-${uid})`} strokeWidth="3.6" strokeLinecap="round" opacity="0.72" />
        <path d="M19 25 C22 14 42 14 45 25" stroke="#F5D0FE" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        <circle cx="32" cy="32" r="13.5" fill="#06020F" stroke="#F0ABFC" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="11.4" fill="#030108" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.8" />
        <path d="M6 34 C12 43 30 47 46 42 C54 39.5 59 35 58 30" stroke={`url(#bhDisk-${uid})`} strokeWidth="4.4" strokeLinecap="round" />
        <path d="M11 36 C19 42 35 44 50 38.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.95" />
        <circle cx="13" cy="18" r="2" fill="#BAE6FD" />
        <circle cx="52" cy="48" r="1.8" fill="#F0ABFC" />
      </svg>
    );
  }

  if (type === 'sticky_honey') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`honPot-${uid}`} x1="16" y1="12" x2="50" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="48%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`honDrip-${uid}`} x1="18" y1="16" x2="48" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="55%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        {/* ไห้น้ำผึ้ง + คราบหยดไหลเยิ้ม */}
        <path
          d="M21 16 H43 C45 16 47 18 46 21 C51 26 53 35 50 45 C48 52 42 56 32 56 C22 56 16 52 14 45 C11 35 13 26 18 21 C17 18 19 16 21 16 Z"
          fill={`url(#honPot-${uid})`}
          stroke="#FFFDF5"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="19" y="10" width="26" height="7" rx="3.5" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
        <path
          d="M17 21 C20 26 22 33 25 33 C28 33 28 24 32 24 C36 24 37 37 40 37 C43 37 43 26 47 22"
          fill={`url(#honDrip-${uid})`}
          stroke="#FFFBEB"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="23" cy="40" rx="3" ry="6" transform="rotate(-14 23 40)" fill="#FFFBEB" opacity="0.65" />
        <path d="M51 48 C51 48 56 54 53 57 C50 60 47 56 49 52 Z" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1.2" />
      </svg>
    );
  }

  if (type === 'inferno_chili') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`chBody-${uid}`} x1="14" y1="16" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="32%" stopColor="#F97316" />
            <stop offset="72%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <radialGradient id={`chGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#EF4444" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="34" r="27" fill={`url(#chGlow-${uid})`} />
        {/* เปลวเพลิงด้านหลัง */}
        <path
          d="M20 26 C18 16 26 10 31 6 C32 14 39 14 41 10 C47 16 50 24 46 33"
          fill="#F97316"
          opacity="0.88"
        />
        <path
          d="M25 28 C25 20 30 15 34 12 C35 18 40 19 41 25"
          fill="#FEF08A"
        />
        {/* ก้านพริก */}
        <path d="M40 18 C43 13 49 11 53 13" stroke="#4ADE80" strokeWidth="3.5" strokeLinecap="round" />
        {/* เม็ดพริกโค้งลุกไฟ */}
        <path
          d="M42 20 C48 26 48 41 37 50 C27 58 14 55 11 49 C16 48 22 45 27 38 C31 32 33 24 38 19 C39.5 18 41 19 42 20 Z"
          fill={`url(#chBody-${uid})`}
          stroke="#FFFDF5"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path d="M36 28 C34 36 28 43 21 47" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </svg>
    );
  }

  if (type === 'phantom_bloom') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`pbCore-${uid}`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#F5D0FE" />
            <stop offset="45%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#4C0519" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="27" fill="#4C1D95" opacity="0.35" />
        {/* กลีบดอกกุหลาบหลอนประสาท */}
        <path d="M32 10 C42 12 48 20 44 29 C52 32 52 44 43 48 C42 56 22 56 21 48 C12 44 12 32 20 29 C16 20 22 12 32 10 Z" fill={`url(#pbCore-${uid})`} stroke="#F5D0FE" strokeWidth="2.2" />
        <path d="M22 28 C26 20 38 20 42 28 C44 37 38 45 32 45 C26 45 20 37 22 28 Z" fill="#2E1065" stroke="#F43F5E" strokeWidth="2" />
        {/* วังวนหลอนใจกลางดอก */}
        <path d="M32 26 C37 26 39 30 37 34 C35 38 29 38 28 34 C27 31 30 29 33 30" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="32" cy="32.5" r="2.2" fill="#FFFFFF" />
        {/* กลีบลอย */}
        <ellipse cx="12" cy="18" rx="4" ry="2.2" transform="rotate(-32 12 18)" fill="#E879F9" />
        <ellipse cx="53" cy="20" rx="3.8" ry="2" transform="rotate(28 53 20)" fill="#FB7185" />
      </svg>
    );
  }

  if (type === 'acidic_brew') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`acLiq-${uid}`} x1="16" y1="28" x2="48" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BEF264" />
            <stop offset="55%" stopColor="#84CC16" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
        </defs>
        {/* ฟองพิษลอยด้านบน */}
        <circle cx="29" cy="10" r="3" fill="#BEF264" />
        <circle cx="37" cy="7" r="2.2" fill="#4ADE80" />
        <circle cx="42" cy="14" r="2.6" fill="#D9F99D" />
        {/* ขวดยาแก้ว */}
        <path
          d="M25 16 H39 V25 L50 45 C52 50 49 56 43 56 H21 C15 56 12 50 14 45 L25 25 V16 Z"
          fill="#0B1F14"
          stroke="#ECFCCB"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* น้ำยากรดเดือด */}
        <path
          d="M19 36 C24 33 29 38 34 36 C39 34 43 36 45 36 L48.5 45.5 C49.5 49 47.5 53 43 53 H21 C16.5 53 14.5 49 15.5 45.5 Z"
          fill={`url(#acLiq-${uid})`}
        />
        <rect x="22" y="13" width="20" height="4.5" rx="2.2" fill="#D9F99D" stroke="#14532D" strokeWidth="1.4" />
        <circle cx="27" cy="45" r="2.8" fill="#ECFCCB" opacity="0.9" />
        <circle cx="37" cy="42" r="2" fill="#ECFCCB" opacity="0.85" />
        <circle cx="34" cy="49" r="1.8" fill="#BEF264" />
      </svg>
    );
  }

  if (type === 'mischief_tea') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`teaCup-${uid}`} x1="12" y1="26" x2="50" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        {/* ควันสมุนไพรวนปั่นป่วน */}
        <path d="M22 22 C19 16 25 13 23 8" stroke="#A7F3D0" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M32 20 C29 14 36 11 33 6" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M42 22 C39 16 45 13 43 9" stroke="#6EE7B7" strokeWidth="2.4" strokeLinecap="round" />
        {/* ถ้วยชา */}
        <path
          d="M12 28 H48 V38 C48 49 40 55 30 55 C20 55 12 49 12 38 V28 Z"
          fill={`url(#teaCup-${uid})`}
          stroke="#FFFDF5"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M48 32 H52 C56 32 58 35 58 38.5 C58 42.5 55.5 45 51.5 45 H46.5" stroke="#FFFDF5" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="30" cy="28" rx="18" ry="4.5" fill="#064E3B" stroke="#A7F3D0" strokeWidth="1.6" />
        {/* สัญลักษณ์น้ำวนกลางถ้วย */}
        <path d="M24 41 C26 37 33 37 35 41 C37 45 31 48 27 46" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'news_owl') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`owlBody-${uid}`} x1="12" y1="10" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="48%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
        </defs>
        {/* ปีกนกฮูกกางออก */}
        <path d="M8 31 C11 21 20 19 25 26 L21 44 C13 42 7 37 8 31 Z" fill="#3B82F6" stroke="#FFFDF5" strokeWidth="1.8" />
        <path d="M56 31 C53 21 44 19 39 26 L43 44 C51 42 57 37 56 31 Z" fill="#3B82F6" stroke="#FFFDF5" strokeWidth="1.8" />
        {/* ลำตัวและหูนกฮูก */}
        <path
          d="M20 14 L25 19 C28 17 36 17 39 19 L44 14 L45 26 C47 36 45 50 32 54 C19 50 17 36 19 26 L20 14 Z"
          fill={`url(#owlBody-${uid})`}
          stroke="#FFFDF5"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* ดวงตาโตคมส่องทะลุ */}
        <circle cx="26" cy="29" r="5.5" fill="#FEF08A" stroke="#1E1B4B" strokeWidth="1.6" />
        <circle cx="38" cy="29" r="5.5" fill="#FEF08A" stroke="#1E1B4B" strokeWidth="1.6" />
        <circle cx="26" cy="29" r="2.4" fill="#0F172A" />
        <circle cx="38" cy="29" r="2.4" fill="#0F172A" />
        <circle cx="24.8" cy="27.8" r="1" fill="#FFFFFF" />
        <circle cx="36.8" cy="27.8" r="1" fill="#FFFFFF" />
        {/* จะงอยปาก */}
        <polygon points="32,32 29,37 35,37" fill="#F59E0B" stroke="#78350F" strokeWidth="1.1" />
        {/* ซองจดหมายข่าวสาร */}
        <rect x="24" y="42" width="16" height="10" rx="2" fill="#FFFDF5" stroke="#1E3A8A" strokeWidth="1.5" />
        <path d="M24 43 L32 48 L40 43" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (type === 'spore_veil') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`spCap-${uid}`} x1="12" y1="10" x2="52" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E879F9" />
            <stop offset="55%" stopColor="#9333EA" />
            <stop offset="100%" stopColor="#581C87" />
          </linearGradient>
        </defs>
        <path d="M12 36 C12 18 22 10 32 10 C42 10 52 18 52 36 Z" fill={`url(#spCap-${uid})`} stroke="#F5D0FE" strokeWidth="2.4" />
        <rect x="25" y="35" width="14" height="17" rx="6" fill="#F3E8FF" stroke="#A855F7" strokeWidth="2.2" />
        <circle cx="24" cy="22" r="3.4" fill="#FAF5FF" fillOpacity="0.9" />
        <circle cx="38" cy="19" r="2.6" fill="#FAF5FF" fillOpacity="0.85" />
        <circle cx="42" cy="29" r="3" fill="#F0ABFC" fillOpacity="0.9" />
        <circle cx="14" cy="15" r="2.2" fill="#E879F9" />
        <circle cx="51" cy="18" r="2" fill="#C084FC" />
        <circle cx="48" cy="48" r="2.4" fill="#E879F9" />
      </svg>
    );
  }

  if (type === 'frost_seal') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`frG-${uid}`} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <polygon points="32,6 52,18 52,46 32,58 12,46 12,18" fill="#0C4A6E" fillOpacity="0.55" stroke={`url(#frG-${uid})`} strokeWidth="2.8" />
        <path d="M32 12 V52 M15 22 L49 42 M49 22 L15 42" stroke="#E0F2FE" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="32" r="6" fill="#7DD3FC" stroke="#FFFFFF" strokeWidth="2" />
      </svg>
    );
  }

  if (type === 'chrono_sandglass') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`chrG-${uid}`} x1="14" y1="8" x2="50" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="52%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <rect x="14" y="8" width="36" height="5" rx="2.5" fill={`url(#chrG-${uid})`} />
        <rect x="14" y="51" width="36" height="5" rx="2.5" fill={`url(#chrG-${uid})`} />
        <path d="M19 13 C19 25 27 29 32 32 C37 29 45 25 45 13 Z" fill="#FFFBEB" fillOpacity="0.22" stroke={`url(#chrG-${uid})`} strokeWidth="2.6" />
        <path d="M19 51 C19 39 27 35 32 32 C37 35 45 39 45 51 Z" fill="#FDE047" fillOpacity="0.45" stroke={`url(#chrG-${uid})`} strokeWidth="2.6" />
        <path d="M24 19 H40 L32 28 Z" fill="#FDE047" />
        <path d="M25 48 H39 L32 40 Z" fill="#F59E0B" />
        <path d="M53 24 A22 22 0 0 1 51 42" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
      </svg>
    );
  }

  if (type === 'tornado' || type === 'storm') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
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

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`stG-${uid}`} x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <polygon points="32,6 50,24 44,56 20,56 14,24" fill="#1E1338" stroke={`url(#stG-${uid})`} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M32 16 V46 M24 26 L32 18 L40 26 M24 38 L32 30 L40 38" stroke="#E0F2FE" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
