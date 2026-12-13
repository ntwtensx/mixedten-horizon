import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Eye, Repeat, Gift, X } from 'lucide-react';
import FairyIcon from '../utils/FairyIcon';
import BerryIcon from '../utils/BerryIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import { SUIT_META, isBlackCatCard } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';

const BLESSING_BADGES = {
  hearts: { icon: Gift, text: 'แถมรูนอักขระฟรี 1 ชิ้นทันที' },
  clubs: { icon: Eye, text: 'ใบที่เหลือวางบนสุดกองจั่ว (รู้คนเดียว)' },
  diamonds: { icon: Repeat, text: 'เลือก 1 ใบ หรือแลกคู่หยิบ 2 คืน 1' },
  spades: { icon: Shield, text: 'การ์ดที่เลือกติดเกราะม่านเงา 1 รอบ' }
};

const FAIRY_GLASS_THEMES = {
  hearts: {
    glassBg:
      'linear-gradient(145deg, rgba(255, 241, 244, 0.68) 0%, rgba(254, 205, 211, 0.44) 55%, rgba(255, 250, 251, 0.62) 100%)',
    border: 'rgba(255, 255, 255, 0.85)',
    glow: '0 12px 34px rgba(244, 63, 94, 0.24), inset 0 1px 1.5px rgba(255, 255, 255, 0.92)'
  },
  clubs: {
    glassBg:
      'linear-gradient(145deg, rgba(240, 249, 255, 0.68) 0%, rgba(186, 230, 253, 0.44) 55%, rgba(248, 252, 255, 0.64) 100%)',
    border: 'rgba(255, 255, 255, 0.86)',
    glow: '0 12px 34px rgba(14, 165, 233, 0.24), inset 0 1px 1.5px rgba(255, 255, 255, 0.92)'
  },
  diamonds: {
    glassBg:
      'linear-gradient(145deg, rgba(253, 242, 248, 0.68) 0%, rgba(251, 207, 232, 0.44) 55%, rgba(255, 249, 252, 0.64) 100%)',
    border: 'rgba(255, 255, 255, 0.85)',
    glow: '0 12px 34px rgba(236, 72, 153, 0.24), inset 0 1px 1.5px rgba(255, 255, 255, 0.92)'
  },
  spades: {
    glassBg:
      'linear-gradient(145deg, rgba(245, 243, 255, 0.68) 0%, rgba(221, 214, 254, 0.44) 55%, rgba(250, 248, 255, 0.64) 100%)',
    border: 'rgba(255, 255, 255, 0.85)',
    glow: '0 12px 34px rgba(139, 92, 246, 0.24), inset 0 1px 1.5px rgba(255, 255, 255, 0.92)'
  }
};

function isSpecialOrWildCard(card) {
  return Boolean(
    !card ||
      isBlackCatCard(card) ||
      card.type === 'golden_wild' ||
      card.rank === 'WILD' ||
      card.suit === 'golden'
  );
}

function FairyChoiceCard({ card, accentColor, disabled, onClick }) {
  const isCat = isBlackCatCard(card);
  const suitMeta = SUIT_META[card?.suit] || SUIT_META.hearts;
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -6, scale: 1.05 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      onClick={onClick}
      className="group relative w-[86px] h-[120px] sm:w-[98px] sm:h-[136px] rounded-[18px] border-2 shadow-lg flex flex-col items-center justify-between p-2 transition-shadow disabled:opacity-60 cursor-pointer"
      style={{
        background: suitMeta.cardBg,
        borderColor: suitMeta.borderColor,
        color: suitMeta.color,
        boxShadow: `0 8px 20px ${accentColor}30`
      }}
    >
      <div className="w-full flex items-center justify-between leading-none">
        <span className="text-base sm:text-lg font-black">
          {isCat ? 'CAT' : card?.rank === 'WILD' ? '★' : card?.rank}
        </span>
        {isCat ? <span className="text-[11px]">🐾</span> : <BerryIcon suit={card?.suit} size={15} />}
      </div>

      <div className="flex flex-col items-center gap-0.5">
        {isCat ? (
          <BlackCatIcon size={38} className="drop-shadow-[0_0_8px_rgba(253,224,71,0.6)]" />
        ) : (
          <BerryIcon suit={card?.suit} size={34} className="sm:w-10 sm:h-10 drop-shadow-sm" />
        )}
        <span className="text-[9px] font-extrabold opacity-85 leading-none">
          {suitMeta.name}
        </span>
      </div>

      <span
        className="w-full py-0.5 rounded-full text-white text-[9.5px] sm:text-[10.5px] font-extrabold shadow-sm"
        style={{ backgroundColor: accentColor }}
      >
        เลือกใบนี้
      </span>
    </motion.button>
  );
}

