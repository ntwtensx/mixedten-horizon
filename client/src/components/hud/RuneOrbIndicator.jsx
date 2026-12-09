import React, { useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import RuneIcon from '../utils/RuneIcon';
import WitchIcon from '../utils/WitchIcon';
import BerryIcon from '../utils/BerryIcon';

function FiligreeWing({ side = 'left', isRainbow = false, isEventActive = false }) {
  const uid = useId().replace(/:/g, '');
  const isRight = side === 'right';
  const bright = isRainbow || isEventActive;

  return (
    <svg
      viewBox="0 0 180 34"
      fill="none"
      aria-hidden="true"
      className={`w-[88px] min-[390px]:w-[116px] sm:w-[176px] h-[22px] sm:h-[30px] overflow-visible shrink-0 transition-opacity duration-300 ${
        isRight ? '-scale-x-100' : ''
      } ${bright ? 'opacity-100' : 'opacity-75'}`}
    >
      <defs>
        <linearGradient id={`wingGrad-${uid}`} x1="0" y1="17" x2="180" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="28%" stopColor={bright ? '#BAE6FD' : '#D9B675'} stopOpacity="0.65" />
          <stop offset="72%" stopColor={bright ? '#FDE047' : '#F3DCAB'} stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
        </linearGradient>
      </defs>

      <path
        d="M4 17 H174"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M52 12.5 H156 M52 21.5 H156"
        stroke={`url(#wingGrad-${uid})`}
        strokeWidth="1"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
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
      <path d="M44 17 L49 13 L54 17 L49 21 Z" fill="#FFFDF5" fillOpacity="0.85" />
      <path d="M128 17 L133 12.5 L138 17 L133 21.5 Z" fill={bright ? '#FEF08A' : '#F6E0A8'} stroke="#FFFFFF" strokeWidth="0.9" />
      <circle cx="163" cy="17" r="2.6" fill="#FFFFFF" />
      <circle cx="72" cy="17" r="1.8" fill={bright ? '#E0F2FE' : '#FDECC8'} />
    </svg>
  );
}

function FourPointedCenterStar({ isRainbow = false, isEventBurst = false }) {
  const uid = useId().replace(/:/g, '');

  return (
    <div className="relative flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 shrink-0">
      {/* แสงสีรุ้งเรืองขึ้นมาทันทีเมื่อมีคนใส่รูน และหายไปเมื่อจบ */}
      <AnimatePresence>
        {isRainbow && (
          <motion.div
            key="star-rainbow-halo"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 0.94, scale: 1 }}
            exit={{ opacity: 0, scale: 0.55 }}
            transition={{ duration: 0.35 }}
            aria-hidden="true"
            className="bossbar-rainbow-halo absolute inset-0.5 rounded-full blur-[6px]"
          />
        )}
      </AnimatePresence>

      {/* คลื่นแสงแตกออกจังหวะเกิดอีเวนท์ */}
      {isEventBurst && (
        <div
          aria-hidden="true"
          className="rune-orb-reveal-burst absolute inset-0 rounded-full border-2 border-white"
        />
      )}

      {/* ดาวสี่แฉกตรงกลาง: ปกติสีทองมุกอุ่น / มีคนใส่รูนเปลี่ยนเป็นสีรุ้งเรืองแสง */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`relative z-10 w-10 h-10 sm:w-12 sm:h-12 overflow-visible transition-transform duration-300 ${
          isRainbow
            ? 'bossbar-star-breathe drop-shadow-[0_0_12px_rgba(255,255,255,0.92)]'
            : 'drop-shadow-[0_2px_6px_rgba(59,49,43,0.32)]'
        }`}
      >
        <defs>
          <linearGradient id={`rbStar-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF6B9D" />
            <stop offset="25%" stopColor="#FFD166" />
            <stop offset="50%" stopColor="#4DE1B0" />
            <stop offset="75%" stopColor="#4DA6FF" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <linearGradient id={`idleStar-${uid}`} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="50%" stopColor="#F4D38B" />
            <stop offset="100%" stopColor="#C98E32" />
          </linearGradient>
          <radialGradient id={`coreStar-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="60%" stopColor="#FFFBEB" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx="32"
          cy="32"
          r="20"
          stroke={isRainbow ? `url(#rbStar-${uid})` : '#F6E0A8'}
          strokeWidth="1.4"
          strokeDasharray="3 3"
          opacity={isRainbow ? 0.92 : 0.55}
        />

        <path
          d="M32 3 L37.8 26.2 L61 32 L37.8 37.8 L32 61 L26.2 37.8 L3 32 L26.2 26.2 Z"
          fill={isRainbow ? `url(#rbStar-${uid})` : `url(#idleStar-${uid})`}
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        <path
          d="M32 12 L35.2 28.8 L52 32 L35.2 35.2 L32 52 L28.8 35.2 L12 32 L28.8 28.8 Z"
          fill={`url(#coreStar-${uid})`}
        />

        <circle cx="32" cy="32" r="3.2" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function BossEventIcon({ event }) {
  if (!event) return null;
  if (event.iconKind === 'witch') {
    return <WitchIcon suit={event.suit || 'hearts'} size={26} className="w-6 h-6 shrink-0 drop-shadow-md" />;
  }
  if (event.iconKind === 'berry') {
    return <BerryIcon suit={event.suit || 'hearts'} size={22} className="w-5 h-5 shrink-0 drop-shadow-md" />;
  }
  return <RuneIcon type={event.iconType || 'rune_stone'} size={24} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 drop-shadow-md" />;
}

export default function RuneOrbIndicator({
  isPlaying = false,
  runeOrb = null,
  activeBossEvent = null
}) {
  if (!isPlaying) return null;

  const orbStatus = runeOrb?.status || 'idle';
  // ดาวเรืองแสงสีรุ้งทันทีเมื่อมีคนใส่รูน (armed / revealed) และหายไปเมื่อจบอีเวนท์
  const isStarRainbow = orbStatus === 'armed' || orbStatus === 'revealed';
  const showEventBanner = Boolean(activeBossEvent);

  const bannerBg =
    activeBossEvent?.bg ||
    'linear-gradient(90deg, rgba(24, 16, 44, 0.25) 0%, rgba(36, 20, 68, 0.93) 22%, rgba(52, 24, 88, 0.93) 78%, rgba(24, 16, 44, 0.25) 100%)';
  const bannerBorder = activeBossEvent?.border || 'rgba(240, 171, 252, 0.8)';
  const titleColor = activeBossEvent?.titleColor || '#FFFDF5';
  const subColor = activeBossEvent?.subColor || '#BAE6FD';

  return (
    <div className="fixed inset-x-0 top-[56px] sm:top-2.5 z-[46] flex flex-col items-center pointer-events-none px-2">
      <div className="flex flex-col items-center select-none max-w-full">
        {/* แถวบน Bossbar: ---ลวดลาย--- [ ✦ ดาวสี่แฉก ] ---ลวดลาย--- */}
        <div className="flex items-center justify-center gap-0.5 sm:gap-1.5">
          <FiligreeWing side="left" isRainbow={isStarRainbow} isEventActive={showEventBanner} />
          <FourPointedCenterStar
            key={`star-burst-${activeBossEvent?.id || orbStatus}`}
            isRainbow={isStarRainbow}
            isEventBurst={showEventBanner}
          />
          <FiligreeWing side="right" isRainbow={isStarRainbow} isEventActive={showEventBanner} />
        </div>

        {/* แถวล่าง Bossbar: เมื่อเกิดอีเวนท์ใดๆ ชื่ออีเวนท์จะกางขึ้นข้างล่างดาวนี้ทันที */}
        <AnimatePresence mode="wait">
          {showEventBanner && (
            <motion.div
              key={activeBossEvent.id || activeBossEvent.title}
              initial={{ opacity: 0, y: -8, scaleX: 0.72 }}
              animate={{ opacity: 1, y: 0, scaleX: 1 }}
              exit={{ opacity: 0, y: -6, scaleX: 0.78 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="-mt-1 px-4 sm:px-7 py-1 sm:py-1.5 rounded-2xl border backdrop-blur-md shadow-[0_10px_28px_rgba(12,6,28,0.52)] flex items-center gap-2"
              style={{
                background: bannerBg,
                borderColor: bannerBorder
              }}
            >
              <BossEventIcon event={activeBossEvent} />
              <div className="flex flex-col items-center leading-tight">
                <span
                  className="text-xs sm:text-base font-black tracking-wide drop-shadow"
                  style={{ color: titleColor }}
                >
                  {activeBossEvent.title}
                </span>
                {activeBossEvent.subtitle && (
                  <span
                    className="text-[8.5px] sm:text-[10px] font-bold uppercase tracking-[0.14em] opacity-90"
                    style={{ color: subColor }}
                  >
                    {activeBossEvent.subtitle}
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}