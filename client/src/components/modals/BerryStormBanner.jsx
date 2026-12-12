import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

const STORM_PILL_BG = {
  hearts: 'linear-gradient(135deg, rgba(88, 22, 42, 0.80) 0%, rgba(190, 24, 93, 0.62) 55%, rgba(49, 24, 72, 0.78) 100%)',
  clubs: 'linear-gradient(135deg, rgba(15, 42, 74, 0.82) 0%, rgba(2, 132, 199, 0.62) 55%, rgba(30, 41, 82, 0.80) 100%)',
  diamonds: 'linear-gradient(135deg, rgba(84, 20, 56, 0.80) 0%, rgba(219, 39, 119, 0.60) 55%, rgba(68, 24, 94, 0.78) 100%)',
  spades: 'linear-gradient(135deg, rgba(36, 18, 72, 0.84) 0%, rgba(109, 40, 217, 0.62) 55%, rgba(24, 20, 58, 0.82) 100%)'
};

export default function BerryStormBanner({ stormInfo }) {
  const suit = stormInfo?.suit || 'hearts';
  const suitMeta = SUIT_META[suit] || SUIT_META.hearts;
  const fruitName = stormInfo?.fruitName || suitMeta.name || 'เบอร์รี';
  // แสดงเฉพาะตอนพายุกำลังโหมกระหน่ำ พอพายุสงบ (revealed) ให้ซ่อนทันทีไม่บังหน้าจอ
  const shouldShow = Boolean(stormInfo) && !stormInfo.revealed;
  const bg = STORM_PILL_BG[suit] || STORM_PILL_BG.hearts;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          layout
          key={stormInfo.id || 'berry-storm-banner'}
          initial={{ opacity: 0, y: -14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 320, damping: 25 }}
          className="liquid-glass-event relative overflow-hidden w-[min(92vw,344px)] sm:w-[392px] h-[58px] sm:h-[62px] rounded-full px-3.5 sm:px-4 flex items-center gap-3 text-white shadow-xl shrink-0"
          style={{ background: bg }}
        >
          <div className="w-9 h-9 rounded-full bg-white/15 border border-white/40 flex items-center justify-center shrink-0 shadow-inner">
            <BerryIcon suit={suit} size={24} className="drop-shadow-md" />
          </div>

          <div className="text-left leading-tight min-w-0 flex-1 pb-0.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm">
              <Wind
                className="w-3.5 h-3.5 shrink-0 animate-spin"
                style={{ color: suitMeta.sparkColor || '#FEF08A' }}
              />
              <span className="truncate">พายุทอนาโด{fruitName}!</span>
            </div>
            <p className="text-[10.5px] sm:text-xs font-semibold text-white/90 truncate mt-0.5">
              กำลังกวาดยำสุ่มการ์ด{fruitName}รวม {stormInfo.totalCardsScrambled || 0} ใบ...
            </p>
          </div>

          {/* แถบเวลาบางๆ ติดขอบล่างในป้าย ไม่ดันกล่องให้สูงขึ้น */}
          <div className="pointer-events-none absolute inset-x-5 bottom-[3px] h-[3px] rounded-full bg-white/20 overflow-hidden">
            <motion.div
              initial={{ width: '4%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 4.75, ease: 'linear' }}
              className="h-full rounded-full"
              style={{
                background: `linear-gradient(90deg, ${suitMeta.color}, #FFFFFF, ${suitMeta.sparkColor})`
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}