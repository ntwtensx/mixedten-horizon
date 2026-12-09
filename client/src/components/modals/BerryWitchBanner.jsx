import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import WitchIcon from '../utils/WitchIcon';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

function MiniWitchSwapCard({ card }) {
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
      <span className="text-[11px] sm:text-xs font-black">
        {card.rank === 'WILD' ? '★' : card.rank}
      </span>
      <BerryIcon suit={card.suit} size={14} />
    </div>
  );
}

export default function BerryWitchBanner({ witchInfo }) {
  const suitMeta = witchInfo?.suit ? SUIT_META[witchInfo.suit] || SUIT_META.hearts : SUIT_META.hearts;
  const role = witchInfo?.role || 'public';
  const isCaster = role === 'caster';
  const isVictim = role === 'victim';
  const hasCardSwap = Boolean(witchInfo?.oldCards?.length && witchInfo?.newCards?.length);

  return (
    <div className="fixed inset-x-0 top-[146px] sm:top-[116px] z-50 px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {witchInfo && (
          <motion.div
            key={witchInfo.id}
            initial={{ opacity: 0, y: -20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-[440px]"
          >
            <div
              className="p-[2.5px] rounded-[24px] shadow-2xl"
              style={{
                background: `linear-gradient(125deg, ${suitMeta.color}, #FFFFFF, ${suitMeta.sparkColor}, ${suitMeta.color})`
              }}
            >
              <div className="rounded-[22px] bg-[#FFFDF9]/95 backdrop-blur-xl px-4 py-3 text-center space-y-2 text-[#3B312B]">
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold">
                  <WitchIcon suit={witchInfo.suit} size={26} className="shrink-0" />
                  <span>{witchInfo.witchName}</span>
                  <BerryIcon suit={witchInfo.suit} size={17} className="shrink-0" />
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: suitMeta.color }} />
                </div>

                {isCaster ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                      {hasCardSwap
                        ? `เสกไพ่ ${witchInfo.oldCards.length} ใบในมือคุณให้กลายเป็น${witchInfo.fruitName}ทั้ง 5 ใบแล้ว! (จั่วไพ่ต่อได้เลย)`
                        : `มือคุณมี${witchInfo.fruitName}ครบทั้ง 5 ใบอยู่แล้ว! (จั่วไพ่ต่อได้เลย)`}
                    </p>

                    {hasCardSwap && (
                      <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2 flex items-center justify-center gap-2.5 flex-wrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#FCE8E4] text-[#C95B49] text-[9px] font-extrabold">
                            ไพ่เดิม ({witchInfo.oldCards.length})
                          </span>
                          <div className="flex items-center gap-1">
                            {witchInfo.oldCards.map((c) => (
                              <MiniWitchSwapCard key={`w-old-${c.id}`} card={c} />
                            ))}
                          </div>
                        </div>

                        <ArrowRight
                          className="w-4 h-4 animate-pulse shrink-0 mt-3"
                          style={{ color: suitMeta.color }}
                        />

                        <div className="flex flex-col items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#DCF5F0] text-[#1F7F73] text-[9px] font-extrabold">
                            เสกใหม่ ({witchInfo.newCards.length})
                          </span>
                          <div className="flex items-center gap-1">
                            {witchInfo.newCards.map((c) => (
                              <MiniWitchSwapCard key={`w-new-${c.id}`} card={c} />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : isVictim ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                      {witchInfo.casterAvatar} {witchInfo.casterName} ปลุก{witchInfo.witchName} ดูดไพ่{witchInfo.fruitName}ของคุณไป {witchInfo.oldCards?.length || 0} ใบ และคืนไพ่ใหม่ให้ครบ 5 ใบแล้ว!
                    </p>

                    {hasCardSwap && (
                      <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2 flex items-center justify-center gap-2.5 flex-wrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#FCE8E4] text-[#C95B49] text-[9px] font-extrabold">
                            ถูกดูดไป ({witchInfo.oldCards.length})
                          </span>
                          <div className="flex items-center gap-1">
                            {witchInfo.oldCards.map((c) => (
                              <MiniWitchSwapCard key={`wv-old-${c.id}`} card={c} />
                            ))}
                          </div>
                        </div>

                        <ArrowRight
                          className="w-4 h-4 animate-pulse shrink-0 mt-3"
                          style={{ color: suitMeta.color }}
                        />

                        <div className="flex flex-col items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-[#DCF5F0] text-[#1F7F73] text-[9px] font-extrabold">
                            ได้รับคืน ({witchInfo.newCards.length})
                          </span>
                          <div className="flex items-center gap-1">
                            {witchInfo.newCards.map((c) => (
                              <MiniWitchSwapCard key={`wv-new-${c.id}`} card={c} />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-[#5B4D42] leading-snug">
                    {witchInfo.casterAvatar} {witchInfo.casterName} จั่วพบ{witchInfo.witchName}! เสกไพ่ {witchInfo.transformedCount || 0} ใบเป็น{witchInfo.fruitName}ทั้งหมด และนำการ์ดแม่มดไปวางแยก Banish ข้างกระดานแล้ว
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