import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

function FoxBadgeIcon({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className="shrink-0 drop-shadow-md"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" fill="#FFF7ED" stroke="#FDE68A" strokeWidth="1.8" />
      <path d="M9 14L11.5 6.8L16.2 11.4Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M27 14L24.5 6.8L19.8 11.4Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M10.7 13L12.1 8.8L14.8 11.6Z" fill="#FED7AA" />
      <path d="M25.3 13L23.9 8.8L21.2 11.6Z" fill="#FED7AA" />
      <path
        d="M8.5 18.2C8.5 13 12.6 10.6 18 10.6C23.4 10.6 27.5 13 27.5 18.2C27.5 23.2 22.8 27.4 18 28.4C13.2 27.4 8.5 23.2 8.5 18.2Z"
        fill="#F97316"
        stroke="#9A3412"
        strokeWidth="1.2"
      />
      <path
        d="M9.4 19.6C12.2 18.8 15 20.6 18 23.4C21 20.6 23.8 18.8 26.6 19.6C25.9 23.8 22 27.2 18 28C14 27.2 10.1 23.8 9.4 19.6Z"
        fill="#FFFBF5"
      />
      <circle cx="14.2" cy="18" r="1.45" fill="#431407" />
      <circle cx="21.8" cy="18" r="1.45" fill="#431407" />
      <circle cx="14.7" cy="17.5" r="0.45" fill="#FFFFFF" />
      <circle cx="22.3" cy="17.5" r="0.45" fill="#FFFFFF" />
      <ellipse cx="18" cy="21.8" rx="1.7" ry="1.2" fill="#431407" />
      <circle cx="11.8" cy="20.7" r="1.4" fill="#FDA4AF" opacity="0.6" />
      <circle cx="24.2" cy="20.7" r="1.4" fill="#FDA4AF" opacity="0.6" />
    </svg>
  );
}

export default function FoxMarketBanner({ foxInfo }) {
  return (
    <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[78] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {foxInfo && (
          <motion.div
            key={foxInfo.id || 'fox-market-banner'}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 310, damping: 24 }}
            className="liquid-glass-event rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2.5 text-white max-w-[360px] sm:max-w-[420px]"
            style={{
              background:
                'linear-gradient(135deg, rgba(154, 52, 18, 0.72) 0%, rgba(217, 119, 6, 0.56) 55%, rgba(120, 53, 15, 0.70) 100%)'
            }}
          >
            <FoxBadgeIcon size={32} />

            <div className="text-left leading-tight min-w-0">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black tracking-tight drop-shadow-sm">
                <span className="truncate">ตลาดลับพ่อค้าจิ้งจอก</span>
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
              </div>
              <p className="text-[10.5px] sm:text-xs font-semibold truncate text-[#FEF3C7]">
                เปิดหีบสมบัติ 3 กล่องแล้ว รีบคว้าเลย!
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}