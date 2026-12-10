import React, { useId } from 'react';
import { motion } from 'framer-motion';

/**
 * ตัวละครนางฟ้าเบอร์รี่สีทอง (Golden Fairy Guide) สำหรับสอนวิธีเล่นแบบแอนิเมชัน
 * mood: 'wave' | 'point' | 'celebrate' | 'mystery'
 */
export default function GoldenGuideFairy({
  mood = 'wave',
  size = 112,
  className = '',
  animate = true
}) {
  const uid = useId().replace(/:/g, '');
  const isCelebrate = mood === 'celebrate';
  const isMystery = mood === 'mystery';
  const isPoint = mood === 'point';

  return (
    <motion.div
      animate={
        animate
          ? {
              y: isCelebrate ? [0, -10, 0] : [0, -6, 0],
              rotate: isPoint ? [0, 2.5, 0] : isMystery ? [-1.5, 1.5, -1.5] : [0, 1.4, -1.4, 0]
            }
          : undefined
      }
      transition={{
        duration: isCelebrate ? 1.4 : 2.8,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 140 140"
        fill="none"
        aria-hidden="true"
        className="overflow-visible drop-shadow-[0_8px_16px_rgba(180,120,18,0.28)]"
      >
        <defs>
          <radialGradient id={`gfHalo-${uid}`} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#FDE047" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`gfWing-${uid}`} x1="20" y1="22" x2="120" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#FEF08A" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.58" />
          </linearGradient>

          <linearGradient id={`gfHair-${uid}`} x1="44" y1="22" x2="96" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="52%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          <linearGradient id={`gfDress-${uid}`} x1="50" y1="74" x2="90" y2="124" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="45%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>

          <linearGradient id={`gfWand-${uid}`} x1="94" y1="30" x2="124" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* รัศมีแสงทองนุ่มด้านหลัง */}
        <circle cx="70" cy="68" r="62" fill={`url(#gfHalo-${uid})`} />

        {/* ปีกซ้าย (ขยับกระพือเบาๆ) */}
        <motion.g
          style={{ transformOrigin: '62px 74px' }}
          animate={animate ? { rotate: [-6, 7, -6], scaleX: [1, 0.9, 1] } : undefined}
          transition={{ duration: isCelebrate ? 0.55 : 1.15, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M62 72 C38 36 10 30 14 58 C17 75 40 82 58 78 Z"
            fill={`url(#gfWing-${uid})`}
            stroke="#FFFDF5"
            strokeWidth="2"
          />
          <path
            d="M60 78 C36 80 20 96 29 109 C38 120 56 104 64 88 Z"
            fill={`url(#gfWing-${uid})`}
            stroke="#FFFDF5"
            strokeWidth="1.8"
          />
          <path d="M26 56 C38 60 48 66 56 72" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        </motion.g>

        {/* ปีกขวา (ขยับกระพือสมมาตร) */}
        <motion.g
          style={{ transformOrigin: '78px 74px' }}
          animate={animate ? { rotate: [6, -7, 6], scaleX: [1, 0.9, 1] } : undefined}
          transition={{ duration: isCelebrate ? 0.55 : 1.15, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M78 72 C102 36 130 30 126 58 C123 75 100 82 82 78 Z"
            fill={`url(#gfWing-${uid})`}
            stroke="#FFFDF5"
            strokeWidth="2"
          />
          <path
            d="M80 78 C104 80 120 96 111 109 C102 120 84 104 76 88 Z"
            fill={`url(#gfWing-${uid})`}
            stroke="#FFFDF5"
            strokeWidth="1.8"
          />
          <path d="M114 56 C102 60 92 66 84 72" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        </motion.g>

        {/* ผมด้านหลังยาวพลิ้วสีทอง */}
        <path
          d="M46 56 C40 72 42 94 50 104 C56 98 62 96 70 96 C78 96 84 98 90 104 C98 94 100 72 94 56 Z"
          fill={`url(#gfHair-${uid})`}
          stroke="#92400E"
          strokeWidth="1.6"
        />

        {/* ชุดกระโปรงนางฟ้าสีทองกลีบดอกไม้ */}
        <path
          d="M58 76 L82 76 L92 114 C84 120 77 115 70 122 C63 115 56 120 48 114 Z"
          fill={`url(#gfDress-${uid})`}
          stroke="#FFFDF5"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* คาดเอวริบบิ้นทอง + อัญมณีกลางอก */}
        <path d="M56 84 Q70 90 84 84" stroke="#B45309" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="70,80 74,85 70,90 66,85" fill="#FFFDF5" stroke="#D97706" strokeWidth="1.2" />

        {/* แขนซ้าย (ปรับท่าตาม mood) */}
        {isMystery ? (
          /* ท่าจุ๊ๆ เอานิ้วแตะริมฝีปาก */
          <path
            d="M58 80 C50 82 54 68 68 67"
            stroke="#FFE6CF"
            strokeWidth="5.8"
            strokeLinecap="round"
          />
        ) : isCelebrate ? (
          /* ชูแขนฉลอง */
          <path
            d="M58 80 C46 72 40 58 44 48"
            stroke="#FFE6CF"
            strokeWidth="5.8"
            strokeLinecap="round"
          />
        ) : (
          /* โบกมือทักทาย */
          <motion.path
            d="M58 80 C46 78 40 66 43 56"
            stroke="#FFE6CF"
            strokeWidth="5.8"
            strokeLinecap="round"
            style={{ transformOrigin: '58px 80px' }}
            animate={animate && mood === 'wave' ? { rotate: [0, -14, 10, -10, 0] } : undefined}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* แขนขวาถือคทาดาวสีทอง */}
        <motion.g
          style={{ transformOrigin: '82px 80px' }}
          animate={
            animate
              ? { rotate: isPoint ? [6, 16, 6] : isCelebrate ? [-16, 6, -16] : [-4, 6, -4] }
              : undefined
          }
          transition={{ duration: isCelebrate ? 0.9 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M82 80 C94 78 102 70 105 62"
            stroke="#FFE6CF"
            strokeWidth="5.8"
            strokeLinecap="round"
          />
          {/* ก้านคทา */}
          <line x1="98" y1="84" x2="114" y2="38" stroke={`url(#gfWand-${uid})`} strokeWidth="3.6" strokeLinecap="round" />
          {/* ดาวปลายคทา */}
          <path
            d="M115 24 L118 33 L127 36 L118 39 L115 48 L112 39 L103 36 L112 33 Z"
            fill="#FFFDF5"
            stroke="#F59E0B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="115" cy="36" r="2.6" fill="#FDE047" />
        </motion.g>

        {/* ใบหน้าและคอ */}
        <circle cx="70" cy="54" r="21" fill="#FFE6CF" stroke="#E8B892" strokeWidth="1.5" />

        {/* ผมหน้าม้า + มงกุฎดอกเบอร์รี่สีทอง */}
        <path
          d="M48 52 C48 33 58 26 70 26 C82 26 92 33 92 52 C86 44 80 41 75 45 C71 39 65 39 60 45 C56 41 52 44 48 52 Z"
          fill={`url(#gfHair-${uid})`}
          stroke="#B45309"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* มงกุฎดาวทอง */}
        <path
          d="M57 31 L63 22 L70 28 L77 22 L83 31 Z"
          fill="#FEF08A"
          stroke="#D97706"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="70" cy="27" r="2.4" fill="#FFFDF5" />

        {/* ดวงตาและสีหน้าตามอารมณ์ */}
        {isCelebrate ? (
          <>
            <path d="M58 55 Q62 50 66 55" stroke="#4A321F" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M74 55 Q78 50 82 55" stroke="#4A321F" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="62" cy="55" rx="3.4" ry="4.2" fill="#3B2414" />
            <ellipse cx="78" cy="55" rx="3.4" ry="4.2" fill="#3B2414" />
            <circle cx="60.8" cy="53.4" r="1.4" fill="#FFFFFF" />
            <circle cx="76.8" cy="53.4" r="1.4" fill="#FFFFFF" />
            <circle cx="63.2" cy="56.8" r="0.8" fill="#FEF08A" />
            <circle cx="79.2" cy="56.8" r="0.8" fill="#FEF08A" />
          </>
        )}

        {/* แก้มชมพูระเรื่อ */}
        <ellipse cx="55.5" cy="61" rx="3.8" ry="2.2" fill="#FDA4AF" opacity="0.65" />
        <ellipse cx="84.5" cy="61" rx="3.8" ry="2.2" fill="#FDA4AF" opacity="0.65" />

        {/* ปาก */}
        {isMystery ? (
          <circle cx="70" cy="65" r="2.2" fill="#D97706" />
        ) : isCelebrate ? (
          <path d="M65 63 Q70 69.5 75 63 Z" fill="#F43F5E" stroke="#9F1239" strokeWidth="1" />
        ) : (
          <path d="M65.5 63.5 Q70 68 74.5 63.5" stroke="#B45309" strokeWidth="2.1" strokeLinecap="round" />
        )}

        {/* ละอองดาวระยิบระยับรอบตัว */}
        <motion.path
          d="M24 24 L26 29 L31 31 L26 33 L24 38 L22 33 L17 31 L22 29 Z"
          fill="#FEF08A"
          animate={animate ? { opacity: [0.35, 1, 0.35], scale: [0.8, 1.15, 0.8] } : undefined}
          transition={{ duration: 1.7, repeat: Infinity }}
        />
        <motion.circle
          cx="118"
          cy="94"
          r="3"
          fill="#FDE047"
          animate={animate ? { opacity: [0.3, 1, 0.3], y: [0, -5, 0] } : undefined}
          transition={{ duration: 2.1, repeat: Infinity, delay: 0.4 }}
        />
        <motion.circle
          cx="26"
          cy="112"
          r="2.4"
          fill="#FFFDF5"
          animate={animate ? { opacity: [0.25, 0.95, 0.25], y: [0, -4, 0] } : undefined}
          transition={{ duration: 1.9, repeat: Infinity, delay: 0.8 }}
        />
      </svg>
    </motion.div>
  );
}
