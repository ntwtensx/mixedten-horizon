import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';

const PerchedFoxMascot = React.memo(function PerchedFoxMascot({ compact = false }) {
  const uid = useId().replace(/:/g, '');
  return (
    <motion.div
      initial={{ y: 30, scale: 0.75, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ y: 18, scale: 0.85, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 20, delay: 0.04 }}
      className={
        compact
          ? 'pointer-events-none w-[112px] h-[64px] mx-auto'
          : 'pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[54px] z-20 w-[126px] h-[72px]'
      }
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

        <g className="fox-mascot-ear-left" style={{ transformOrigin: '48px 26px' }}>
          <path d="M40 31 L34 6 L56 21 Z" fill={`url(#foxFurBody-${uid})`} stroke="#FFF7ED" strokeWidth="2" strokeLinejoin="round" />
          <path d="M41 27 L38 12 L51 22 Z" fill="#FED7AA" />
        </g>
        <g className="fox-mascot-ear-right" style={{ transformOrigin: '88px 26px' }}>
          <path d="M96 31 L102 6 L80 21 Z" fill={`url(#foxFurBody-${uid})`} stroke="#FFF7ED" strokeWidth="2" strokeLinejoin="round" />
          <path d="M95 27 L98 12 L85 22 Z" fill="#FED7AA" />
        </g>

        <path
          d="M44 58 C44 46, 92 46, 92 58 L94 64 L42 64 Z"
          fill={`url(#foxFurBody-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="1.8"
        />
        <path
          d="M45 52 Q68 62 91 52 L89 60 Q68 68 47 60 Z"
          fill={`url(#foxScarf-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="1.5"
        />
        <circle cx="68" cy="60.5" r="5" fill={`url(#foxGoldCoin-${uid})`} stroke="#FFFDF9" strokeWidth="1.3" />
        <circle cx="66.8" cy="59" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />

        <path
          d="M36 37 C36 22, 49 16, 68 16 C87 16, 100 22, 100 37 C100 49, 86 58, 68 59 C50 58, 36 49, 36 37 Z"
          fill={`url(#foxFurBody-${uid})`}
          stroke="#FFF7ED"
          strokeWidth="2.2"
        />
        <path
          d="M37 39 C45 36, 56 41, 68 47 C80 41, 91 36, 99 39 C97 50, 84 57.5, 68 58.2 C52 57.5, 39 50, 37 39 Z"
          fill="#FFFBF5"
        />
        <ellipse cx="56" cy="24" rx="9" ry="3.5" transform="rotate(-14 56 24)" fill="#FFFFFF" fillOpacity="0.34" />
        <circle cx="54" cy="36.5" r="4" fill="#3B1A0A" />
        <circle cx="82" cy="36.5" r="4" fill="#3B1A0A" />
        <circle cx="55.4" cy="35" r="1.4" fill="#FFFFFF" />
        <circle cx="83.4" cy="35" r="1.4" fill="#FFFFFF" />
        <circle cx="52.6" cy="38" r="0.7" fill="#FFFFFF" fillOpacity="0.7" />
        <circle cx="80.6" cy="38" r="0.7" fill="#FFFFFF" fillOpacity="0.7" />
        <ellipse cx="45.5" cy="43" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.65" />
        <ellipse cx="90.5" cy="43" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.65" />
        <ellipse cx="68" cy="43" rx="3.4" ry="2.4" fill="#3B1A0A" />
        <path
          d="M62.5 47.2 Q65.2 50 68 47.2 Q70.8 50 73.5 47.2"
          stroke="#7C2D12"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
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

export default function FoxMarketOverlay({
  market = null,
  myPlayerId = null,
  tradeCard = null,
  onCountdownTick = null,
  busy = false,
  onClaimChest
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timelineRef = useRef({
    marketId: null,
    introEndAt: 0,
    revealAt: 0,
    deadlineAt: 0,
    pickDurationMs: 4500
  });
  const lastTickDigitRef = useRef(null);

  useEffect(() => {
    if (!market?.id) {
      timelineRef.current.marketId = null;
      lastTickDigitRef.current = null;
      return;
    }

    const now = Date.now();
    const introRem =
      typeof market.introRemainingMs === 'number'
        ? Math.max(0, market.introRemainingMs)
        : market.revealed
          ? 0
          : 1500;
    const revealRem =
      typeof market.revealRemainingMs === 'number'
        ? Math.max(0, market.revealRemainingMs)
        : market.revealed
          ? 0
          : introRem + 3000;
    const totalRem =
      typeof market.remainingMs === 'number'
        ? Math.max(0, market.remainingMs)
        : Math.max(0, (market.deadlineAt || now + 4500) - now);
    const pickDur = Math.max(3000, Number(market.pickDurationMs) || 4500);

    if (timelineRef.current.marketId !== market.id) {
      timelineRef.current = {
        marketId: market.id,
        introEndAt: now + introRem,
        revealAt: now + revealRem,
        deadlineAt: now + totalRem,
        pickDurationMs: pickDur
      };
      lastTickDigitRef.current = null;
    } else {
      timelineRef.current.deadlineAt = now + totalRem;
      if (market.revealed) {
        timelineRef.current.introEndAt = Math.min(timelineRef.current.introEndAt, now);
        timelineRef.current.revealAt = Math.min(timelineRef.current.revealAt, now);
      }
    }
    setNowMs(now);
  }, [
    market?.id,
    market?.revealed,
    market?.introRemainingMs,
    market?.revealRemainingMs,
    market?.remainingMs,
    market?.deadlineAt,
    market?.pickDurationMs
  ]);

  useEffect(() => {
    if (!market?.id) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 65);
    return () => clearInterval(id);
  }, [market?.id]);

  const tl = timelineRef.current;
  const hasMarket = Boolean(market?.id && tl.marketId === market.id);
  const isRevealed = Boolean(market?.revealed || (hasMarket && nowMs >= tl.revealAt));
  const phase = !hasMarket
    ? 'idle'
    : !isRevealed && nowMs < tl.introEndAt
      ? 'intro'
      : !isRevealed
        ? 'countdown'
        : 'open';

  const countdownRemMs = hasMarket ? Math.max(0, tl.revealAt - nowMs) : 0;
  const countdownDigit =
    phase === 'countdown' ? Math.max(1, Math.min(3, Math.ceil(countdownRemMs / 1000))) : null;

  useEffect(() => {
    if (phase === 'countdown' && countdownDigit && lastTickDigitRef.current !== countdownDigit) {
      lastTickDigitRef.current = countdownDigit;
      onCountdownTick?.();
    }
  }, [phase, countdownDigit, onCountdownTick]);

  const iAlreadyClaimed = Boolean(
    market && myPlayerId && (market.chests || []).some((c) => c.claimedByPlayerId === myPlayerId)
  );
  const tradeSuitMeta = tradeCard ? SUIT_META[tradeCard.suit] || SUIT_META.hearts : null;

  const pickRemainMs = hasMarket ? Math.max(0, tl.deadlineAt - nowMs) : 0;
  const pickRemainSec = (pickRemainMs / 1000).toFixed(1);
  const pickRatio =
    phase === 'open'
      ? Math.max(0, Math.min(1, pickRemainMs / Math.max(1, tl.pickDurationMs)))
      : 1;

  return (
    <AnimatePresence>
      {market && (
        <React.Fragment key={market.id}>
          {/* ฉากหลังมืดลงนุ่มๆ วางใต้ถาดมือ (z-40) เพื่อให้การ์ดในมือที่ไฮไลท์ไว้ยังสว่างเด่นชัดเจน */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[38] pointer-events-none bg-[#1B0D06]/52"
          />

          <div
            className="fixed inset-0 z-[76] flex items-center justify-center pointer-events-none px-3 pb-[132px] sm:pb-[168px]"
            style={{ isolation: 'isolate', transform: 'translateZ(0)' }}
          >
            <AnimatePresence mode="wait">
              {phase === 'intro' ? (
                /* เฟส 1 (1.5 วิ): โชว์การ์ดพิเศษพ่อค้าจิ้งจอกกลางจอก่อนเปิดหน้าต่าง */
                <motion.div
                  key={`fox-special-card-${market.id}`}
                  initial={{ opacity: 0, scale: 0.72, y: 26, rotate: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                  exit={{ opacity: 0, scale: 1.08, y: -14 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className="pointer-events-none relative w-[204px] sm:w-[232px] rounded-[26px] p-3.5 sm:p-4 text-center border-2 border-[#FEF08A] shadow-[0_22px_56px_rgba(20,9,3,0.72)] overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(146, 55, 16, 0.98) 0%, rgba(194, 77, 18, 0.96) 44%, rgba(69, 26, 3, 0.99) 100%)'
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-[20px] border border-[#FDE68A]/55"
                  />
                  <div className="relative z-10 flex flex-col items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/35 border border-[#FDE68A]/70 text-[9.5px] font-black tracking-wider text-[#FEF08A]">
                      ✨ การ์ดพิเศษตลาดลับ ✨
                    </span>
                    <div className="my-1">
                      <PerchedFoxMascot compact />
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-[#FFFBEB] tracking-tight drop-shadow">
                      พ่อค้าจิ้งจอก
                    </h3>
                    <p className="text-[10.5px] sm:text-xs font-bold text-[#FDE68A] leading-snug">
                      เตรียมเปิดแผง 2×2 ในอีกอึดใจ!
                    </p>
                    {tradeCard && tradeSuitMeta && (
                      <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#451A03]/85 border border-[#FDE047]/80 text-[10px] font-black text-[#FEF08A]">
                        <span>ใบที่จะใช้แลก:</span>
                        <span className="text-white">{tradeCard.rank}</span>
                        <BerryIcon suit={tradeCard.suit} size={12} />
                      </div>
                    )}
                    <div className="w-full h-1 rounded-full bg-black/35 overflow-hidden mt-1.5">
                      <motion.div
                        initial={{ scaleX: 1 }}
                        animate={{ scaleX: 0 }}
                        transition={{ duration: 1.45, ease: 'linear' }}
                        style={{ transformOrigin: 'left center' }}
                        className="h-full w-full bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#F97316]"
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* เฟส 2 (นับ 3-2-1) & เฟส 3 (เปิดแผงกริด 2×2 แย่งการ์ด) */
                <motion.div
                  key={`fox-market-window-${market.id}`}
                  initial={{ opacity: 0, y: 24, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="relative mt-8 pointer-events-auto w-full max-w-[340px] sm:max-w-[388px] rounded-[26px] px-3.5 pt-4 pb-3 sm:px-4 sm:pt-5 sm:pb-4 text-center shadow-[0_18px_52px_rgba(32,16,8,0.68)] border-2 border-[#FDE68A]"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(67, 26, 12, 0.98) 0%, rgba(118, 47, 16, 0.97) 55%, rgba(46, 18, 10, 0.99) 100%)',
                    transform: 'translateZ(0)'
                  }}
                >
                  <PerchedFoxMascot />

                  {/* หัวหน้าต่าง + แท็กใบแลก + นาฬิกา */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-[#FEF08A]">
                          แผงลอยพ่อค้าจิ้งจอก
                        </span>
                        {tradeCard && tradeSuitMeta && !iAlreadyClaimed && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#451A03]/90 border border-[#FDE047]/80 text-[9.5px] font-black text-[#FEF08A]">
                            <span>แลก</span>
                            <span className="text-white">{tradeCard.rank}</span>
                            <BerryIcon suit={tradeCard.suit} size={11} />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] sm:text-[11px] font-bold text-[#FDE68A]/90 truncate">
                        {phase === 'countdown'
                          ? `เตรียมมือให้พร้อม! กำลังเปิดไพ่ใน ${countdownDigit}...`
                          : iAlreadyClaimed
                            ? 'คว้าการ์ดสำเร็จแล้ว! รอเพื่อนแย่งที่เหลือ...'
                            : 'รีบแตะการ์ด 2×2 ที่อยากได้ก่อนโดนแย่ง!'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-black/45 border border-[#FDE047]/75 text-[#FEF08A] text-xs font-black tabular-nums shrink-0">
                      {phase === 'countdown' ? `${countdownDigit}` : `${pickRemainSec}s`}
                    </span>
                  </div>

                  {/* หลอดเวลา (เต็มนิ่งตอนนับ 3-2-1 และลด smooth ตอนเปิดแผง) */}
                  <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden mb-3">
                    <div
                      className="h-full w-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FEF08A] to-[#F97316] transition-transform duration-75 ease-linear"
                      style={{ transform: `scaleX(${pickRatio})`, transformOrigin: 'left center' }}
                    />
                  </div>

                  {/* กริด 2×2 (4 ช่อง) พร้อม Overlay นับถอยหลัง 3 → 2 → 1 */}
                  <div className="relative">
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      {(market.chests || []).map((chest, idx) => {
                        const card = phase === 'open' ? chest.card : null;
                        const suitMeta = card ? SUIT_META[card.suit] || SUIT_META.hearts : SUIT_META.hearts;
                        const isClaimed = Boolean(chest.claimedByPlayerId);
                        const isMine = Boolean(myPlayerId && chest.claimedByPlayerId === myPlayerId);
                        const disabled = phase !== 'open' || !card || isClaimed || iAlreadyClaimed || busy;

                        return (
                          <motion.button
                            key={`fox-chest-${market.id}-${chest.index}`}
                            type="button"
                            disabled={disabled}
                            whileHover={disabled ? undefined : { y: -3, scale: 1.03 }}
                            whileTap={disabled ? undefined : { scale: 0.95 }}
                            onClick={() => onClaimChest?.(chest.index)}
                            className={`fox-chest-3d relative w-full rounded-[18px] p-2 flex flex-col items-center gap-1.5 border-2 transition-colors ${
                              isMine
                                ? 'border-[#FEF08A] ring-4 ring-[#FDE047]/70 bg-gradient-to-b from-[#F59E0B]/40 to-[#78350F]/85'
                                : isClaimed
                                  ? 'border-white/25 bg-black/50 opacity-75'
                                  : phase === 'open'
                                    ? 'border-[#FDE68A] bg-gradient-to-b from-[#B45309]/90 via-[#78350F]/95 to-[#451A03] hover:shadow-[0_0_20px_rgba(254,240,138,0.82)] cursor-pointer'
                                    : 'border-[#F59E0B]/60 bg-gradient-to-b from-[#78350F]/85 to-[#451A03]/95 cursor-default'
                            }`}
                          >
                            {isClaimed && (
                              <span
                                aria-hidden="true"
                                className="fox-chest-burst pointer-events-none absolute -inset-2 rounded-[22px]"
                              />
                            )}

                            {card ? (
                              <motion.div
                                key={`open-card-${chest.index}-${card.id}`}
                                initial={{ rotateY: 90, opacity: 0.45, scale: 0.92 }}
                                animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                                transition={{ duration: 0.24, delay: idx * 0.04, ease: 'easeOut' }}
                                className="w-full h-[76px] sm:h-[88px] rounded-[12px] border-2 p-1.5 flex flex-col justify-between shadow-lg relative overflow-hidden"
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
                                  <BerryIcon suit={card.suit} size={28} className="shrink-0" />
                                  <span
                                    className="text-[8px] font-extrabold leading-[1.3] mt-0.5 whitespace-nowrap"
                                    style={{ color: suitMeta.darkColor }}
                                  >
                                    {suitMeta.name}
                                  </span>
                                </div>
                              </motion.div>
                            ) : (
                              /* หลังการ์ดปิดลับระหว่างนับถอยหลัง 3 → 2 → 1 */
                              <div
                                className="w-full h-[76px] sm:h-[88px] rounded-[12px] border-2 border-[#FDE68A]/70 p-1.5 flex flex-col items-center justify-center gap-1 relative overflow-hidden"
                                style={{
                                  background:
                                    'linear-gradient(145deg, rgba(180, 83, 9, 0.72) 0%, rgba(120, 53, 15, 0.9) 55%, rgba(69, 26, 3, 0.96) 100%)'
                                }}
                              >
                                <div className="absolute inset-1 rounded-[9px] border border-dashed border-[#FDE68A]/45 pointer-events-none" />
                                <span className="text-xl sm:text-2xl font-black text-[#FEF08A]">?</span>
                                <span className="text-[8.5px] font-extrabold text-[#FDE68A]/85">
                                  ช่อง #{chest.index + 1}
                                </span>
                              </div>
                            )}

                            {isClaimed ? (
                              <div className="w-full px-1.5 py-0.5 rounded-full bg-black/60 border border-[#FEF08A]/70 text-[9px] font-black text-[#FEF08A] truncate">
                                {chest.claimedByAvatar} {isMine ? 'ของคุณ!' : chest.claimedByName}
                              </div>
                            ) : phase === 'open' ? (
                              <div className="w-full px-2 py-0.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] border border-[#FEF08A] text-[9.5px] font-black text-white shadow">
                                คว้าใบนี้!
                              </div>
                            ) : (
                              <div className="w-full px-2 py-0.5 rounded-full bg-black/35 border border-[#FDE68A]/40 text-[9px] font-black text-[#FDE68A]/85">
                                รอเปิด...
                              </div>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* ตัวเลขนับถอยหลัง 3 → 2 → 1 กลางกริด 2×2 */}
                    <AnimatePresence mode="wait">
                      {phase === 'countdown' && countdownDigit && (
                        <motion.div
                          key={`fox-cd-${countdownDigit}`}
                          initial={{ opacity: 0, scale: 1.55 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.7 }}
                          transition={{ duration: 0.24, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center"
                        >
                          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#451A03]/92 border-4 border-[#FEF08A] shadow-[0_0_32px_rgba(251,191,36,0.92)] flex items-center justify-center">
                            <span className="text-5xl sm:text-6xl font-black text-[#FEF08A] leading-none tabular-nums">
                              {countdownDigit}
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </React.Fragment>
      )}
    </AnimatePresence>
  );
}