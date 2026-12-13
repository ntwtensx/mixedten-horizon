import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Sparkles, Coins, RotateCcw, X } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import AvatarBadge from '../utils/AvatarBadge';
import { buildGradientCss } from '../utils/theme';
import { SUIT_META, PAIR_BADGE_THEMES, isGoldenWildCard } from '../utils/cardHelpers';

export default function KnockStoryModal({ result, onClose, onPrepareNextRound, busy }) {
  const open = Boolean(result);
  const winner = result?.winner;
  const gradient = buildGradientCss(winner?.theme);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-2 sm:p-4 bg-[#3B312B]/45 sm:backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 24, rotateX: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-lg max-h-[96dvh] flex flex-col rounded-[24px] sm:rounded-[28px] bg-[#FFFDF9]/95 border border-white shadow-2xl overflow-hidden"
          >
            <div
              className="px-3.5 sm:px-5 py-3 sm:py-4 text-white flex items-center justify-between gap-2 shrink-0"
              style={{ background: gradient }}
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <AvatarBadge
                  avatar={winner?.avatar || '👑'}
                  avatarImage={winner?.avatarImage || ''}
                  theme={winner?.theme}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl text-xl sm:text-2xl shadow-inner shrink-0"
                />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold max-w-full">
                    <Crown className="w-3 h-3 shrink-0" />
                    <span className="truncate">{result.knockBadge}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold leading-tight mt-0.5 break-words">
                    {winner?.name} ชนะรอบที่ {result.roundNumber}!
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/20 hover:bg-white/35 transition-colors shrink-0"
                title="ปิดหน้าต่าง"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 sm:p-5 space-y-3 sm:space-y-4 flex-1 min-h-0 overflow-y-auto cozy-scroll">
              {/* หงายการ์ดเบอร์รี่ทั้ง 3 คู่บนโต๊ะ */}
              <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-2.5 sm:p-3.5">
                <p className="text-[11px] font-bold text-[#7D6C5E] mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D98A4E]" />
                  <span>หงายการ์ดทั้ง 3 คู่ตรวจสอบบนโต๊ะ</span>
                </p>

                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {(result.winningPairs || []).map((pair, idx) => {
                    const badge = PAIR_BADGE_THEMES[idx % PAIR_BADGE_THEMES.length];
                    return (
                      <div
                        key={idx}
                        className="min-w-0 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DB] p-1.5 sm:p-2 flex flex-col items-center gap-1.5"
                      >
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                          style={{ background: badge.bg, color: badge.text }}
                        >
                          {badge.label}
                        </span>
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          {pair.map((card) => {
                            const suit = SUIT_META[card.suit] || SUIT_META.hearts;
                            const isWild = isGoldenWildCard(card);
                            return (
                              <div
                                key={card.id}
                                className="w-9 h-14 sm:w-11 sm:h-16 rounded-xl shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none border overflow-hidden"
                                style={{
                                  background: suit.cardBg,
                                  borderColor: suit.borderColor,
                                  color: suit.color
                                }}
                              >
                                <span className="text-sm font-black">{isWild ? '★' : card.rank}</span>
                                <BerryIcon suit={card.suit} size={18} />
                                {isWild && (
                                  <span className="text-[7px] sm:text-[8px] font-black tracking-tight max-w-full px-0.5">WILD</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* กล่องเล่าเรื่อง 3 จังหวะ */}
              <div className="space-y-2">
                {(result.storySteps || []).map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.12 * idx }}
                    className="rounded-2xl bg-[#FFFDF9] border border-[#EFE7DB] px-3.5 py-2.5 flex items-start gap-2.5 shadow-sm"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#FDECD8] text-[#B86424] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-[11px] font-extrabold text-[#5B4D42]">{item.label}</p>
                      <p className="text-xs text-[#3B312B] leading-relaxed mt-0.5">{item.text}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* ป้ายสรุปรางวัล + ปุ่มเริ่มรอบใหม่ */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <span className="px-2.5 py-1 rounded-full bg-[#FEF5D6] text-[#B07A16] inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    ผู้ชนะ +{result.rewardCoins}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#DCF5F0] text-[#2A9D8F]">
                    ร่วมเล่น +{result.consolationCoins}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={onPrepareNextRound}
                  className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold text-white shadow-md flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60"
                  style={{ background: gradient }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>เตรียมรอบถัดไป</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}