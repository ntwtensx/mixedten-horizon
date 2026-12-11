import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

export default function FoxMarketOverlay({
  market = null,
  myPlayerId = null,
  busy = false,
  onClaimChest
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [localDeadline, setLocalDeadline] = useState(0);
  const [totalMs, setTotalMs] = useState(4200);

  useEffect(() => {
    if (!market) {
      setLocalDeadline(0);
      return;
    }
    const now = Date.now();
    const rem =
      typeof market.remainingMs === 'number'
        ? market.remainingMs
        : Math.max(0, (market.deadlineAt || now + 4200) - now);
    setLocalDeadline(now + rem);
    setTotalMs(Math.max(4200, rem));
    setNowMs(now);
    const id = setInterval(() => setNowMs(Date.now()), 60);
    return () => clearInterval(id);
  }, [market?.id, market?.remainingMs]);

  const remainMs = localDeadline ? Math.max(0, localDeadline - nowMs) : 0;
  const remainSec = (remainMs / 1000).toFixed(1);
  const pct = Math.max(0, Math.min(100, (remainMs / totalMs) * 100));
  const iAlreadyClaimed = Boolean(
    market && myPlayerId && (market.chests || []).some((c) => c.claimedByPlayerId === myPlayerId)
  );

  return (
    <AnimatePresence>
      {market && (
        <motion.div
          key={market.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[76] flex items-center justify-center pointer-events-none px-3"
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="pointer-events-auto w-full max-w-[460px] rounded-[28px] px-4 py-3.5 sm:px-5 sm:py-4 text-center shadow-[0_18px_60px_rgba(32,16,8,0.62)] border-2 border-[#FDE68A]"
            style={{
              background:
                'linear-gradient(155deg, rgba(67, 26, 12, 0.94) 0%, rgba(120, 48, 16, 0.92) 55%, rgba(46, 18, 10, 0.95) 100%)',
              backdropFilter: 'blur(16px)'
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 text-left">
                <span className="text-2xl sm:text-3xl drop-shadow">🦊</span>
                <div>
                  <div className="flex items-center gap-1 text-xs sm:text-sm font-black text-[#FEF08A]">
                    <span>แผงลอยพ่อค้าจิ้งจอก!</span>
                    <Sparkles className="w-3.5 h-3.5 text-[#FDE047]" />
                  </div>
                  <p className="text-[10px] sm:text-[11px] font-bold text-[#FDE68A]/90">
                    {iAlreadyClaimed
                      ? 'คุณคว้ากล่องสำเร็จแล้ว! รอเพื่อนแย่งที่เหลือ...'
                      : 'รีบแตะการ์ดที่อยากได้ก่อนโดนแย่ง! (แลกไพ่เดี่ยว 1 ใบ)'}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-black/40 border border-[#FDE047]/70 text-[#FEF08A] text-xs font-black tabular-nums">
                {remainSec}s
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden mb-3.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FEF08A] to-[#F97316] transition-[width] duration-75"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-stretch justify-center gap-2.5 sm:gap-3 flex-wrap">
              {(market.chests || []).map((chest, idx) => {
                const card = chest.card;
                const suitMeta = card ? SUIT_META[card.suit] || SUIT_META.hearts : SUIT_META.hearts;
                const isClaimed = Boolean(chest.claimedByPlayerId);
                const isMine = Boolean(myPlayerId && chest.claimedByPlayerId === myPlayerId);
                const disabled = isClaimed || iAlreadyClaimed || busy;

                return (
                  <motion.button
                    key={`fox-chest-${market.id}-${chest.index}`}
                    type="button"
                    disabled={disabled}
                    initial={{ y: 24, scale: 0.72, opacity: 0 }}
                    animate={{ y: 0, scale: isClaimed ? 0.94 : 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 20, delay: idx * 0.06 }}
                    whileHover={disabled ? undefined : { y: -8, scale: 1.07 }}
                    whileTap={disabled ? undefined : { scale: 0.93 }}
                    onClick={() => onClaimChest?.(chest.index)}
                    className={`fox-chest-3d relative w-[92px] sm:w-[104px] rounded-[20px] p-2 flex flex-col items-center gap-1.5 border-2 transition-all ${
                      isMine
                        ? 'border-[#FEF08A] ring-4 ring-[#FDE047]/70 bg-gradient-to-b from-[#F59E0B]/40 to-[#78350F]/80'
                        : isClaimed
                          ? 'border-white/25 bg-black/45 opacity-75'
                          : 'border-[#FDE68A] bg-gradient-to-b from-[#B45309]/85 via-[#78350F]/90 to-[#451A03]/95 hover:shadow-[0_0_26px_rgba(254,240,138,0.85)] cursor-pointer'
                    }`}
                  >
                    {isClaimed && (
                      <span
                        aria-hidden="true"
                        className="fox-chest-burst pointer-events-none absolute -inset-3 rounded-[24px]"
                      />
                    )}

                    {card && (
                      <div
                        className="w-full h-[84px] sm:h-[94px] rounded-[13px] border-2 p-1.5 flex flex-col justify-between shadow-lg relative overflow-hidden"
                        style={{
                          background: suitMeta.cardBg,
                          borderColor: suitMeta.borderColor
                        }}
                      >
                        <div className="flex items-center justify-between leading-none">
                          <span className="text-base sm:text-lg font-black" style={{ color: suitMeta.color }}>
                            {card.rank}
                          </span>
                          <BerryIcon suit={card.suit} size={13} />
                        </div>
                        <div className="flex flex-col items-center justify-center my-auto">
                          <BerryIcon suit={card.suit} size={30} className="drop-shadow-sm" />
                          <span className="text-[8px] font-extrabold leading-none mt-0.5" style={{ color: suitMeta.darkColor }}>
                            {suitMeta.name}
                          </span>
                        </div>
                      </div>
                    )}

                    {isClaimed ? (
                      <div className="w-full px-1.5 py-0.5 rounded-full bg-black/60 border border-[#FEF08A]/70 text-[9px] font-black text-[#FEF08A] truncate">
                        {chest.claimedByAvatar} {isMine ? 'ของคุณ!' : chest.claimedByName}
                      </div>
                    ) : (
                      <div className="w-full px-2 py-0.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] border border-[#FEF08A] text-[9.5px] font-black text-white shadow">
                        คว้าใบนี้!
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
