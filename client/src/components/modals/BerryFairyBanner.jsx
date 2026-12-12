import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import FairyIcon from '../utils/FairyIcon';

const FAIRY_GLASS_THEMES = {
  hearts: {
    name: 'นางฟ้าสตรอว์เบอร์รี',
    fruit: 'สตรอว์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(225, 29, 72, 0.56) 0%, rgba(251, 113, 133, 0.48) 55%, rgba(244, 63, 94, 0.54) 100%)',
    subColor: '#FFF1F2'
  },
  clubs: {
    name: 'นางฟ้าบลูเบอร์รี',
    fruit: 'บลูเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(2, 132, 199, 0.58) 0%, rgba(56, 189, 248, 0.46) 55%, rgba(37, 99, 235, 0.54) 100%)',
    subColor: '#F0F9FF'
  },
  diamonds: {
    name: 'นางฟ้าราสป์เบอร์รี',
    fruit: 'ราสป์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(219, 39, 119, 0.56) 0%, rgba(244, 114, 182, 0.48) 55%, rgba(168, 85, 247, 0.52) 100%)',
    subColor: '#FDF2F8'
  },
  spades: {
    name: 'นางฟ้าแบล็กเบอร์รี',
    fruit: 'แบล็กเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(109, 40, 217, 0.60) 0%, rgba(168, 85, 247, 0.48) 55%, rgba(76, 29, 149, 0.58) 100%)',
    subColor: '#F5F3FF'
  }
};

export default function BerryFairyBanner({ fairyInfo }) {
  const suit = fairyInfo?.suit || 'hearts';
  const theme = FAIRY_GLASS_THEMES[suit] || FAIRY_GLASS_THEMES.hearts;
  const title = fairyInfo?.fairyName || fairyInfo?.name || theme.name;
  const fruit = fairyInfo?.fruitName || theme.fruit;
  const caster = fairyInfo?.casterName ? `ให้ ${fairyInfo.casterName}` : '';

  return (
    <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[46] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {fairyInfo && (
          <motion.div
            key={fairyInfo.id || 'berry-fairy-banner'}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 310, damping: 24 }}
            className="liquid-glass-event rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2.5 text-white max-w-[360px] sm:max-w-[420px]"
            style={{ background: theme.bg }}
          >
            <FairyIcon suit={suit} size={32} className="shrink-0 drop-shadow-md" />

            <div className="text-left leading-tight min-w-0">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm">
                <span className="truncate">{title}</span>
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
              </div>
              <p
                className="text-[10.5px] sm:text-xs font-semibold truncate"
                style={{ color: theme.subColor }}
              >
                กำลังมอบพร{fruit}{caster}...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}