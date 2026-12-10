import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import BlackCatIcon from '../utils/BlackCatIcon';

export default function BlackCatBanner({ catInfo }) {
  const isDiscarded = catInfo?.phase === 'discarded';
  const actorName = catInfo?.actorName || 'ผู้เล่น';
  const swapLabel =
    catInfo?.swapSource === 'deck' ? 'สลับการ์ดกับกองจั่ว 1 ใบ' : 'สลับการ์ดกับกองทิ้ง 1 ใบ';

  return (
    <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[46] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {catInfo && (
          <motion.div
            key={catInfo.id || 'black-cat-banner'}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="liquid-glass-event rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2.5 text-white max-w-[370px] sm:max-w-[440px]"
            style={{
              background: isDiscarded
                ? 'linear-gradient(135deg, rgba(46, 16, 101, 0.66) 0%, rgba(124, 58, 237, 0.48) 52%, rgba(180, 83, 9, 0.56) 100%)'
                : 'linear-gradient(135deg, rgba(17, 10, 34, 0.72) 0%, rgba(76, 29, 149, 0.54) 55%, rgba(217, 119, 6, 0.52) 100%)'
            }}
          >
            <BlackCatIcon size={32} className="shrink-0 drop-shadow-md" />

            <div className="text-left leading-tight min-w-0">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight text-[#FEF08A] drop-shadow-sm">
                <span className="truncate">
                  {isDiscarded ? '🐾 รอยเท้าอาถรรพ์!' : '🐈‍⬛ แมวดำตามติด!'}
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
              </div>
              <p className="text-[10.5px] sm:text-xs font-semibold text-[#F5F3FF] truncate">
                {isDiscarded
                  ? actorName + ' สลัดแมวดำกลับกองจั่ว • ' + swapLabel
                  : actorName + ' โดนแมวดำกระโดดเข้ามือ (ปิดผนึกน็อกจนกว่าจะสลัดทิ้ง)'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
