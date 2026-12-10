import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Sparkles, Clock, X } from 'lucide-react';
import AvatarBadge from '../utils/AvatarBadge';
import BerryIcon from '../utils/BerryIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META, getNeededRankLabel, isGoldenWildCard } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';

function PeekedBerryCard({ card, index }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  const isWild = isGoldenWildCard(card);
  const needRank = getNeededRankLabel(card.rank);

  return (
    <motion.div
      initial={{ opacity: 0, rotateY: 85, scale: 0.8, y: 12 }}
      animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 22,
        delay: 0.08 + index * 0.12
      }}
      className="relative w-[84px] h-[122px] sm:w-[98px] sm:h-[142px] rounded-[16px] p-2 flex flex-col justify-between shadow-xl border-2 select-none"
      style={{
        background: suit.cardBg,
        borderColor: isWild ? '#FFE45E' : suit.borderColor,
        boxShadow: `0 0 22px ${suit.sparkColor}66, 0 10px 22px rgba(8, 4, 24, 0.38)`
      }}
    >
      <div
        className="absolute inset-1 rounded-[12px] border pointer-events-none opacity-65"
        style={{ borderColor: suit.borderColor }}
      />

      <div className="relative z-10 flex items-center justify-between leading-none">
        <span className="text-base sm:text-lg font-black" style={{ color: suit.color }}>
          {isWild ? '★' : card.rank}
        </span>
        <BerryIcon suit={card.suit} size={17} />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center my-auto gap-1">
        <div
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border border-white shadow-inner"
          style={{ background: suit.softBg }}
        >
          <BerryIcon suit={card.suit} size={26} />
        </div>
        <span
          className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-white/90 shadow-sm whitespace-nowrap"
          style={{ color: suit.darkColor }}
        >
          {isWild ? '✨ Wild' : `คู่ ${needRank}`}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between leading-none">
        <span className="text-[9px] font-bold opacity-80" style={{ color: suit.darkColor }}>
          {suit.shortName}
        </span>
        <span className="text-[11px] font-black" style={{ color: suit.color }}>
          {isWild ? 'WILD' : card.rank}
        </span>
      </div>
    </motion.div>
  );
}

export default function AstralPeekOverlay({
  peekSession,
  busy = false,
  onSelectTarget,
  onClose
}) {
  const [msLeft, setMsLeft] = useState(5000);

  useEffect(() => {
    if (!peekSession || peekSession.stage !== 'peeking' || !peekSession.expiresAt) {
      return undefined;
    }

    const tick = () => {
      const rem = Math.max(0, peekSession.expiresAt - Date.now());
      setMsLeft(rem);
      if (rem <= 0) {
        onClose?.();
      }
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [peekSession, onClose]);

  const secLeft = Math.max(0, Math.ceil(msLeft / 1000));
  const pctLeft = Math.max(0, Math.min(100, (msLeft / 5000) * 100));

  return (
    <div className="fixed inset-x-0 bottom-[132px] sm:bottom-[158px] z-[58] px-3 flex justify-center pointer-events-none">
      <AnimatePresence mode="wait">
        {peekSession && peekSession.stage === 'choosing_target' && (
          <motion.div
            key={`peek-choose-${peekSession.id}`}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="pointer-events-auto w-full max-w-[420px] rounded-[24px] liquid-glass-dark px-3.5 py-2.5 text-white border-[#7DD3FC]/55"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#7C3AED] flex items-center justify-center shadow border border-white/40 shrink-0">
                  <RuneIcon type="astral_peek" size={20} className="animate-pulse" />
                </div>
                <div className="text-left min-w-0">
                  <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#E0F2FE]">
                    <span>เนตรคริสตัลส่องมือ</span>
                    <Sparkles className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />
                  </div>
                  <p className="text-[10.5px] text-white/85 font-semibold truncate">
                    แตะไอคอน <span className="text-[#7DD3FC] font-extrabold">ส่องมือ</span> บนหัวเพื่อนบนโต๊ะ หรือกดเลือกด้านล่าง
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  onClose?.();
                }}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white/85 shrink-0"
                title="ปิด"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* ปุ่มลัดเผื่อหน้าจอมือถือเล็ก (ยังแตะไอคอนบนหัวผู้เล่นบนโต๊ะได้โดยตรง) */}
            {(peekSession.targets || []).length > 0 && (
              <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                {peekSession.targets.map((t) => (
                  <button
                    key={t.playerId}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      playCeramicTap();
                      onSelectTarget?.(t.seatIndex);
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-[#7DD3FC]/50 text-[11px] font-bold text-[#E0F2FE] inline-flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50"
                  >
                    <Eye className="w-3 h-3 text-[#7DD3FC]" />
                    <span className="max-w-[90px] truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {peekSession && peekSession.stage === 'peeking' && (
          <motion.div
            key={`peek-reveal-${peekSession.id}`}
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="pointer-events-auto w-full max-w-[360px] rounded-[24px] liquid-glass-dark px-3.5 py-3 text-white border-[#7DD3FC]/60 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AvatarBadge
                  avatar={peekSession.targetAvatar}
                  avatarImage={peekSession.targetAvatarImage}
                  theme={peekSession.targetTheme}
                  className="w-7 h-7 rounded-xl text-sm shrink-0"
                />
                <div className="text-left min-w-0">
                  <p className="text-xs font-extrabold text-[#E0F2FE] truncate">
                    การ์ดในมือ {peekSession.targetName}
                  </p>
                  <p className="text-[9.5px] text-[#BAE6FD]/85 font-semibold">
                    เนตรคริสตัล (เห็นเฉพาะคุณ)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/25 border border-[#7DD3FC]/50 text-[#E0F2FE] text-[11px] font-black inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {secLeft}s
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    onClose?.();
                  }}
                  className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white/85"
                  aria-label="ปิดหน้าต่างส่องการ์ด"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3.5 py-0.5">
              {(peekSession.cards || []).map((c, i) => (
                <PeekedBerryCard key={c.id || i} card={c} index={i} />
              ))}
            </div>

            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${pctLeft}%`,
                  background: 'linear-gradient(90deg, #38BDF8, #A855F7, #E879F9)'
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
