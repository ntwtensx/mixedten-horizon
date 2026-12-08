import React, { useId } from 'react';

/**
 * โมเดลตัวจิ๋วสไตล์ดินปั้น / เซรามิก Chibi 2.5D (Claymorphism Layered SVG)
 * - หัวเป็นรูปโปรไฟล์ที่อัปโหลด (หรืออีโมจิ) อยู่ในลูกแก้วดินปั้นเคลือบเงามีแสงสะท้อนจริง
 * - ลำตัวเปลี่ยนสีตาม Custom Gradient ประจำตัวผู้เล่นแบบ Real-time
 * - เลือกเปลี่ยนชุดได้ 4 สไตล์ และเลือกทรงคทาได้ 4 แบบ
 * - ขยับแขนชี้คทาและเอนตัวตอบสนองการดวลพลังเวท (data-staff-tip ส่งพิกัดปลายคทาให้ลำแสง)
 */
export default function ChibiPuppet({
  avatar = '🦊',
  avatarImage = '',
  theme,
  outfit = 'mage-robe',
  staff = 'crystal-orb',
  seatIndex,
  facing = 'right', // 'left' | 'right'
  size = 94,
  isActiveTurn = false,
  isDueling = false,
  duelAdvantage = 0, // -100..+100 (+ = กำลังดันชนะ, - = กำลังยันพลังต้าน)
  duelOutcome = null, // 'won' | 'lost' | null
  enableTipAnchor = true
}) {
  const uid = useId().replace(/:/g, '');
  const colorA = theme?.start || '#D98A4E';
  const colorB = theme?.end || '#D49A2A';
  const isLeft = facing === 'left';

  // คำนวณท่าทางแขนคทาและการเอนตัวตามสถานะเกมจริง
  let bodyLeanDeg = 0;
  let armRotateDeg = -6;
  let puppetAnimClass = 'chibi-idle-breathe';

  if (duelOutcome === 'won') {
    bodyLeanDeg = 0;
    armRotateDeg = -68;
    puppetAnimClass = 'chibi-victory-hop';
  } else if (duelOutcome === 'lost') {
    bodyLeanDeg = -18;
    armRotateDeg = 18;
    puppetAnimClass = 'chibi-hit-recoil';
  } else if (isDueling) {
    // ฝั่งดันชนะโน้มตัวบุกไปข้างหน้า ฝั่งเสียเปรียบเอนหลังยันต้าน
    bodyLeanDeg = duelAdvantage > 10 ? 11 : duelAdvantage < -10 ? -11 : 4;
    armRotateDeg = duelAdvantage > 10 ? -58 : duelAdvantage < -10 ? -42 : -50;
    puppetAnimClass = 'chibi-duel-cast';
  } else if (isActiveTurn) {
    bodyLeanDeg = 3;
    armRotateDeg = -24;
    puppetAnimClass = 'chibi-turn-ready';
  }

  return (
    <div
      className="relative select-none pointer-events-none flex items-center justify-center"
      style={{ width: size, height: Math.round(size * 1.18) }}
    >
      {/* Wrapper กลับด้านซ้าย-ขวาให้หุ่นหันหน้าเข้าหาคู่อริ */}
      <div
        className={`relative w-full h-full transition-transform duration-300 ${puppetAnimClass}`}
        style={{
          transform: `scaleX(${isLeft ? -1 : 1}) rotate(${bodyLeanDeg}deg)`,
          transformOrigin: '50% 88%'
        }}
      >
        <svg
          viewBox="0 0 112 132"
          className="w-full h-full overflow-visible drop-shadow-[0_8px_12px_rgba(59,49,43,0.22)]"
        >
          <defs>
            {/* สีไล่เฉดประจำตัวผู้เล่นสำหรับชุดและอัญมณี */}
            <linearGradient id={`bodyGrad-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor={colorA} />
              <stop offset="100%" stopColor={colorB} />
            </linearGradient>

            {/* สีเข้มด้านหลังสำหรับผ้าคลุมและเงา */}
            <linearGradient id={`capeGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorB} />
              <stop offset="100%" stopColor="#3B312B" stopOpacity="0.88" />
            </linearGradient>

            {/* ผิวเคลือบดินปั้น 3-Point Shading (Highlight บนซ้าย + Core Shadow ล่างขวา) */}
            <radialGradient id={`clayShade-${uid}`} cx="32%" cy="24%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <stop offset="82%" stopColor="#3B2B23" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2A1D17" stopOpacity="0.38" />
            </radialGradient>

            {/* เคลือบเงาลูกแก้วหัวฟิกเกอร์ */}
            <radialGradient id={`headGloss-${uid}`} cx="30%" cy="22%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="76%" stopColor="#3B2B23" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#3B2B23" stopOpacity="0.34" />
            </radialGradient>

            {/* ครีมเซรามิกสำหรับปกเสื้อ/แขน */}
            <linearGradient id={`creamClay-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#E6D8C5" />
            </linearGradient>

            {/* ไม้ขัดมันสำหรับด้ามคทา */}
            <linearGradient id={`woodStaff-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C89E74" />
              <stop offset="50%" stopColor="#9C714A" />
              <stop offset="100%" stopColor="#6D4B30" />
            </linearGradient>

            {/* ทองเซรามิก */}
            <linearGradient id={`goldTrim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF2B2" />
              <stop offset="50%" stopColor="#E6B03C" />
              <stop offset="100%" stopColor="#A97014" />
            </linearGradient>

            <clipPath id={`headClip-${uid}`}>
              <circle cx="54" cy="48" r="24" />
            </clipPath>
          </defs>

          {/* เงาตกกระทบบนแท่นเซรามิก */}
          <ellipse cx="54" cy="122" rx="26" ry="7.5" fill="rgba(59, 49, 43, 0.28)" />

          {/* ผ้าคลุมด้านหลัง (ขยับพริ้วตอนดวลเวท) */}
          <path
            d="M36 74 C24 84, 21 103, 27 114 C40 118, 66 118, 76 111 C74 96, 68 82, 62 74 Z"
            fill={`url(#capeGrad-${uid})`}
            stroke="rgba(255,253,249,0.5)"
            strokeWidth="1.2"
          />

          {/* ขาและรองเท้าดินปั้นกลมมน */}
          <ellipse cx="44" cy="117" rx="8.5" ry="6" fill="#5B4539" stroke="#FFFDF9" strokeWidth="1.2" />
          <ellipse cx="64" cy="117" rx="8.5" ry="6" fill="#5B4539" stroke="#FFFDF9" strokeWidth="1.2" />
          <ellipse cx="42" cy="115" rx="3.2" ry="1.6" fill="#FFFFFF" fillOpacity="0.35" />
          <ellipse cx="62" cy="115" rx="3.2" ry="1.6" fill="#FFFFFF" fillOpacity="0.35" />

          {/* แขนซ้ายด้านหลัง */}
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

          {/* ลำตัวดินปั้นหลัก (ทรงตุ๊กตา Chibi กลมนูน) */}
          <path
            d="M37 73 C37 66, 71 66, 71 73 L76 108 C76 114, 67 117, 54 117 C41 117, 32 114, 32 108 Z"
            fill={`url(#bodyGrad-${uid})`}
            stroke="#FFFDF9"
            strokeWidth="1.8"
          />
          {/* ชั้นแสงเงา 3D ปั้นนูนทับลำตัว */}
          <path
            d="M37 73 C37 66, 71 66, 71 73 L76 108 C76 114, 67 117, 54 117 C41 117, 32 114, 32 108 Z"
            fill={`url(#clayShade-${uid})`}
          />

          {/* ======================== รายละเอียดชุด 4 สไตล์ ======================== */}
          {outfit === 'mage-robe' && (
            <g>
              {/* ปกเสื้อจอมเวทสีครีม + เข็มกลัดทอง + ลายขอบชุด */}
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
              {/* ผ้าพันคอหนาฟูสไตล์ดินปั้น + ปลายผ้าห้อย + กระดุมไม้ */}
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
              {/* เกราะไหล่เซรามิก + เข็มขัดทอง + ตราเกราะอก */}
              <ellipse cx="36" cy="76" rx="8" ry="5.5" fill={`url(#creamClay-${uid})`} stroke={`url(#goldTrim-${uid})`} strokeWidth="1.5" />
              <ellipse cx="72" cy="76" rx="8" ry="5.5" fill={`url(#creamClay-${uid})`} stroke={`url(#goldTrim-${uid})`} strokeWidth="1.5" />
              <rect x="35" y="92" width="38" height="6.5" rx="3" fill="#6D4B30" stroke={`url(#goldTrim-${uid})`} strokeWidth="1" />
              <rect x="49" y="91" width="10" height="8.5" rx="2.5" fill={`url(#goldTrim-${uid})`} />
              <polygon points="54,75 60,82 54,89 48,82" fill={`url(#goldTrim-${uid})`} stroke="#FFFDF9" strokeWidth="1" />
            </g>
          )}

          {outfit === 'alchemist' && (
            <g>
              {/* ผ้ากันเปื้อนครีม + เข็มขัด + ขวดยาเรืองแสง */}
              <path
                d="M42 75 L66 75 L69 112 Q54 116 39 112 Z"
                fill={`url(#creamClay-${uid})`}
                fillOpacity="0.92"
                stroke="#FFFDF9"
                strokeWidth="1.1"
              />
              <rect x="35" y="87" width="38" height="5.5" rx="2.5" fill="#7D583B" />
              {/* ขวดยาจิ๋วห้อยเอว */}
              <circle cx="43" cy="98" r="5" fill="#4DE1B0" stroke="#FFFDF9" strokeWidth="1.2" />
              <rect x="41.5" y="90.5" width="3" height="3.5" rx="1" fill="#D98A4E" />
              <circle cx="41.5" cy="96.5" r="1.4" fill="#FFFFFF" fillOpacity="0.75" />
            </g>
          )}

          {/* ======================== หัวลูกแก้วดินปั้น (ใส่รูปโปรไฟล์ / อีโมจิ) ======================== */}
          <g>
            {/* ฐานขอบหัวสีครีม */}
            <circle
              cx="54"
              cy="48"
              r="25.5"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#FFFDF9"
              strokeWidth="2.4"
            />

            {/* รูปโปรไฟล์หรืออีโมจิที่ถูกครอปกลมในหัวโมเดล */}
            {avatarImage ? (
              <image
                href={avatarImage}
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

            {/* ชั้นเคลือบเงาเซรามิกนูน 3D ทับบนหัวเพื่อให้รูปโปรไฟล์กลืนเหมือนปั้นจริง */}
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
            {/* ขอบวงแหวนเซรามิกคมชัด */}
            <circle cx="54" cy="48" r="24.4" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="1.8" />
          </g>

          {/* ======================== หมวก / มงกุฎประจำชุด ======================== */}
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
              <path
                d="M36 25 Q49 2 66 8 Q60 15 69 25 Z"
                fill={`url(#clayShade-${uid})`}
              />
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
              <path
                d="M31 28 C33 13, 73 12, 77 27 C66 23, 42 23, 31 28 Z"
                fill={`url(#clayShade-${uid})`}
              />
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

          {/* ======================== แขนขวา + คทาเวทมนตร์ (ขยับชี้ได้ตอนดวล!) ======================== */}
          <g
            style={{
              transform: `rotate(${armRotateDeg}deg)`,
              transformOrigin: '69px 82px',
              transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {/* ด้ามคทา */}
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

            {/* หัวคทา 4 ทรง */}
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

            {/* แสงร่ายเวทที่ปลายคทาเมื่อถึงตาเล่นหรือกำลังดวลพลังเวท */}
            {(isDueling || isActiveTurn) && (
              <circle
                cx="83.8"
                cy="25"
                r={isDueling ? 15 : 10}
                fill="#FFFFFF"
                fillOpacity={isDueling ? 0.55 : 0.3}
                className="animate-pulse"
              />
            )}

            {/* แขนขวา + มือดินปั้นจับด้ามคทา */}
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

        {/* จุดอ้างอิงพิกัดปลายไม้คทาจริง (HTML element เพื่อ getBoundingClientRect แม่นยำหลัง CSS 3D Transform) */}
        {enableTipAnchor && seatIndex !== undefined && (
          <div
            style={{
              position: 'absolute',
              left: '61.6%',
              top: '62.1%',
              width: 0,
              height: 0,
              transform: `rotate(${armRotateDeg}deg)`,
              transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            <span
              data-staff-tip={seatIndex}
              style={{
                position: 'absolute',
                left: `${Math.round(size * 0.135)}px`,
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
  );
}