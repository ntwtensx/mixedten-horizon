import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function EventPillBanner({
  show,
  itemKey,
  bg,
  icon,
  title,
  titleColor = '#FFFFFF',
  sparkleColor = '#FEF08A',
  subtitle,
  subColor = 'rgba(255, 255, 255, 0.92)'
}) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          layout
          key={itemKey}
          initial={{ opacity: 0, y: -14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 320, damping: 25 }}
          className="liquid-glass-event w-[min(92vw,344px)] sm:w-[392px] h-[58px] sm:h-[62px] rounded-full px-3.5 sm:px-4 flex items-center gap-3 text-white shadow-xl shrink-0"
          style={{ background: bg }}
        >
          <div className="w-9 h-9 flex items-center justify-center shrink-0">
            {icon}
          </div>

          <div className="text-left leading-tight min-w-0 flex-1">
            <div
              className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm"
              style={{ color: titleColor }}
            >
              <span className="truncate">{title}</span>
              <Sparkles
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: sparkleColor }}
              />
            </div>
            <p
              className="text-[10.5px] sm:text-xs font-semibold truncate mt-0.5"
              style={{ color: subColor }}
            >
              {subtitle}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}