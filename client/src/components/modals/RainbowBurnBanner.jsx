import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, ArrowRight, Sparkles } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

function MiniCard({ card, badgeText, badgeClass }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${badgeClass}`}>
        {badgeText}
      </span>
      <div
        className="w-11 h-14 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none"
        style={{
          background: suit.cardBg,
          borderColor: suit.borderColor,
          color: suit.color
        }}
      >
        <span className="text-sm font-black">{card.rank === 'WILD' ? '★' : card.rank}</span>
        <BerryIcon suit={card.suit} size={18} />
      </div>
    </div>
  );
}

export default function RainbowBurnBanner({ burnInfo }) {
  return (
    <div className="fixed inset-x-0 top-[116px] sm:top-[68px] z-50 px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {burnInfo && (
          <motion.div
            key={burnInfo.id}
            initial={{ opacity: 0, y: -22, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-[400px]"
          >
            {/* กรอบสีรุ้งเรืองแสง */}
            <div
              className="p-[2.5px] rounded-[24px] shadow-2xl"
              style={{
                background:
                  'linear-gradient(125deg, #E55362, #D98A4E, #D49A2A, #2A9D8F, #3B9AB2, #8A6BC1, #D9548B)'
              }}
            >
              <div className="rounded-[22px] bg-[#FFFDF9]/95 backdrop-blur-xl px-4 py-3 text-center space-y-2.5">
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#3B312B]">
                  <Flame className="w-4 h-4 text-[#E55362] animate-bounce shrink-0" />
                  <span>ไพ่เวทเพลิงสีรุ้งเผาการ์ดทำงาน!</span>
                  <Sparkles className="w-4 h-4 text-[#8A6BC1] shrink-0" />
                </div>

                <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                  {burnInfo.triggeredByAvatar} {burnInfo.triggeredByName} จั่วเจอเพลิงสีรุ้ง — สุ่มเผาไพ่ทุกคน 1 ใบคืนกองและเปลี่ยนใบใหม่ทันที
                  {burnInfo.isDrawer && (
                    <span className="block mt-0.5 text-[#8A6BC1] font-extrabold">
                      ✨ ถึงตาคุณจั่วใหม่อีกรอบได้เลย!
                    </span>
                  )}
                </p>

                {burnInfo.burnedCard && burnInfo.replacementCard && (
                  <div className="flex items-center justify-center gap-3 pt-0.5">
                    <MiniCard
                      card={burnInfo.burnedCard}
                      badgeText="🔥 ถูกเผาคืนกอง"
                      badgeClass="bg-[#FCE8E4] text-[#C95B49]"
                    />
                    <ArrowRight className="w-5 h-5 text-[#8A6BC1] animate-pulse mt-4" />
                    <MiniCard
                      card={burnInfo.replacementCard}
                      badgeText="✨ ใบใหม่ที่ได้รับ"
                      badgeClass="bg-[#DCF5F0] text-[#1F7F73]"
                    />
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}