import React, { useId } from 'react';
import { sanitizeAvatarImageUrl } from '../utils/avatarTools';

function ChibiPuppet({
  avatar = '🦊',
  avatarImage = '',
  theme,
  outfit = 'mage-robe',
  staff = 'crystal-orb',
  seatIndex,
  facing = 'right',
  size = 94,
  isActiveTurn = false,
  isCharging = false,
  isDueling = false,
  duelAdvantage = 0,
  duelOutcome = null,
  enableTipAnchor = true
}) {
  const uid = useId().replace(/:/g, '');
  const safeAvatarImage = sanitizeAvatarImageUrl(avatarImage);
  const colorA = theme?.start || '#D98A4E';
  const colorB = theme?.end || '#D49A2A';
  const isLeft = facing === 'left';

  // คำนวณท่าทางแขนคทาและการเอนตัวตามสถานะ (องศา + = ชี้ไปด้านหน้า, องศา - = ยกตั้งสูง/ดึงหลัง)
  let bodyLeanDeg = 0;
  let armRotateDeg = 6;
  let puppetAnimClass = 'chibi-idle-breathe';

  if (duelOutcome === 'won') {
    bodyLeanDeg = 0;
    armRotateDeg = -14;
    puppetAnimClass = 'chibi-victory-hop';
  } else if (duelOutcome === 'lost') {
    bodyLeanDeg = -18;
    armRotateDeg = -28;
    puppetAnimClass = 'chibi-hit-recoil';
  } else if (isCharging) {
    // ท่าชาร์จพลัง: เอนหลังเล็กน้อย + ยกคทาตั้งสูงรวบรวมอนูเวทที่ปลายไม้
    bodyLeanDeg = -7;
    armRotateDeg = -16;
    puppetAnimClass = 'chibi-charge-tremble';
  } else if (isDueling) {
    // ท่ายิงลำแสง: พุ่งตัวโน้มไปข้างหน้า ชี้คทาตรงเข้าหาคู่อริ
    bodyLeanDeg = duelAdvantage > 10 ? 12 : duelAdvantage < -10 ? -9 : 5;
    armRotateDeg = duelAdvantage > 10 ? 60 : duelAdvantage < -10 ? 38 : 50;
    puppetAnimClass = 'chibi-duel-cast';
  } else if (isActiveTurn) {
    bodyLeanDeg = 3;
    armRotateDeg = 16;
    puppetAnimClass = 'chibi-turn-ready';
  }

  return (
    <div
      className="relative select-none pointer-events-none flex items-center justify-center"
      style={{ width: size, height: Math.round(size * 1.18) }}
    >
      <div className={`relative w-full h-full ${puppetAnimClass}`}>
        <div
          className="relative w-full h-full transition-transform duration-300"
          style={{
            transform: `scaleX(${isLeft ? -1 : 1}) rotate(${bodyLeanDeg}deg)`,
            transformOrigin: '50% 88%'
          }}
        >
        <svg
          viewBox="0 0 112 132"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id={`bodyGrad-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor={colorA} />
              <stop offset="100%" stopColor={colorB} />
            </linearGradient>

            <linearGradient id={`capeGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorB} />
              <stop offset="100%" stopColor="#3B312B" stopOpacity="0.88" />
            </linearGradient>

            <radialGradient id={`clayShade-${uid}`} cx="32%" cy="24%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <stop offset="82%" stopColor="#3B2B23" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2A1D17" stopOpacity="0.38" />
            </radialGradient>

            <radialGradient id={`headGloss-${uid}`} cx="30%" cy="22%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="76%" stopColor="#3B2B23" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#3B2B23" stopOpacity="0.34" />
            </radialGradient>

            <linearGradient id={`creamClay-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#E6D8C5" />
            </linearGradient>

            <linearGradient id={`woodStaff-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C89E74" />
              <stop offset="50%" stopColor="#9C714A" />
              <stop offset="100%" stopColor="#6D4B30" />
            </linearGradient>

            <linearGradient id={`goldTrim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF2B2" />
              <stop offset="50%" stopColor="#E6B03C" />
              <stop offset="100%" stopColor="#A97014" />
            </linearGradient>

            <clipPath id={`headClip-${uid}`}>
              <circle cx="54" cy="48" r="24" />
            </clipPath>
          </defs>

          <ellipse cx="54" cy="122" rx="26" ry="7.5" fill="rgba(59, 49, 43, 0.28)" />

          <path
            d="M36 74 C24 84, 21 103, 27 114 C40 118, 66 118, 76 111 C74 96, 68 82, 62 74 Z"
            fill={`url(#capeGrad-${uid})`}
            stroke="rgba(255,253,249,0.5)"
            strokeWidth="1.2"
          />

          <ellipse cx="44" cy="117" rx="8.5" ry="6" fill="#5B4539" stroke="#FFFDF9" strokeWidth="1.2" />
          <ellipse cx="64" cy="117" rx="8.5" ry="6" fill="#5B4539" stroke="#FFFDF9" strokeWidth="1.2" />
          <ellipse cx="42" cy="115" rx="3.2" ry="1.6" fill="#FFFFFF" fillOpacity="0.35" />
          <ellipse cx="62" cy="115" rx="3.2" ry="1.6" fill="#FFFFFF" fillOpacity="0.35" />

          <g transform="rotate(14 38 82)">
            <rect
              x="27"
              y="77"
              width="14"
              height="24"
              rx="7"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#FFFDF9"
              strokeWidth="1.4"
            />
            <rect x="27" y="77" width="14" height="24" rx="7" fill={`url(#clayShade-${uid})`} />
            <circle cx="34" cy="99" r="5.2" fill="#FBE5D2" stroke="#D9B79B" strokeWidth="1.1" />
          </g>

          <path
            d="M37 73 C37 66, 71 66, 71 73 L76 108 C76 114, 67 117, 54 117 C41 117, 32 114, 32 108 Z"
            fill={`url(#bodyGrad-${uid})`}
            stroke="#FFFDF9"
            strokeWidth="1.8"
          />
          <path
            d="M37 73 C37 66, 71 66, 71 73 L76 108 C76 114, 67 117, 54 117 C41 117, 32 114, 32 108 Z"
            fill={`url(#clayShade-${uid})`}
          />

          {outfit === 'mage-robe' && (
            <g>
              <path
                d="M39 72 Q54 84 69 72 L66 80 Q54 88 42 80 Z"
                fill={`url(#creamClay-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.2"
              />
              <circle cx="54" cy="82" r="4.2" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
              <path d="M35 107 Q54 113 73 107" stroke={`url(#goldTrim-${uid})`} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'cozy-scarf' && (
            <g>
              <rect
                x="35"
                y="69"
                width="38"
                height="13"
                rx="6.5"
                fill={`url(#creamClay-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.3"
              />
              <path
                d="M58 76 L68 78 L65 98 Q61 101 56 98 Z"
                fill={`url(#creamClay-${uid})`}
                stroke="#E0CBB4"
                strokeWidth="1.2"
              />
              <circle cx="49" cy="91" r="2.6" fill="#FFFDF9" />
              <circle cx="49" cy="100" r="2.6" fill="#FFFDF9" />
            </g>
          )}

          {outfit === 'berry-knight' && (
            <g>
              <ellipse cx="36" cy="76" rx="8" ry="5.5" fill={`url(#creamClay-${uid})`} stroke={`url(#goldTrim-${uid})`} strokeWidth="1.5" />
              <ellipse cx="72" cy="76" rx="8" ry="5.5" fill={`url(#creamClay-${uid})`} stroke={`url(#goldTrim-${uid})`} strokeWidth="1.5" />
              <rect x="35" y="92" width="38" height="6.5" rx="3" fill="#6D4B30" stroke={`url(#goldTrim-${uid})`} strokeWidth="1" />
              <rect x="49" y="91" width="10" height="8.5" rx="2.5" fill={`url(#goldTrim-${uid})`} />
              <polygon points="54,75 60,82 54,89 48,82" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
            </g>
          )}

          {outfit === 'alchemist' && (
            <g>
              <path
                d="M42 75 L66 75 L69 112 Q54 116 39 112 Z"
                fill={`url(#creamClay-${uid})`}
                fillOpacity="0.92"
                stroke="#FFFDF9"
                strokeWidth="1.1"
              />
              <rect x="35" y="87" width="38" height="5.5" rx="2.5" fill="#7D583B" />
              <circle cx="43" cy="98" r="5" fill="#4DE1B0" stroke="#FFFDF9" strokeWidth="1.2" />
              <rect x="41.5" y="90.5" width="3" height="3.5" rx="1" fill="#D98A4E" />
              <circle cx="41.5" cy="96.5" r="1.4" fill="#FFFFFF" fillOpacity="0.75" />
            </g>
          )}

          {outfit === 'cafe-maid' && (
            <g>
              <path
                d="M41 75 L67 75 L71 112 Q54 117 37 112 Z"
                fill={`url(#creamClay-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.2"
              />
              <path
                d="M38 111 Q42 115 46 112 Q50 116 54 113 Q58 116 62 112 Q66 115 70 111"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path d="M44 74 L54 81 L64 74" fill="none" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M48 79 L54 82.5 L48 86 Z" fill="#F472B6" stroke="#FFFDF9" strokeWidth="0.9" />
              <path d="M60 79 L54 82.5 L60 86 Z" fill="#F472B6" stroke="#FFFDF9" strokeWidth="0.9" />
              <circle cx="54" cy="82.5" r="2.2" fill="#FBCFE8" />
            </g>
          )}

          {outfit === 'pastry-chef' && (
            <g>
              <path
                d="M38 73 L70 73 L74 111 Q54 116 34 111 Z"
                fill={`url(#creamClay-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.3"
              />
              <path d="M44 73 Q54 83 64 73 L59 83 L54 87 L49 83 Z" fill={colorA} stroke="#FFFDF9" strokeWidth="1" />
              <circle cx="48" cy="92" r="2" fill="#8C6245" />
              <circle cx="60" cy="92" r="2" fill="#8C6245" />
              <circle cx="48" cy="101" r="2" fill="#8C6245" />
              <circle cx="60" cy="101" r="2" fill="#8C6245" />
              <path d="M35 107 Q54 112 73 107" stroke={colorA} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'cozy-hoodie' && (
            <g>
              <path
                d="M37 72 Q54 81 71 72"
                fill="none"
                stroke={`url(#creamClay-${uid})`}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <line x1="48" y1="77" x2="46.5" y2="91" stroke="#FFFDF9" strokeWidth="2" strokeLinecap="round" />
              <line x1="60" y1="77" x2="61.5" y2="91" stroke="#FFFDF9" strokeWidth="2" strokeLinecap="round" />
              <circle cx="46.5" cy="91.5" r="2.2" fill={`url(#goldTrim-${uid})`} />
              <circle cx="61.5" cy="91.5" r="2.2" fill={`url(#goldTrim-${uid})`} />
              <path
                d="M42 97 L66 97 L68 109 Q54 113 40 109 Z"
                fill="rgba(255, 253, 249, 0.28)"
                stroke="#FFFDF9"
                strokeWidth="1.2"
              />
            </g>
          )}

          {outfit === 'festival-kimono' && (
            <g>
              <path d="M41 72 L60 91 L54 95 L38 78 Z" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
              <path d="M67 72 L52 87 L56 91 L70 77 Z" fill={`url(#creamClay-${uid})`} fillOpacity="0.88" stroke="#FFFDF9" strokeWidth="1" />
              <rect x="34" y="90" width="40" height="10" rx="3.5" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1.1" />
              <line x1="35" y1="95" x2="73" y2="95" stroke="#FFFDF9" strokeWidth="1.6" />
              <circle cx="54" cy="95" r="3" fill={colorA} stroke="#FFFDF9" strokeWidth="1" />
            </g>
          )}

          {outfit === 'berry-witch' && (
            <g>
              <path
                d="M35 74 Q41 84 47 78 Q54 88 61 78 Q67 84 73 74 L69 70 Q54 75 39 70 Z"
                fill="#4C1D95"
                stroke="#F5D0FE"
                strokeWidth="1.2"
              />
              <polygon
                points="54,77 56.2,82 61.5,82.5 57.4,86 58.6,91.2 54,88.4 49.4,91.2 50.6,86 46.5,82.5 51.8,82"
                fill={`url(#goldTrim-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="0.9"
              />
              <path d="M35 107 Q54 114 73 107" stroke="#F5D0FE" strokeWidth="2.2" strokeDasharray="4 3" fill="none" />
            </g>
          )}

          {outfit === 'academy-uniform' && (
            <g>
              <polygon points="44,72 64,72 54,88" fill="#FFFDF9" stroke="#E6D8C5" strokeWidth="1" />
              <polygon points="52,75 56,75 57.5,93 54,97 50.5,93" fill={colorB} stroke="#FFFDF9" strokeWidth="0.9" />
              <circle cx="63" cy="85" r="3.4" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="0.9" />
              <path d="M34 103 L74 103" stroke="#FFFDF9" strokeWidth="2" strokeOpacity="0.85" />
            </g>
          )}

          {outfit === 'royal-cape' && (
            <g>
              <path
                d="M34 74 Q42 84 54 81 Q66 84 74 74 C73 67, 35 67, 34 74 Z"
                fill="#FFFDF9"
                stroke="#E6D8C5"
                strokeWidth="1.2"
              />
              <circle cx="42" cy="75" r="1.4" fill="#3B312B" />
              <circle cx="54" cy="76.5" r="1.4" fill="#3B312B" />
              <circle cx="66" cy="75" r="1.4" fill="#3B312B" />
              <path d="M40 82 L68 109" stroke={`url(#goldTrim-${uid})`} strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="54" cy="95" r="4.2" fill={colorA} stroke="#FFFDF9" strokeWidth="1.2" />
            </g>
          )}

          {outfit === 'forest-ranger' && (
            <g>
              <path
                d="M34 74 Q44 90 54 84 Q64 90 74 74 L70 69 Q54 74 38 69 Z"
                fill="#3F6A4F"
                stroke="#FFFDF9"
                strokeWidth="1.2"
              />
              <path d="M41 80 L67 109" stroke="#6D4B30" strokeWidth="4.2" strokeLinecap="round" />
              <rect x="51" y="92" width="7" height="6" rx="1.5" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="0.9" />
              <path d="M35 104 L73 104" stroke="#6D4B30" strokeWidth="3.2" />
            </g>
          )}

          <g>
            <circle
              cx="54"
              cy="48"
              r="25.5"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#FFFDF9"
              strokeWidth="2.4"
            />

            {safeAvatarImage ? (
              <image
                href={safeAvatarImage}
                x="30"
                y="24"
                width="48"
                height="48"
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#headClip-${uid})`}
              />
            ) : (
              <g clipPath={`url(#headClip-${uid})`}>
                <circle cx="54" cy="48" r="24" fill={`url(#bodyGrad-${uid})`} />
                <text
                  x="54"
                  y="57"
                  textAnchor="middle"
                  fontSize="27"
                  style={{ userSelect: 'none' }}
                >
                  {avatar || '🦊'}
                </text>
              </g>
            )}

            <circle cx="54" cy="48" r="24.2" fill={`url(#headGloss-${uid})`} />
            <ellipse
              cx="45"
              cy="34"
              rx="8.5"
              ry="4.2"
              transform="rotate(-24 45 34)"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
            <circle cx="54" cy="48" r="24.4" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="1.8" />
          </g>

          {outfit === 'mage-robe' && (
            <g transform="translate(0, -1)">
              <ellipse cx="54" cy="26" rx="25" ry="6.5" fill={`url(#bodyGrad-${uid})`} stroke="#FFFDF9" strokeWidth="1.5" />
              <path
                d="M36 25 Q49 2 66 8 Q60 15 69 25 Z"
                fill={`url(#bodyGrad-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M36 25 Q49 2 66 8 Q60 15 69 25 Z" fill={`url(#clayShade-${uid})`} />
              <path d="M38 24 Q54 28 69 24" stroke={`url(#goldTrim-${uid})`} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'cozy-scarf' && (
            <g>
              <path
                d="M31 28 C33 13, 73 12, 77 27 C66 23, 42 23, 31 28 Z"
                fill={`url(#bodyGrad-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.6"
              />
              <path d="M31 28 C33 13, 73 12, 77 27 C66 23, 42 23, 31 28 Z" fill={`url(#clayShade-${uid})`} />
              <circle cx="55" cy="13" r="5.2" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.2" />
            </g>
          )}

          {outfit === 'berry-knight' && (
            <g>
              <path
                d="M38 26 L41 12 L49 19 L54 9 L59 19 L67 12 L70 26 Z"
                fill={`url(#goldTrim-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="54" cy="20" r="2.6" fill={colorA} stroke="#FFFFFF" strokeWidth="0.9" />
            </g>
          )}

          {outfit === 'alchemist' && (
            <g>
              <ellipse cx="54" cy="25" rx="28" ry="6.8" fill="#58446C" stroke="#FFFDF9" strokeWidth="1.5" />
              <path
                d="M38 24 C42 9, 58 6, 67 15 C64 17, 66 21, 70 24 Z"
                fill="#58446C"
                stroke="#FFFDF9"
                strokeWidth="1.5"
              />
              <path d="M39 23 Q54 27 69 23" stroke={`url(#bodyGrad-${uid})`} strokeWidth="3.4" fill="none" strokeLinecap="round" />
              <circle cx="63" cy="21" r="3.4" fill={`url(#goldTrim-${uid})`} stroke="#FFFFFF" strokeWidth="0.9" />
            </g>
          )}

          {outfit === 'cafe-maid' && (
            <g>
              <path
                d="M32 32 C35 16, 73 16, 76 32"
                fill="none"
                stroke="#FFFDF9"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <path
                d="M34 29 Q39 20 44 24 Q49 17 54 22 Q59 17 64 24 Q69 20 74 29"
                fill="#FFFDF9"
                stroke="#FBCFE8"
                strokeWidth="1.3"
              />
              <path d="M46 21 L54 24 L46 27 Z" fill={colorA} stroke="#FFFDF9" strokeWidth="0.9" />
              <path d="M62 21 L54 24 L62 27 Z" fill={colorA} stroke="#FFFDF9" strokeWidth="0.9" />
              <circle cx="54" cy="24" r="2.3" fill="#FFFDF9" />
            </g>
          )}

          {outfit === 'pastry-chef' && (
            <g>
              <circle cx="43" cy="17" r="9.5" fill="#FFFDF9" stroke="#E6D8C5" strokeWidth="1.3" />
              <circle cx="54" cy="13" r="11" fill="#FFFDF9" stroke="#E6D8C5" strokeWidth="1.3" />
              <circle cx="65" cy="17" r="9.5" fill="#FFFDF9" stroke="#E6D8C5" strokeWidth="1.3" />
              <rect x="37" y="19" width="34" height="9" rx="4" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.3" />
              <line x1="38" y1="24" x2="70" y2="24" stroke={colorA} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'cozy-hoodie' && (
            <g>
              <path d="M35 28 L37 11 L49 23 Z" fill={`url(#bodyGrad-${uid})`} stroke="#FFFDF9" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M73 28 L71 11 L59 23 Z" fill={`url(#bodyGrad-${uid})`} stroke="#FFFDF9" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M38.5 24 L40 15.5 L46 22 Z" fill="#F9B4C4" />
              <path d="M69.5 24 L68 15.5 L62 22 Z" fill="#F9B4C4" />
              <path d="M34 27 Q54 21 74 27" fill="none" stroke="#FFFDF9" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'festival-kimono' && (
            <g>
              <g transform="translate(67, 25) rotate(14)">
                <circle cx="0" cy="-5" r="4" fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="4.8" cy="-1.5" r="4" fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="3" cy="4" r="4" fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="-3" cy="4" r="4" fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="-4.8" cy="-1.5" r="4" fill="#F9A8D4" stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="0" cy="0" r="2.6" fill={`url(#goldTrim-${uid})`} />
                <line x1="2" y1="5" x2="5" y2="14" stroke="#F472B6" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="-1" y1="6" x2="1" y2="13" stroke={`url(#goldTrim-${uid})`} strokeWidth="1.6" strokeLinecap="round" />
              </g>
              <path d="M33 27 Q54 22 65 25" fill="none" stroke={`url(#goldTrim-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'berry-witch' && (
            <g transform="translate(0, -1)">
              <ellipse cx="54" cy="26" rx="28" ry="6.8" fill="#4C1D95" stroke="#FFFDF9" strokeWidth="1.5" />
              <path
                d="M36 25 Q46 2 69 7 Q60 15 70 25 Z"
                fill="#5B21B6"
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M38 24 Q54 28 70 24" stroke={colorA} strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <circle cx="44" cy="22" r="3.4" fill="#F43F5E" stroke="#FFFDF9" strokeWidth="1" />
              <circle cx="48.5" cy="23.5" r="2.8" fill="#FB7185" stroke="#FFFDF9" strokeWidth="0.9" />
              <path d="M45 19 Q49 15 53 18" stroke="#4ADE80" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}

          {outfit === 'academy-uniform' && (
            <g>
              <path
                d="M31 28 C33 12, 74 11, 78 26 C66 22, 42 23, 31 28 Z"
                fill={colorB}
                stroke="#FFFDF9"
                strokeWidth="1.6"
              />
              <path d="M31 28 C33 12, 74 11, 78 26 C66 22, 42 23, 31 28 Z" fill={`url(#clayShade-${uid})`} />
              <circle cx="64" cy="20" r="3.5" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
              <path d="M67 19 Q74 14 78 17 Q74 21 67 21 Z" fill="#FFFDF9" stroke="#E6D8C5" strokeWidth="0.8" />
            </g>
          )}

          {outfit === 'royal-cape' && (
            <g>
              <path d="M40 25 C44 13, 64 13, 68 25 Z" fill={colorA} />
              <path
                d="M37 26 L40 12 L48 19 L54 8 L60 19 L68 12 L71 26 Z"
                fill={`url(#goldTrim-${uid})`}
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="40" cy="11.5" r="2" fill="#FFFDF9" />
              <circle cx="54" cy="7.5" r="2.4" fill="#FFFDF9" />
              <circle cx="68" cy="11.5" r="2" fill="#FFFDF9" />
              <circle cx="54" cy="20.5" r="2.8" fill={colorB} stroke="#FFFFFF" strokeWidth="0.9" />
            </g>
          )}

          {outfit === 'forest-ranger' && (
            <g>
              <path
                d="M31 27 Q54 11 76 24 Q65 27 31 27 Z"
                fill="#3F6A4F"
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M35 25 Q54 21 72 24" stroke="#6D4B30" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path
                d="M64 20 Q76 6 82 9 Q75 18 66 22 Z"
                fill={colorA}
                stroke="#FFFDF9"
                strokeWidth="1.1"
              />
            </g>
          )}

          {/* แขนขวา + คทาเวทมนตร์ */}
          <g
            style={{
              transform: `rotate(${armRotateDeg}deg)`,
              transformOrigin: '69px 82px',
              transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            <rect
              x="81"
              y="32"
              width="5.5"
              height="68"
              rx="2.75"
              fill={`url(#woodStaff-${uid})`}
              stroke="#FFFDF9"
              strokeWidth="1"
            />
            <rect x="80.2" y="46" width="7.2" height="4" rx="1.8" fill={`url(#goldTrim-${uid})`} />

            {staff === 'crystal-orb' && (
              <g>
                <path d="M77 35 Q83.8 43 90.6 35" stroke={`url(#goldTrim-${uid})`} strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <circle cx="83.8" cy="26" r="10" fill={`url(#bodyGrad-${uid})`} stroke="#FFFDF9" strokeWidth="1.8" />
                <circle cx="83.8" cy="26" r="10" fill={`url(#headGloss-${uid})`} />
                <circle cx="80.5" cy="22.5" r="2.8" fill="#FFFFFF" fillOpacity="0.85" />
              </g>
            )}

            {staff === 'crescent-moon' && (
              <g>
                <path
                  d="M88 15 A11.5 11.5 0 1 0 88 37 A8.5 8.5 0 1 1 88 15 Z"
                  fill={`url(#goldTrim-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.4"
                />
                <polygon
                  points="87,20 89,24.5 93.5,26 89,27.5 87,32 85,27.5 80.5,26 85,24.5"
                  fill={colorA}
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                />
              </g>
            )}

            {staff === 'berry-wand' && (
              <g>
                <path d="M83.8 20 C78 16, 73 19, 75 23 C79 24, 83.8 22, 83.8 20 Z" fill="#62A871" stroke="#FFFDF9" strokeWidth="1" />
                <path d="M83.8 20 C89.6 16, 94.6 19, 92.6 23 C88.6 24, 83.8 22, 83.8 20 Z" fill="#62A871" stroke="#FFFDF9" strokeWidth="1" />
                <path
                  d="M83.8 20 C76.5 20, 74 26, 77 32 C79.5 36.5, 82 37.5, 83.8 37.5 C85.6 37.5, 88.1 36.5, 90.6 32 C93.6 26, 91.1 20, 83.8 20 Z"
                  fill={`url(#bodyGrad-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.6"
                />
                <circle cx="81" cy="26.5" r="1.4" fill="#FFF8CC" />
                <circle cx="86.5" cy="27.5" r="1.4" fill="#FFF8CC" />
                <circle cx="83.8" cy="31.8" r="1.4" fill="#FFF8CC" />
              </g>
            )}

            {staff === 'star-scepter' && (
              <g>
                <circle cx="83.8" cy="25" r="12.5" fill="none" stroke={`url(#goldTrim-${uid})`} strokeWidth="1.6" strokeDasharray="4 3" />
                <polygon
                  points="83.8,13 87,21 95.5,21.5 88.8,26.8 91,35 83.8,30.2 76.6,35 78.8,26.8 72.1,21.5 80.6,21"
                  fill={`url(#bodyGrad-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <circle cx="83.8" cy="25" r="3" fill="#FFFFFF" />
              </g>
            )}

            {staff === 'pastry-spoon' && (
              <g>
                <ellipse cx="83.8" cy="23.5" rx="9" ry="12" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1.5" />
                <ellipse cx="83.8" cy="24" rx="6.2" ry="8.5" fill="#FFFDF9" fillOpacity="0.9" />
                <circle cx="83.8" cy="21" r="4.2" fill={colorA} stroke="#FFFDF9" strokeWidth="1" />
                <circle cx="82.4" cy="19.6" r="1.3" fill="#FFFFFF" fillOpacity="0.85" />
              </g>
            )}

            {staff === 'lace-parasol' && (
              <g>
                <path
                  d="M68 29 C70 15, 97.6 15, 99.6 29 Q95 25 91.5 29 Q87.5 25 83.8 29 Q80 25 76 29 Q72 25 68 29 Z"
                  fill={`url(#bodyGrad-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M77 18 Q83.8 22 83.8 28" stroke="#FFFDF9" strokeWidth="1" strokeOpacity="0.65" fill="none" />
                <path d="M90.5 18 Q83.8 22 83.8 28" stroke="#FFFDF9" strokeWidth="1" strokeOpacity="0.65" fill="none" />
                <circle cx="83.8" cy="14.5" r="2.4" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="0.9" />
              </g>
            )}

            {staff === 'cat-bell-wand' && (
              <g>
                <circle cx="83.8" cy="27" r="9.2" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.5" />
                <circle cx="77.2" cy="19.5" r="3.4" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.2" />
                <circle cx="83.8" cy="16.8" r="3.6" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.2" />
                <circle cx="90.4" cy="19.5" r="3.4" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.2" />
                <ellipse cx="83.8" cy="27.8" rx="4.6" ry="3.6" fill="#F472B6" />
                <circle cx="78.5" cy="21" r="1.7" fill="#F472B6" />
                <circle cx="83.8" cy="18.6" r="1.8" fill="#F472B6" />
                <circle cx="89.1" cy="21" r="1.7" fill="#F472B6" />
                <circle cx="89.5" cy="39" r="3.4" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
              </g>
            )}

            {staff === 'mushroom-staff' && (
              <g>
                <ellipse cx="83.8" cy="30" rx="9" ry="4" fill={`url(#creamClay-${uid})`} stroke="#FFFDF9" strokeWidth="1.1" />
                <path
                  d="M71 29 C72 15, 95.6 15, 96.6 29 C90 32, 77.6 32, 71 29 Z"
                  fill={`url(#bodyGrad-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.6"
                />
                <circle cx="78.5" cy="23" r="2.4" fill="#FFFDF9" />
                <circle cx="86.5" cy="20" r="2.8" fill="#FFFDF9" />
                <circle cx="90.5" cy="26" r="1.9" fill="#FFFDF9" />
              </g>
            )}

            {staff === 'mini-broom' && (
              <g>
                <path
                  d="M78 33 L73 16 L80 20 L83.8 13 L87.6 20 L94.6 16 L89.6 33 Z"
                  fill={`url(#goldTrim-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <line x1="80" y1="22" x2="81.5" y2="32" stroke="#9C714A" strokeWidth="1.1" />
                <line x1="87.5" y1="22" x2="86" y2="32" stroke="#9C714A" strokeWidth="1.1" />
                <rect x="78.5" y="31" width="10.6" height="4.2" rx="2" fill={colorA} stroke="#FFFDF9" strokeWidth="1" />
                <path d="M78.5 33 L72 29.5 L73 36.5 Z" fill={colorB} stroke="#FFFDF9" strokeWidth="0.9" />
                <path d="M89.1 33 L95.6 29.5 L94.6 36.5 Z" fill={colorB} stroke="#FFFDF9" strokeWidth="0.9" />
              </g>
            )}

            {staff === 'lantern-staff' && (
              <g>
                <path d="M83.8 34 L83.8 16 Q83.8 11 91 12 Q96 13 95 19" fill="none" stroke={`url(#goldTrim-${uid})`} strokeWidth="2.6" strokeLinecap="round" />
                <rect x="88" y="19" width="12.5" height="14.5" rx="4.5" fill="#FEF08A" stroke={`url(#goldTrim-${uid})`} strokeWidth="1.8" />
                <ellipse cx="94.2" cy="26.5" rx="3.2" ry="4.4" fill="#F97316" fillOpacity="0.85" />
                <ellipse cx="94.2" cy="27.2" rx="1.6" ry="2.4" fill="#FFFFFF" />
                <rect x="89.5" y="17.5" width="9.5" height="2.6" rx="1.2" fill={`url(#goldTrim-${uid})`} />
                <rect x="89.5" y="33" width="9.5" height="2.4" rx="1.2" fill={`url(#goldTrim-${uid})`} />
              </g>
            )}

            {staff === 'crystal-blade' && (
              <g>
                <polygon
                  points="83.8,6 89.5,20 87.2,35 80.4,35 78.1,20"
                  fill={`url(#bodyGrad-${uid})`}
                  stroke="#FFFDF9"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <line x1="83.8" y1="9" x2="83.8" y2="33" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.82" />
                <path d="M74 35 Q83.8 39 93.6 35 L91.5 32 Q83.8 34.5 76.1 32 Z" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1.1" />
                <circle cx="83.8" cy="35" r="2.6" fill={colorB} stroke="#FFFDF9" strokeWidth="0.9" />
              </g>
            )}

            {staff === 'chrono-staff' && (
              <g>
                <rect x="76" y="13" width="15.6" height="3.2" rx="1.5" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="0.9" />
                <rect x="76" y="34" width="15.6" height="3.2" rx="1.5" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="0.9" />
                <path
                  d="M78.2 16.2 L89.4 16.2 L85 25 L89.4 34 L78.2 34 L82.6 25 Z"
                  fill="rgba(255, 253, 249, 0.85)"
                  stroke={`url(#goldTrim-${uid})`}
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <polygon points="80.2,18 87.4,18 83.8,23.5" fill={colorA} />
                <polygon points="83.8,27.5 87.6,32.8 80,32.8" fill={colorB} />
                <circle cx="83.8" cy="25.2" r="1.2" fill="#FEF08A" />
              </g>
            )}

            {/* แสงวุบวาบที่ปลายไม้คทาขณะชาร์จพลังหรือยิงลำแสง */}
            {isCharging && (
              <g className="staff-tip-charge-flicker">
                <circle cx="83.8" cy="25" r="18" fill={colorB} fillOpacity="0.55" />
                <circle cx="83.8" cy="25" r="11" fill="#FFFFFF" fillOpacity="0.92" />
              </g>
            )}

            {!isCharging && (isDueling || isActiveTurn) && (
              <circle
                cx="83.8"
                cy="25"
                r={isDueling ? 15 : 10}
                fill="#FFFFFF"
                fillOpacity={isDueling ? 0.55 : 0.3}
                className="animate-pulse"
              />
            )}

            <rect
              x="64"
              y="76"
              width="21"
              height="12.5"
              rx="6.25"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#FFFDF9"
              strokeWidth="1.4"
            />
            <rect x="64" y="76" width="21" height="12.5" rx="6.25" fill={`url(#clayShade-${uid})`} />
            <circle cx="83.5" cy="82.2" r="5.6" fill="#FBE5D2" stroke="#D9B79B" strokeWidth="1.2" />
          </g>
        </svg>

        {/* จุดอ้างอิงพิกัดปลายไม้คทาจริง */}
        {enableTipAnchor && seatIndex !== undefined && (
          <div
            style={{
              position: 'absolute',
              left: '61.6%',
              top: '62.1%',
              width: 0,
              height: 0,
              transform: `rotate(${armRotateDeg}deg)`,
              transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            <span
              data-staff-tip={seatIndex}
              style={{
                position: 'absolute',
                left: `${Math.round(size * 0.132)}px`,
                top: `${-Math.round(size * 0.51)}px`,
                width: '10px',
                height: '10px',
                transform: 'translate(-50%, -50%)'
              }}
            />
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(ChibiPuppet);
