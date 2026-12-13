import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

const BG_BERRIES = [
  { id: 'bb1', top: '7%', left: '6%', size: 106, rot: -14, dur: '5.4s', delay: '0s', opacity: 0.42 },
  { id: 'bb2', top: '9%', left: '78%', size: 114, rot: 16, dur: '5.9s', delay: '0.4s', opacity: 0.45 },
  { id: 'bb5', top: '5%', left: '44%', size: 88, rot: 4, dur: '6.2s', delay: '0.25s', opacity: 0.36, hideMobile: true },
  { id: 'bb6', top: '45%', left: '4%', size: 108, rot: -16, dur: '5.5s', delay: '0.7s', opacity: 0.42 },
  { id: 'bb7', top: '46%', left: '84%', size: 106, rot: 15, dur: '5.1s', delay: '1.2s', opacity: 0.42 },
  { id: 'bb9', top: '70%', left: '79%', size: 96, rot: -12, dur: '5.0s', delay: '0.9s', opacity: 0.38, hideMobile: true }
];

const SUIT_VEIL_GRADIENTS = {
  hearts: 'radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.28) 0%, rgba(159, 18, 57, 0.44) 68%, rgba(45, 10, 24, 0.68) 100%)',
  clubs: 'radial-gradient(circle at 50% 42%, rgba(14, 165, 233, 0.28) 0%, rgba(3, 105, 161, 0.44) 68%, rgba(8, 28, 54, 0.68) 100%)',
  diamonds: 'radial-gradient(circle at 50% 42%, rgba(236, 72, 153, 0.28) 0%, rgba(157, 23, 77, 0.44) 68%, rgba(48, 12, 34, 0.68) 100%)',
  spades: 'radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.3) 0%, rgba(76, 29, 149, 0.48) 68%, rgba(24, 12, 52, 0.72) 100%)'
};

function BerryEventPresenceBg({ eventTheme, liteMode = false, vfxEnabled = true }) {
  const suit = eventTheme?.suit || 'hearts';
  const suitMeta = SUIT_META[suit] || SUIT_META.hearts;
  const colorA = eventTheme?.colorA || suitMeta.color;
  const colorB = eventTheme?.colorB || suitMeta.sparkColor;
  const veilBg = SUIT_VEIL_GRADIENTS[suit] || SUIT_VEIL_GRADIENTS.hearts;
  const isStorm = eventTheme?.kind === 'storm';
  const activeTheme = vfxEnabled ? eventTheme : null;

  return (
    <AnimatePresence>
      {activeTheme && (
        <motion.div
          key={activeTheme.id}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: liteMode ? 0.25 : 0.48, ease: 'easeInOut' }}
          className="fixed inset-0 z-[4] pointer-events-none overflow-hidden"
        >
          {/* ฉากหลังสีธีมประจำเบอร์รี่ */}
          <div className="absolute inset-0" style={{ background: veilBg }} />

          {!liteMode && (
            <>
              {/* ลำแสงหมุนเวียนในฉากหลัง */}
              <div
                className="berry-bg-beam-sweep absolute -inset-[25%] opacity-50"
                style={{
                  background: `conic-gradient(from 0deg, transparent 0deg 55deg, ${colorB}34 95deg, transparent 150deg 235deg, ${colorA}34 280deg, transparent 360deg)`
                }}
              />

              {/* ลูกเบอร์รี่ขนาดใหญ่ลอยในพื้นหลัง (ไร้ drop-shadow filter เพื่อรักษา 60 FPS บนมือถือ) */}
              {BG_BERRIES.map((b) => (
                <div
                  key={b.id}
                  className={`berry-bg-float absolute select-none ${b.hideMobile ? 'hidden sm:block' : 'block'}`}
                  style={{
                    top: b.top,
                    left: b.left,
                    width: b.size,
                    height: b.size,
                    '--berry-rot': `${b.rot}deg`,
                    '--berry-dur': isStorm ? '3.4s' : b.dur,
                    '--berry-delay': b.delay,
                    '--berry-opacity': b.opacity
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-full opacity-45"
                    style={{
                      background: `radial-gradient(circle, ${colorB}55 0%, ${colorA}26 55%, transparent 74%)`
                    }}
                  />
                  <BerryIcon suit={suit} size={b.size} className="relative w-full h-full" />
                </div>
              ))}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default React.memo(BerryEventPresenceBg);
