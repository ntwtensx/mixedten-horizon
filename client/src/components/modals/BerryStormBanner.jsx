import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, ArrowRight, Sparkles } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META } from '../utils/cardHelpers';

function MiniStormCard({ card }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  return (
    <div
      className="w-9 h-12 sm:w-10 sm:h-[52px] rounded-lg sm:rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none shrink-0 py-0.5"
      style={{
        background: suit.cardBg,
        borderColor: suit.borderColor,
        color: suit.color
      }}
    >
      <span className="text-[11px] sm:text-xs font-black">
        {card.rank === 'WILD' ? '★' : card.rank}
      </span>
      <BerryIcon suit={card.suit} size={14} />
    </div>
  );
}

export default function BerryStormBanner({ stormInfo }) {
  const suitMeta = stormInfo?.suit ? SUIT_META[stormInfo.suit] || SUIT_META.hearts : SUIT_META.hearts;
  const isRevealed = Boolean(stormInfo?.revealed);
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
            className="w-full max-w-[430px]"
          >
            <div
              className="p-[2.5px] rounded-[24px] shadow-2xl"
              style={{
                background: isRevealed
                  ? `linear-gradient(125deg, ${suitMeta.color}, #FFFFFF, ${suitMeta.sparkColor}, ${suitMeta.color})`
                  : `linear-gradient(125deg, #2C3348, ${suitMeta.color}, #4B5572, ${suitMeta.sparkColor})`
              }}
            >
              <div
                className={`rounded-[22px] backdrop-blur-xl px-4 py-3 text-center space-y-2 transition-colors duration-500 ${
                  isRevealed
                    ? 'liquid-glass-event bg-white/45 text-[#3B312B]'
                    : 'liquid-glass-event bg-[#18122E]/52 text-[#F5F7FF]'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold">
                  <Wind
                    className={`w-4 h-4 shrink-0 ${isRevealed ? 'animate-pulse' : 'animate-spin'}`}
                    style={{ color: isRevealed ? suitMeta.color : suitMeta.sparkColor }}
                  />
                  <BerryIcon suit={stormInfo.suit} size={18} />
                  <span>
                    {isRevealed
                      ? `พายุสงบ! สลับการ์ด${stormInfo.fruitName}เรียบร้อย`
                      : `พายุทอนาโด${stormInfo.fruitName}กำลังโหมกระหน่ำ!`}
                  </span>
                  <Sparkles
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: isRevealed ? suitMeta.color : suitMeta.sparkColor }}
                  />
                </div>

                {!isRevealed ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-[#D6DDF2] leading-snug">
                      {stormInfo.triggeredByAvatar} {stormInfo.triggeredByName} ปลุกพายุหมุนยักษ์! กำลังกวาดการ์ด{stormInfo.fruitName}ทั้งมือและกองทิ้งรวม{' '}
                      <span className="font-extrabold text-white">
                        {stormInfo.totalCardsScrambled || 0} ใบ
                      </span>{' '}
                      ขึ้นไปยำสุ่มกลางอากาศ...
                    </p>

                    <div className="h-2 rounded-full bg-white/15 overflow-hidden border border-white/25">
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
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-2"
                  >
                    <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                      อนูเวทส่งการ์ด{stormInfo.fruitName}ที่ยำสุ่มแล้ว ({stormInfo.totalCardsScrambled || 0} ใบ{stormInfo.discardScrambledCount ? ` • รวมกองทิ้ง ${stormInfo.discardScrambledCount} ใบ` : ''}) คืนเข้ามือและกองทิ้งตามจำนวนเดิมครบแล้ว!
                    </p>

                    {hasMyCards ? (
                      <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2 flex items-center justify-center gap-2.5 flex-wrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#FCE8E4] text-[#C95B49] text-[9px] font-extrabold">
                            ลอยขึ้นพายุ ({stormInfo.oldCards.length})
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
                            ✨ ได้รับคืน ({stormInfo.newCards.length})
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
                        มือคุณไม่มีการ์ด{stormInfo.fruitName} จึงไม่ได้รับผลกระทบจากพายุรอบนี้
                      </p>
                    )}
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}