import React, { useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import RuneIcon from '../utils/RuneIcon';

const EVENT_SUBTITLES = {
  carousel: 'Arcane Carousel',
  black_hole: 'Arcane Black Hole',
  astral_peek: 'Astral Peek'
};

const EVENT_BANNER_STYLES = {
  carousel: {
    border: 'rgba(246, 224, 168, 0.78)',
    bg: 'linear-gradient(90deg, rgba(28, 22, 16, 0.2) 0%, rgba(44, 34, 20, 0.92) 22%, rgba(24, 52, 48, 0.92) 78%, rgba(28, 22, 16, 0.2) 100%)',
    titleColor: '#FEF5D6',
    subColor: '#A7F3D0',
    lineColor: '#F6E0A8'
  },
  black_hole: {
    border: 'rgba(240, 171, 252, 0.8)',
    bg: 'linear-gradient(90deg, rgba(16, 8, 34, 0.2) 0%, rgba(36, 14, 72, 0.94) 22%, rgba(68, 18, 96, 0.94) 78%, rgba(16, 8, 34, 0.2) 100%)',
    titleColor: '#FAE8FF',
    subColor: '#BAE6FD',
    lineColor: '#E879F9'
  }
};

function FiligreeWing({ side = 'left', isRevealed = false }) {
  const uid = useId().replace(/:/g, '');
  const isRight = side === 'right';

  return (
    <svg
      viewBox="0 0 180 34"
      fill="none"
      aria-hidden="true"
      className={`w-[96px] min-[390px]:w-[122px] sm:w-[176px] h-[24px] sm:h-[30px] overflow-visible shrink-0 ${
        isRight ? '-scale-x-100' : ''
      }`}
    >
      <defs>
        <linearGradient id={`wingGrad-${uid}`} x1="0" y1="17" x2="180" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="28%" stopColor={isRevealed ? '#FDE68A' : '#BAE6FD'} stopOpacity="0.65" />
          <stop offset="72%" stopColor={isRevealed ? '#F0ABFC' : '#FDE047'} stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
        </linearGradient>
      </defs>

      {/* เส้นแกนหลักลวดลายจากซ้ายเข้าหาดาวสี่แฉกตรงกลาง */}
      <path
        d="M4 17 H174"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* เส้นประดับคู่ขนาน */}
      <path
        d="M52 12.5 H156 M52 21.5 H156"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="1"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />

      {/* ลายกนก/เถาอักขระโค้งบน-ล่าง */}
      <path
        d="M84 17 C94 6, 110 6, 118 14 C124 20, 134 9, 146 11 C156 12.5, 162 8, 168 5"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M84 17 C94 28, 110 28, 118 20 C124 14, 134 25, 146 23 C156 21.5, 162 26, 168 29"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* เพชรและดาวเล็กประดับตามแนวลวดลาย */}
      <path
        d="M44 17 L49 13 L54 17 L49 21 Z"
        fill="#FFFDF5"
        fillOpacity="0.85"
      />
      <path
        d="M128 17 L133 12.5 L138 17 L133 21.5 Z"
        fill="#FEF08A"
        stroke="#FFFFFF"
        strokeWidth="0.9"
      />
      <circle cx="163" cy="17" r="2.6" fill="#FFFFFF" />
      <circle cx="72" cy="17" r="1.8" fill="#E0F2FE" />
    </svg>
  );
}

