import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Sparkles } from 'lucide-react';

export default function RainbowBurnBanner({ burnInfo }) {
  const casterName =
    burnInfo?.casterName ||
    burnInfo?.actorName ||
    burnInfo?.triggeredByName ||
    '';

  return (
    <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[46] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {burnInfo && (
          <motion.div
            key={burnInfo.id || 'rainbow-burn'}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="liquid-glass-event rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2.5 text-white max-w-[360px] sm:max-w-[420px]"
            style={{
              background:
                'linear-gradient(135deg, rgba(190, 24, 93, 0.52) 0%, rgba(217, 119, 6, 0.44) 35%, rgba(14, 165, 233, 0.46) 70%, rgba(126, 34, 206, 0.54) 100%)'
            }}
          >
            <div className="w-8 h-8 rounded-full bg-white/25 border border-white/60 flex items-center justify-center shrink-0 shadow-inner">
              <Flame className="w-4 h-4 text-[#FEF08A] drop-shadow" />
            </div>

            <div className="text-left leading-tight min-w-0">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm">
                <span>เปลวเพลิงสีรุ้งลุกโชน!</span>
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
              </div>
              <p className="text-[10.5px] sm:text-xs font-semibold text-white/90 truncate">
                {casterName
                  ? `${casterName} ปลุกคลื่นเพลิงเวทสับเปลี่ยนการ์ดบนโต๊ะ`
                  : 'คลื่นเพลิงเวทกำลังเผาและสับเปลี่ยนการ์ดบนโต๊ะ'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
