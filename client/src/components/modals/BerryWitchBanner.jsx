import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import WitchIcon from '../utils/WitchIcon';

const WITCH_GLASS_THEMES = {
  hearts: {
    name: 'แม่มดสตรอว์เบอร์รี',
    fruit: 'สตรอว์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(159, 18, 57, 0.56) 0%, rgba(225, 29, 72, 0.42) 55%, rgba(88, 28, 135, 0.52) 100%)',
    subColor: '#FFE4E6'
  },
  clubs: {
    name: 'แม่มดบลูเบอร์รี',
    fruit: 'บลูเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(12, 74, 110, 0.58) 0%, rgba(2, 132, 199, 0.44) 55%, rgba(49, 46, 129, 0.54) 100%)',
    subColor: '#E0F2FE'
  },
  diamonds: {
    name: 'แม่มดราสป์เบอร์รี',
    fruit: 'ราสป์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(131, 24, 67, 0.56) 0%, rgba(219, 39, 119, 0.42) 55%, rgba(107, 33, 168, 0.52) 100%)',
    subColor: '#FCE7F3'
  },
  spades: {
    name: 'แม่มดแบล็กเบอร์รี',
    fruit: 'แบล็กเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(46, 16, 101, 0.62) 0%, rgba(109, 40, 217, 0.46) 55%, rgba(30, 27, 75, 0.60) 100%)',
    subColor: '#EDE9FE'
  }
};

export default function BerryWitchBanner({ witchInfo }) {
  const suit = witchInfo?.suit || 'hearts';
  const theme = WITCH_GLASS_THEMES[suit] || WITCH_GLASS_THEMES.hearts;
  const title = witchInfo?.witchName || witchInfo?.name || theme.name;
  const fruit = witchInfo?.fruitName || theme.fruit;

  return (
    <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[46] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {witchInfo && (
          <motion.div
            key={witchInfo.id || 'berry-witch-banner'}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 310, damping: 24 }}
            className="liquid-glass-event rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2.5 text-white max-w-[360px] sm:max-w-[420px]"
            style={{ background: theme.bg }}
          >
            <WitchIcon suit={suit} size={32} className="shrink-0 drop-shadow-md" />

            <div className="text-left leading-tight min-w-0">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm">
                <span className="truncate">{title}</span>
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
              </div>
              <p
                className="text-[10.5px] sm:text-xs font-semibold truncate"
                style={{ color: theme.subColor }}
              >
                กำลังร่ายมนตร์เปลี่ยนการ์ดด้วยพลัง{fruit}...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