function FourPointedRainbowStar({ isRevealed = false }) {
  const uid = useId().replace(/:/g, '');

  return (
    <div className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 shrink-0">
      {/* รัศมีเรืองแสงสีรุ้งหมุนวนด้านหลัง */}
      <div
        aria-hidden="true"
        className="bossbar-rainbow-halo absolute inset-0.5 rounded-full blur-[6px] opacity-90"
      />

      {/* คลื่นแสงแตกตัวจังหวะเกิดอีเวนท์ */}
      {isRevealed && (
        <div
          aria-hidden="true"
          className="rune-orb-reveal-burst absolute inset-0 rounded-full border-2 border-white"
        />
      )}

      {/* ตัวดาวสี่แฉกคมชัดเรืองแสงสีรุ้ง */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="bossbar-star-breathe relative z-10 w-11 h-11 sm:w-13 sm:h-13 overflow-visible drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]"
      >
        <defs>
          <linearGradient id={`rbStar-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF6B9D" />
            <stop offset="25%" stopColor="#FFD166" />
            <stop offset="50%" stopColor="#4DE1B0" />
            <stop offset="75%" stopColor="#4DA6FF" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <radialGradient id={`rbCore-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="55%" stopColor="#FFFBEB" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* วงแหวนเส้นบางล้อมรอบดาว */}
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke={`url(#rbStar-${uid})`}
          strokeWidth="1.4"
          strokeDasharray="3 3"
          opacity="0.85"
        />

        {/* ดาวสี่แฉกหลัก (แฉกตั้งและแฉกนอนยาวเรียวสง่าแบบ Bossbar) */}
        <path
          d="M32 3 L37.8 26.2 L61 32 L37.8 37.8 L32 61 L26.2 37.8 L3 32 L26.2 26.2 Z"
          fill={`url(#rbStar-${uid})`}
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* ดาวสี่แฉกชั้นในสีขาวประกายมุก */}
        <path
          d="M32 11 L35.4 28.6 L53 32 L35.4 35.4 L32 53 L28.6 35.4 L11 32 L28.6 28.6 Z"
          fill={`url(#rbCore-${uid})`}
        />

        {/* จุดประกายกลางดาว */}
        <circle cx="32" cy="32" r="3.4" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export default function RuneOrbIndicator({ runeOrb, isStormDuel = false }) {
  const status = runeOrb?.status || 'idle';
  const visible = status !== 'idle';
  const isRevealed = status === 'revealed' || status === 'awaiting_draw';
  const isAwaitingDraw = status === 'awaiting_draw';
  const revealedType = runeOrb?.revealedType || null;
  const revealedName = runeOrb?.revealedName || 'รูนอักขระ';
  const subtitle = (revealedType && EVENT_SUBTITLES[revealedType]) || 'Arcane Rune Event';
  const bannerStyle =
    (revealedType && EVENT_BANNER_STYLES[revealedType]) || EVENT_BANNER_STYLES.carousel;

  return (
    <div className="fixed inset-x-0 top-2 sm:top-3 z-[46] flex flex-col items-center pointer-events-none px-2">
      {/* ป้ายพิเศษเมื่อเกิดดวลพลังเวทกลางพายุทอนาโด */}
      <AnimatePresence>
        {isStormDuel && (
          <motion.div
            key="storm-duel-chip"
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.9 }}
            className="mb-1 px-3 py-1 rounded-full border border-white/75 text-white text-[10px] sm:text-xs font-extrabold shadow-xl flex items-center gap-1.5"
            style={{
              background: 'linear-gradient(120deg, #4C1D95 0%, #D946EF 50%, #3B82F6 100%)'
            }}
          >
            <RuneIcon type="tornado" size={16} className="animate-spin shrink-0" />
            <span>ดวลพลังเวทกลางพายุทอนาโด!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* แถบ Bossbar รูนอักขระ: ---ลวดลาย--- [ ✦ ดาวสี่แฉกสีรุ้ง ] ---ลวดลาย--- */}
      <AnimatePresence>
        {visible && (
          <motion.div
            key="bossbar-rune-indicator"
            initial={{ opacity: 0, y: -18, scale: 0.86 }}
            animate={{ opacity: isAwaitingDraw ? 0.85 : 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.84 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="flex flex-col items-center select-none max-w-full"
          >
            {/* แถวบน: ลวดลายซ้าย + ดาวสี่แฉกเรืองแสงสีรุ้ง + ลวดลายขวา */}
            <motion.div
              initial={{ scaleX: 0.45, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center gap-0.5 sm:gap-1.5"
            >
              <FiligreeWing side="left" isRevealed={isRevealed} />
              <FourPointedRainbowStar key={`star-${status}-${runeOrb?.updatedAt || 0}`} isRevealed={status === 'revealed'} />
              <FiligreeWing side="right" isRevealed={isRevealed} />
            </motion.div>

            {/* แถวล่าง: ชื่ออีเวนท์จะกางขึ้นด้านล่างนี้ทันทีเมื่อเกิดอีเวนท์ */}
            <AnimatePresence>
              {isRevealed && (
                <motion.div
                  key={`bossbar-event-title-${revealedType || 'event'}`}
                  initial={{ opacity: 0, y: -8, scaleX: 0.72 }}
                  animate={{ opacity: 1, y: 0, scaleX: 1 }}
                  exit={{ opacity: 0, y: -6, scaleX: 0.78 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className="-mt-0.5 px-5 sm:px-7 py-1.5 sm:py-2 rounded-2xl border-y border-x backdrop-blur-md shadow-[0_10px_28px_rgba(12,6,28,0.55)] flex items-center gap-2 sm:gap-2.5"
                  style={{
                    background: bannerStyle.bg,
                    borderColor: bannerStyle.border
                  }}
                >
                  <RuneIcon
                    type={revealedType || 'rune_stone'}
                    size={24}
                    className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 drop-shadow-md"
                  />
                  <div className="flex flex-col items-center leading-tight">
                    <span
                      className="text-xs sm:text-base font-black tracking-wide drop-shadow"
                      style={{ color: bannerStyle.titleColor }}
                    >
                      {revealedName}
                    </span>
                    <span
                      className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] opacity-90"
                      style={{ color: bannerStyle.subColor }}
                    >
                      {subtitle}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}