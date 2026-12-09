import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, ArrowRight, Sparkles } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

function MiniStormCard({ card }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  return (
    <div
      className="w-9 h-12 sm:w-10 sm:h-13 rounded-lg sm:rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none shrink-0 py-0.5"
      style={{
        background: suit.cardBg,
        borderColor: suit.borderColor,
        color: suit.color
      }}
    >
      <span className="text-[11px] sm:text-xs font-black">{card.rank === 'WILD' ? '★' : card.rank}</span>
      <BerryIcon suit={card.suit} size={14} />
    </div>
  );
}

export default function BerryStormBanner({ stormInfo }) {
  const suitMeta = stormInfo?.suit ? SUIT_META[stormInfo.suit] || SUIT_META.hearts : SUIT_META.hearts;
  const hasMyCards = Boolean(stormInfo?.oldCards?.length && stormInfo?.newCards?.length);

  return (
    <div className="fixed inset-x-0 top-[116px] sm:top-[68px] z-50 px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {stormInfo && (
          <motion.div
            key={stormInfo.id}
            initial={{ opacity: 0, y: -20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-[420px]"
          >
            <div
              className="p-[2.5px] rounded-[24px] shadow-2xl"
              style={{
                background: `linear-gradient(125deg, ${suitMeta.color}, #FFFFFF, ${suitMeta.sparkColor}, ${suitMeta.color})`
              }}
            >
              <div className="rounded-[22px] bg-[#FFFDF9]/95 backdrop-blur-xl px-4 py-3 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#3B312B]">
                  <Wind className="w-4 h-4 animate-pulse shrink-0" style={{ color: suitMeta.color }} />
                  <BerryIcon suit={stormInfo.suit} size={18} />
                  <span>พายุหมุน{stormInfo.fruitName}ครบ 3 ครั้ง!</span>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: suitMeta.color }} />
                </div>

                <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                  {stormInfo.triggeredByAvatar} {stormInfo.triggeredByName} ปลุกพายุยำสุ่มไพ่{stormInfo.fruitName}ทั้งโต๊ะ{' '}
                  <span className="font-extrabold" style={{ color: suitMeta.darkColor }}>
                    {stormInfo.totalCardsScrambled || 0} ใบ
                  </span>{' '}
                  แล้วส่งคืนตามจำนวนเดิม!
                </p>

                {hasMyCards ? (
                  <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2 flex items-center justify-center gap-2.5 flex-wrap">
                    <div className="flex flex-col items-center gap-1">
                      <span className="px-2 py-0.5 rounded-full bg-[#FCE8E4] text-[#C95B49] text-[9px] font-extrabold">
                        🌪️ ลอยขึ้นพายุ ({stormInfo.oldCards.length})
                      </span>
                      <div className="flex items-center gap-1">
                        {stormInfo.oldCards.map((c) => (
                          <MiniStormCard key={`old-${c.id}`} card={c} />
                        ))}
                      </div>
                    </div>

                    <ArrowRight
                      className="w-4 h-4 animate-pulse shrink-0 mt-3"
                      style={{ color: suitMeta.color }}
                    />

                    <div className="flex flex-col items-center gap-1">
                      <span className="px-2 py-0.5 rounded-full bg-[#DCF5F0] text-[#1F7F73] text-[9px] font-extrabold">
                        ✨ คืนเข้ามือ ({stormInfo.newCards.length})
                      </span>
                      <div className="flex items-center gap-1">
                        {stormInfo.newCards.map((c) => (
                          <MiniStormCard key={`new-${c.id}`} card={c} />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-[#7D6C5E]">
                    มือคุณไม่มีไพ่{stormInfo.fruitName} จึงไม่ได้รับผลกระทบจากพายุรอบนี้
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}