import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

const PerchedFoxMascot = React.memo(function PerchedFoxMascot() {
  const uid = useId().replace(/:/g, '');
  return (
    <motion.div
      initial={{ y: 34, scale: 0.72, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ y: 20, scale: 0.84, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 20, delay: 0.05 }}
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[58px] z-20 w-[136px] h-[76px]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 136 78" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`foxFurBody-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={`foxScarf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
          <linearGradient id={`foxGoldCoin-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
        </defs>

        {/* หางฟูแกว่งด้านขวา */}
        <g className="fox-mascot-tail" style={{ transformOrigin: '94px 58px' }}>
          <path
            d="M92 56 C106 54, 124 42, 126 24 C127 16, 118 14, 111 21 C104 28, 99 42, 88 49 Z"
            fill={`url(#foxFurBody-${uid})`}
            stroke="#FFF7ED"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M113 19 C120 14, 126 16, 126 24 C125 30, 120 33, 114 31 C111 27, 111 22, 113 19 Z"
            fill="#FFFBF5"
          />
        </g>

        {/* หูซ้าย-ขวา */}
        <g className="fox-mascot-ear-left" style={{ transformOrigin: '48px 26px' }}>
          <path d="M40 31 L34 6 L56 21 Z" fill={`url(#foxFurBody-${uid})`} stroke="#FFF7ED" strokeWidth="2" strokeLinejoin="round" />
          <path d="M41 27 L38 12 L51 22 Z" fill="#FED7AA" />
        </g>
        <g className="fox-mascot-ear-right" style={{ transformOrigin: '88px 26px' }}>
          <path d="M96 31 L102 6 L80 21 Z" fill={`url(#foxFurBody-${uid})`} stroke="#FFF7ED" strokeWidth="2" strokeLinejoin="round" />
          <path d="M95 27 L98 12 L85 22 Z" fill="#FED7AA" />
        </g>

        {/* ลำตัวช่วงอกที่โผล่เหนือขอบหน้าต่าง */}
        <path
          d="M44 58 C44 46, 92 46, 92 58 L94 64 L42 64 Z"
          fill={`url(#foxFurBody-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="1.8"
        />

        {/* ผ้าพันคอพ่อค้า + เหรียญทอง */}
        <path
          d="M45 52 Q68 62 91 52 L89 60 Q68 68 47 60 Z"
          fill={`url(#foxScarf-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="1.5"
        />
        <circle cx="68" cy="60.5" r="5" fill={`url(#foxGoldCoin-${uid})`} stroke="#FFFDF9" strokeWidth="1.3" />
        <circle cx="66.8" cy="59" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />

        {/* หัวจิ้งจอกทรงเซรามิกกลมนุ่ม */}
        <path
          d="M36 37 C36 22, 49 16, 68 16 C87 16, 100 22, 100 37 C100 49, 86 58, 68 59 C50 58, 36 49, 36 37 Z"
          fill={`url(#foxFurBody-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="2.2"
        />

        {/* แก้มครีมสว่าง */}
        <path
          d="M37 39 C45 36, 56 41, 68 47 C80 41, 91 36, 99 39 C97 50, 84 57.5, 68 58.2 C52 57.5, 39 50, 37 39 Z"
          fill="#FFFBF5"
        />

        {/* ไฮไลต์เงาเซรามิกบนหน้าผาก */}
        <ellipse cx="56" cy="24" rx="9" ry="3.5" transform="rotate(-14 56 24)" fill="#FFFFFF" fillOpacity="0.34" />

        {/* ตาใสเป็นประกาย */}
        <circle cx="54" cy="36.5" r="4" fill="#3B1A0A" />
        <circle cx="82" cy="36.5" r="4" fill="#3B1A0A" />
        <circle cx="55.4" cy="35" r="1.4" fill="#FFFFFF" />
        <circle cx="83.4" cy="35" r="1.4" fill="#FFFFFF" />
        <circle cx="52.6" cy="38" r="0.7" fill="#FFFFFF" fillOpacity="0.7" />
        <circle cx="80.6" cy="38" r="0.7" fill="#FFFFFF" fillOpacity="0.7" />

        {/* แก้มชมพู */}
        <ellipse cx="45.5" cy="43" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.65" />
        <ellipse cx="90.5" cy="43" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.65" />

        {/* จมูก + รอยยิ้มเจ้าเล่ห์น่ารัก */}
        <ellipse cx="68" cy="43" rx="3.4" ry="2.4" fill="#3B1A0A" />
        <path
          d="M62.5 47.2 Q65.2 50 68 47.2 Q70.8 50 73.5 47.2"
          stroke="#7C2D12"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />

        {/* อุ้งเท้าสองข้างเกาะขอบบนของหน้าต่างแผงลอย */}
        <g>
          <ellipse cx="45" cy="64" rx="9.5" ry="6.5" fill="#FFFBF5" stroke="#9A3412" strokeWidth="1.8" />
          <line x1="42" y1="62" x2="42" y2="67" stroke="#C2410C" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="48" y1="62" x2="48" y2="67" stroke="#C2410C" strokeWidth="1.2" strokeLinecap="round" />

          <ellipse cx="91" cy="64" rx="9.5" ry="6.5" fill="#FFFBF5" stroke="#9A3412" strokeWidth="1.8" />
          <line x1="88" y1="62" x2="88" y2="67" stroke="#C2410C" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="94" y1="62" x2="94" y2="67" stroke="#C2410C" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
    </motion.div>
  );
});

/**
 * แยกตัวนับเวลา + หลอดเวลาออกมาเป็นคอมโพเนนต์ลูกเพื่อไม่ให้หน้าต่างและหีบ 3 กล่อง Re-render รัวๆ บนมือถือ
 */
const FoxMarketCountdown = React.memo(function FoxMarketCountdown({
  marketId,
  remainingMs,
  deadlineAt,
  iAlreadyClaimed
}) {
  const resolveRemMs = () =>
    typeof remainingMs === 'number'
      ? Math.max(0, remainingMs)
      : Math.max(0, (deadlineAt || Date.now() + 4200) - Date.now());

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [totalMs, setTotalMs] = useState(() => Math.max(4200, resolveRemMs()));
  const [localDeadline, setLocalDeadline] = useState(() => Date.now() + resolveRemMs());
  const marketIdRef = useRef(marketId);

  useEffect(() => {
    const now = Date.now();
    const rem =
      typeof remainingMs === 'number'
        ? Math.max(0, remainingMs)
        : Math.max(0, (deadlineAt || now + 4200) - now);
    if (marketIdRef.current !== marketId) {
      marketIdRef.current = marketId;
      setTotalMs(Math.max(4200, rem));
    }
    setLocalDeadline(now + rem);
    setNowMs(now);
  }, [marketId, remainingMs, deadlineAt]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(id);
  }, [marketId]);

  const remainMs = localDeadline ? Math.max(0, localDeadline - nowMs) : 0;
  const remainSec = (remainMs / 1000).toFixed(1);
  const ratio = Math.max(0, Math.min(1, remainMs / totalMs));

  return (
    <>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-left">
          <div>
            <div className="flex items-center gap-1 text-xs sm:text-sm font-black text-[#FEF08A]">
              <span>แผงลอยพ่อค้าจิ้งจอก!</span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold text-[#FDE68A]/90">
              {iAlreadyClaimed
                ? 'คุณคว้ากล่องสำเร็จแล้ว! รอเพื่อนแย่งที่เหลือ...'
                : 'รีบแตะการ์ดที่อยากได้ก่อนโดนแย่ง! (แลกไพ่เดี่ยว 1 ใบ)'}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-black/40 border border-[#FDE047]/70 text-[#FEF08A] text-xs font-black tabular-nums shrink-0">
          {remainSec}s
        </span>
      </div>

      <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden mb-3.5">
        <div
          className="h-full w-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FEF08A] to-[#F97316] transition-transform duration-100 ease-linear"
          style={{ transform: `scaleX(${ratio})`, transformOrigin: 'left center' }}
        />
      </div>
    </>
  );
});

export default function FoxMarketOverlay({
  market = null,
  myPlayerId = null,
  busy = false,
  onClaimChest
}) {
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
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[76] flex items-center justify-center pointer-events-none px-3"
          style={{ isolation: 'isolate', transform: 'translateZ(0)' }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-10 pointer-events-auto w-full max-w-[460px] rounded-[28px] px-4 pt-5 pb-3.5 sm:px-5 sm:pt-5 sm:pb-4 text-center shadow-[0_18px_52px_rgba(32,16,8,0.62)] border-2 border-[#FDE68A]"
            style={{
              background:
                'linear-gradient(155deg, rgba(67, 26, 12, 0.98) 0%, rgba(118, 47, 16, 0.97) 55%, rgba(46, 18, 10, 0.99) 100%)',
              transform: 'translateZ(0)'
            }}
          >
            {/* น้องจิ้งจอกพ่อค้ากระโดดขึ้นมาเกาะขอบบนแผงลอย */}
            <PerchedFoxMascot />

            <FoxMarketCountdown
              marketId={market.id}
              remainingMs={market.remainingMs}
              deadlineAt={market.deadlineAt}
              iAlreadyClaimed={iAlreadyClaimed}
            />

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
                    initial={{ y: 18, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.2, delay: idx * 0.05, ease: 'easeOut' }}
                    whileHover={disabled ? undefined : { y: -6, scale: 1.05 }}
                    whileTap={disabled ? undefined : { scale: 0.94 }}
                    onClick={() => onClaimChest?.(chest.index)}
                    className={`fox-chest-3d relative w-[92px] sm:w-[104px] rounded-[20px] p-2 flex flex-col items-center gap-1.5 border-2 transition-colors ${
                      isMine
                        ? 'border-[#FEF08A] ring-4 ring-[#FDE047]/70 bg-gradient-to-b from-[#F59E0B]/40 to-[#78350F]/85'
                        : isClaimed
                          ? 'border-white/25 bg-black/50 opacity-75'
                          : 'border-[#FDE68A] bg-gradient-to-b from-[#B45309]/90 via-[#78350F]/95 to-[#451A03] hover:shadow-[0_0_24px_rgba(254,240,138,0.85)] cursor-pointer'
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