export default function BerryFairyPickModal({
  pickState = null,
  foresightInfo = null,
  submitting = false,
  onResolve,
  onDismissForesight
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [localDeadline, setLocalDeadline] = useState(0);
  const [totalWindowMs, setTotalWindowMs] = useState(5000);
  const [twinMode, setTwinMode] = useState(false);

  // รีเซ็ตโหมดแลกคู่เฉพาะตอนเป็นรอบใหม่ (id เปลี่ยน) ไม่ให้หลุดตอน snapshot อัปเดต
  useEffect(() => {
    setTwinMode(false);
  }, [pickState?.id]);

  useEffect(() => {
    if (!pickState) {
      setLocalDeadline(0);
      return;
    }
    const now = Date.now();
    const rem =
      typeof pickState.remainingMs === 'number'
        ? pickState.remainingMs
        : Math.max(0, (pickState.deadlineAt || now + 5000) - now);
    setLocalDeadline(now + rem);
    setTotalWindowMs(Math.max(5000, rem));
    setNowMs(now);
    const id = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(id);
  }, [pickState?.id, pickState?.remainingMs, pickState?.deadlineAt]);

  const remainMs = localDeadline ? Math.max(0, localDeadline - nowMs) : 0;
  const remainSec = (remainMs / 1000).toFixed(1);
  const progressPct = Math.max(0, Math.min(100, (remainMs / totalWindowMs) * 100));

  const suit = pickState?.suit || 'hearts';
  const colorA = pickState?.colorA || '#EC4899';
  const colorB = pickState?.colorB || '#F9A8D4';
  const glassTheme = FAIRY_GLASS_THEMES[suit] || FAIRY_GLASS_THEMES.hearts;
  const badge = BLESSING_BADGES[suit] || BLESSING_BADGES.hearts;
  const BadgeIcon = badge.icon;

  const exchangeableHand = (pickState?.handCards || []).filter((c) => !isSpecialOrWildCard(c));

  const foresightCard = foresightInfo?.foresightTopCard || null;
  const foresightSuitMeta = foresightCard
    ? SUIT_META[foresightCard.suit] || SUIT_META.clubs
    : SUIT_META.clubs;

  return (
    <>
      {/* หน้าต่างลับเลือกพรนางฟ้าแบบ Liquid Glass ย่อกะทัดรัด วางต่ำ ไม่มีฉากมืดบังนางฟ้า */}
      <div className="fixed inset-x-0 bottom-[calc(114px+env(safe-area-inset-bottom,0px))] sm:bottom-[146px] z-[72] px-3 flex justify-center pointer-events-none">
        <AnimatePresence>
          {pickState && (
            <motion.div
              key={pickState.id}
              initial={{ opacity: 0, y: 22, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 330, damping: 25 }}
              className="fairy-pick-glass pointer-events-auto w-full max-w-[348px] sm:max-w-[384px] rounded-[24px] px-3.5 py-2.5 sm:px-4 sm:py-3 text-center text-[#2F241F] space-y-2"
              style={{
                background: glassTheme.glassBg,
                border: `1.5px solid ${glassTheme.border}`,
                boxShadow: glassTheme.glow
              }}
            >
              {/* หัวข้อกะทัดรัด + นับเวลาถอยหลัง */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-left min-w-0">
                  <FairyIcon suit={suit} size={30} className="shrink-0 drop-shadow" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-xs sm:text-sm font-black leading-tight">
                      <span className="truncate">{pickState.fairyName}</span>
                    </div>
                    <p
                      className="text-[10px] font-extrabold leading-tight truncate flex items-center gap-1"
                      style={{ color: colorA }}
                    >
                      <BadgeIcon className="w-3 h-3 shrink-0" />
                      <span className="truncate">{badge.text}</span>
                    </p>
                  </div>
                </div>

                <div
                  className="px-2 py-0.5 rounded-full text-[11px] font-black tabular-nums border shrink-0 bg-white/70"
                  style={{
                    color: remainMs < 2500 ? '#DC2626' : colorA,
                    borderColor: remainMs < 2500 ? '#FCA5A5' : 'rgba(255,255,255,0.85)'
                  }}
                >
                  {remainSec}s
                </div>
              </div>

              {/* แถบเวลาถอยหลังบางเฉียบ */}
              <div className="w-full h-1 rounded-full bg-white/50 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-100 ease-linear"
                  style={{
                    width: `${progressPct}%`,
                    background: `linear-gradient(90deg, ${colorA}, ${colorB})`
                  }}
                />
              </div>

              {/* โหมดปกติ: เลือก 1 จาก 2 ใบ */}
              {!twinMode ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-3.5 py-0.5">
                    {(pickState.options || []).map((card, idx) => (
                      <FairyChoiceCard
                        key={card.id || idx}
                        card={card}
                        accentColor={colorA}
                        disabled={submitting}
                        onClick={() => {
                          playCeramicTap();
                          onResolve?.({ choiceIndex: idx });
                        }}
                      />
                    ))}
                  </div>

                  {pickState.canTwinExchange && exchangeableHand.length > 0 && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        playCeramicTap();
                        setTwinMode(true);
                      }}
                      className="w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-extrabold flex items-center justify-center gap-1.5 bg-white/65 hover:bg-white/85 transition-transform active:scale-[0.98] disabled:opacity-50"
                      style={{
                        borderColor: `${colorA}88`,
                        color: colorA
                      }}
                    >
                      <Repeat className="w-3 h-3 shrink-0" />
                      <span>แลกคู่: หยิบ 2 ใบ แล้วคืนการ์ดในมือ 1 ใบ</span>
                    </button>
                  )}
                </div>
              ) : (
                /* โหมดพิเศษนางฟ้าราสป์เบอร์รี: หยิบทั้ง 2 ใบแล้วเลือกการ์ดในมือคืน 1 ใบ */
                <div className="space-y-2">
                  <div className="rounded-2xl bg-white/55 border border-white/80 p-2 space-y-1.5">
                    <p className="text-[11px] font-extrabold text-[#9D174D]">
                      เลือกการ์ดในมือ 1 ใบเพื่อส่งคืนกองจั่ว (รับ 2 ใบเข้ามือ):
                    </p>

                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      {exchangeableHand.map((hCard) => {
                        const hm = SUIT_META[hCard.suit] || SUIT_META.hearts;
                        return (
                          <motion.button
                            key={hCard.id}
                            type="button"
                            disabled={submitting}
                            whileHover={{ y: -3, scale: 1.05 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => {
                              playCeramicTap();
                              onResolve?.({ exchangeHandCardId: hCard.id });
                            }}
                            className="w-11 h-14 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none cursor-pointer"
                            style={{
                              background: hm.cardBg,
                              borderColor: hm.borderColor,
                              color: hm.color
                            }}
                          >
                            <span className="text-[11px] font-black">{hCard.rank}</span>
                            <BerryIcon suit={hCard.suit} size={15} />
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      playCeramicTap();
                      setTwinMode(false);
                    }}
                    className="text-[10.5px] font-bold text-[#6E5C50] underline underline-offset-2"
                  >
                    กลับไปเลือกการ์ด 1 ใบตามปกติ
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ป้ายนิมิตลับของนางฟ้าบลูเบอร์รีแบบ Liquid Glass */}
      <div className="fixed inset-x-0 top-[118px] sm:top-[64px] z-[52] px-3 flex justify-center pointer-events-none">
        <AnimatePresence>
          {foresightCard && !pickState && (
            <motion.div
              key={`foresight-${foresightInfo.id}`}
              initial={{ opacity: 0, y: -14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.94 }}
              className="pointer-events-auto liquid-glass-event rounded-2xl px-3.5 py-2 text-white flex items-center gap-2.5"
              style={{
                background:
                  'linear-gradient(135deg, rgba(12, 74, 110, 0.62) 0%, rgba(14, 165, 233, 0.36) 55%, rgba(30, 58, 138, 0.58) 100%)'
              }}
            >
              <FairyIcon suit="clubs" size={26} className="shrink-0 drop-shadow" />
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1 text-[10.5px] font-black text-[#BAE6FD]">
                  <Eye className="w-3 h-3" />
                  <span>นิมิตใส (รู้เฉพาะคุณ)</span>
                </div>
                <p className="text-xs font-bold drop-shadow-sm">
                  ใบบนสุดกองจั่วคือ{' '}
                  <span className="text-[#FEF08A] font-black">
                    {foresightCard.type === 'black_cat' || foresightCard.suit === 'black_cat' || foresightCard.rank === 'CAT'
                      ? '🐈‍⬛ แมวดำตามติด'
                      : foresightCard.type === 'golden_wild' || foresightCard.suit === 'golden' || foresightCard.rank === 'WILD'
                        ? '✨ เบอร์รีทองคำ (Wild)'
                        : `${foresightCard.rank} ${foresightSuitMeta.name}`}
                  </span>
                </p>
              </div>
              {foresightCard.type === 'black_cat' || foresightCard.suit === 'black_cat' || foresightCard.rank === 'CAT' ? (
                <div className="w-7 h-10 rounded-lg border-2 border-[#C084FC] bg-[#1E1030] text-[#FEF08A] flex flex-col items-center justify-center leading-none shrink-0 shadow">
                  <span className="text-sm leading-none">🐈‍⬛</span>
                </div>
              ) : (
                <div
                  className="w-7 h-10 rounded-lg border-2 flex flex-col items-center justify-center leading-none shrink-0 shadow"
                  style={{
                    background: foresightSuitMeta.cardBg,
                    borderColor: foresightSuitMeta.borderColor,
                    color: foresightSuitMeta.color
                  }}
                >
                  <span className="text-[10px] font-black">
                    {foresightCard.type === 'golden_wild' || foresightCard.suit === 'golden' || foresightCard.rank === 'WILD'
                      ? '★'
                      : foresightCard.rank}
                  </span>
                  <BerryIcon
                    suit={
                      foresightCard.type === 'golden_wild' || foresightCard.suit === 'golden' || foresightCard.rank === 'WILD'
                        ? 'golden'
                        : foresightCard.suit
                    }
                    size={12}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={onDismissForesight}
                className="p-1 rounded-full hover:bg-white/20 text-white/85"
                aria-label="ปิดนิมิตใส"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
