import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

const BG_BERRIES = [
  { id: 'bb1', top: '6%', left: '6%', size: 112, rot: -14, dur: '5.2s', delay: '0s', opacity: 0.42 },
  { id: 'bb2', top: '8%', left: '78%', size: 122, rot: 16, dur: '5.8s', delay: '0.4s', opacity: 0.46 },
  { id: 'bb3', top: '24%', left: '17%', size: 76, rot: 9, dur: '4.6s', delay: '0.9s', opacity: 0.34, hideMobile: true },
  { id: 'bb4', top: '22%', left: '70%', size: 84, rot: -11, dur: '5.1s', delay: '1.2s', opacity: 0.36, hideMobile: true },
  { id: 'bb5', top: '4%', left: '44%', size: 92, rot: 4, dur: '6.0s', delay: '0.25s', opacity: 0.38 },
  { id: 'bb6', top: '44%', left: '3%', size: 118, rot: -18, dur: '5.4s', delay: '0.7s', opacity: 0.44 },
  { id: 'bb7', top: '46%', left: '84%', size: 114, rot: 15, dur: '4.9s', delay: '1.35s', opacity: 0.44 },
  { id: 'bb8', top: '68%', left: '9%', size: 96, rot: 12, dur: '5.5s', delay: '0.5s', opacity: 0.38 },
  { id: 'bb9', top: '70%', left: '80%', size: 102, rot: -13, dur: '4.8s', delay: '1.05s', opacity: 0.4 },
  { id: 'bb10', top: '34%', left: '88%', size: 70, rot: -8, dur: '4.3s', delay: '0.8s', opacity: 0.32, hideMobile: true }
];

const SUIT_VEIL_GRADIENTS = {
  hearts: 'radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.28) 0%, rgba(159, 18, 57, 0.44) 68%, rgba(45, 10, 24, 0.68) 100%)',
  clubs: 'radial-gradient(circle at 50% 42%, rgba(14, 165, 233, 0.28) 0%, rgba(3, 105, 161, 0.44) 68%, rgba(8, 28, 54, 0.68) 100%)',
  diamonds: 'radial-gradient(circle at 50% 42%, rgba(236, 72, 153, 0.28) 0%, rgba(157, 23, 77, 0.44) 68%, rgba(48, 12, 34, 0.68) 100%)',
  spades: 'radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.3) 0%, rgba(76, 29, 149, 0.48) 68%, rgba(24, 12, 52, 0.72) 100%)'
};

export default function BerryEventPresenceBg({ eventTheme }) {
  const suit = eventTheme?.suit || 'hearts';
  const suitMeta = SUIT_META[suit] || SUIT_META.hearts;
  const colorA = eventTheme?.colorA || suitMeta.color;
  const colorB = eventTheme?.colorB || suitMeta.sparkColor;
  const veilBg = SUIT_VEIL_GRADIENTS[suit] || SUIT_VEIL_GRADIENTS.hearts;
  const isStorm = eventTheme?.kind === 'storm';

  return (
    <AnimatePresence>
      {eventTheme && (
        <motion.div
          key={eventTheme.id}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.48, ease: 'easeInOut' }}
          className="fixed inset-0 z-[4] pointer-events-none overflow-hidden"
        >
          {/* ฉากหลังสีธีมประจำเบอร์รี่ */}
          <div className="absolute inset-0" style={{ background: veilBg }} />

          {/* ลำแสงหมุนเวียนในฉากหลัง */}
          <div
            className="berry-bg-beam-sweep absolute -inset-[25%] opacity-55"
            style={{
              background: `conic-gradient(from 0deg, transparent 0deg 55deg, ${colorB}38 95deg, transparent 150deg 235deg, ${colorA}38 280deg, transparent 360deg)`
            }}
          />

          {/* ลูกเบอร์รี่ขนาดใหญ่หลายภาพลอยเรืองแสงในพื้นหลัง */}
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
                '--berry-dur': isStorm ? '3.1s' : b.dur,
                '--berry-delay': b.delay,
                '--berry-opacity': b.opacity,
                filter: `drop-shadow(0 0 24px ${colorA}aa) drop-shadow(0 0 42px ${colorB}66)`
              }}
            >
              <BerryIcon suit={suit} size={b.size} className="w-full h-full" />
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
