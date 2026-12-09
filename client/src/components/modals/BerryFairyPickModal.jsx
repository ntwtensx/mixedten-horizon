import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Shield, Eye, Repeat, Gift, X } from 'lucide-react';
import FairyIcon from '../utils/FairyIcon';
import BerryIcon from '../utils/BerryIcon';
import { SUIT_META } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';

const BLESSING_BADGES = {
  hearts: { icon: Gift, text: 'รับรูนอักขระฟรี 1 ชิ้นทันที' },
  clubs: { icon: Eye, text: 'ใบที่ไม่ได้เลือกวางบนสุดกองจั่ว (รู้คนเดียว)' },
  diamonds: { icon: Repeat, text: 'เลือก 1 ใบ หรือกดแลกคู่หยิบ 2 ใบคืนมือ 1 ใบ' },
  spades: { icon: Shield, text: 'ไพ่ที่เลือกติดเกราะม่านเงา 1 รอบเทิร์น' }
};

function isSpecialOrWildCard(card) {
  return Boolean(
    !card ||
      card.type === 'golden_wild' ||
      card.rank === 'WILD' ||
      card.suit === 'golden'
  );
}

function FairyChoiceCard({ card, accentColor, disabled, onClick }) {
  const suitMeta = SUIT_META[card?.suit] || SUIT_META.hearts;
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -8, scale: 1.04 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      onClick={onClick}
      className="group relative w-[112px] h-[156px] sm:w-[132px] sm:h-[184px] rounded-[22px] border-[3px] shadow-xl flex flex-col items-center justify-between p-3 transition-shadow disabled:opacity-60 cursor-pointer"
      style={{
        background: suitMeta.cardBg,
        borderColor: suitMeta.borderColor,
        color: suitMeta.color,
        boxShadow: `0 12px 26px ${accentColor}38`
      }}
    >
      <div className="w-full flex items-center justify-between leading-none">
        <span className="text-lg sm:text-xl font-black">
          {card?.rank === 'WILD' ? '★' : card?.rank}
        </span>
        <BerryIcon suit={card?.suit} size={18} />
      </div>

      <div className="flex flex-col items-center gap-1">
        <BerryIcon suit={card?.suit} size={46} className="sm:w-14 sm:h-14 drop-shadow-sm" />
        <span className="text-[10px] font-extrabold opacity-80">
          {suitMeta.name}
        </span>
      </div>

      <span
        className="w-full py-1 rounded-full text-white text-[10px] sm:text-xs font-extrabold shadow-sm"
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
  const [totalWindowMs, setTotalWindowMs] = useState(8500);
  const [twinMode, setTwinMode] = useState(false);

  useEffect(() => {
    setTwinMode(false);
    if (!pickState) {
      setLocalDeadline(0);
      return;
    }
    const now = Date.now();
    const rem =
      typeof pickState.remainingMs === 'number'
        ? pickState.remainingMs
        : Math.max(0, (pickState.deadlineAt || now + 8500) - now);
    setLocalDeadline(now + rem);
    setTotalWindowMs(Math.max(8500, rem));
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
  const badge = BLESSING_BADGES[suit] || BLESSING_BADGES.hearts;
  const BadgeIcon = badge.icon;

  const exchangeableHand = (pickState?.handCards || []).filter((c) => !isSpecialOrWildCard(c));

  const foresightCard = foresightInfo?.foresightTopCard || null;
  const foresightSuitMeta = foresightCard ? SUIT_META[foresightCard.suit] || SUIT_META.clubs : SUIT_META.clubs;

  return (
    <>
      {/* หน้าต่างลับเลือกพร 1 จาก 2 ใบ (เฉพาะผู้จั่วพบนางฟ้า) */}
      <AnimatePresence>
        {pickState && (
          <motion.div
            key={pickState.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] flex items-center justify-center p-3 bg-[#1A1026]/55 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="w-full max-w-[440px] p-[3px] rounded-[28px] shadow-2xl"
              style={{
                background: `linear-gradient(135deg, ${colorA}, #FFFDF5, ${colorB}, ${colorA})`
              }}
            >
              <div className="rounded-[25px] bg-[#FFFDF9]/98 px-4 sm:px-5 py-4 text-center text-[#3B312B] space-y-3">
                {/* หัวข้อ + เวลาถอยหลัง */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-left">
                    <FairyIcon suit={suit} size={38} className="shrink-0 drop-shadow" />
                    <div>
                      <div className="flex items-center gap-1 text-sm sm:text-base font-black">
                        <span>{pickState.fairyName}</span>
                        <Sparkles className="w-4 h-4 shrink-0" style={{ color: colorA }} />
                      </div>
                      <p className="text-[11px] font-bold" style={{ color: colorA }}>
                        {pickState.blessingName}
                      </p>
                    </div>
                  </div>

                  <div
                    className="px-2.5 py-1 rounded-full text-xs font-black tabular-nums border shrink-0"
                    style={{
                      color: remainMs < 2500 ? '#DC2626' : colorA,
                      borderColor: remainMs < 2500 ? '#FCA5A5' : colorB,
                      backgroundColor: '#FFFDF9'
                    }}
                  >
                    {remainSec} วิ
                  </div>
                </div>

                {/* แถบเวลาถอยหลัง */}
                <div className="w-full h-1.5 rounded-full bg-[#EFE7DB] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-100 ease-linear"
                    style={{
                      width: `${progressPct}%`,
                      background: `linear-gradient(90deg, ${colorA}, ${colorB})`
                    }}
                  />
                </div>

                {/* ป้ายคำอธิบายพรเฉพาะองค์ */}
                <div
                  className="rounded-2xl px-3 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1.5 border"
                  style={{
                    backgroundColor: `${colorB}28`,
                    borderColor: `${colorB}88`,
                    color: '#4B3E36'
                  }}
                >
                  <BadgeIcon className="w-3.5 h-3.5 shrink-0" style={{ color: colorA }} />
                  <span>{badge.text}</span>
                </div>

                {/* โหมดปกติ: เลือก 1 จาก 2 ใบ */}
                {!twinMode ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-4 py-1">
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
                        className="w-full py-2 px-3 rounded-2xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
                        style={{
                          borderColor: colorA,
                          color: colorA,
                          backgroundColor: '#FDF2F8'
                        }}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                        <span>ใช้พรแลกเปลี่ยน: หยิบทั้ง 2 ใบ แล้วคืนไพ่ในมือ 1 ใบ</span>
                      </button>
                    )}
                  </div>
                ) : (
                  /* โหมดพิเศษนางฟ้าราสป์เบอร์รี: หยิบทั้ง 2 ใบแล้วเลือกไพ่ในมือคืน 1 ใบ */
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] p-2.5 space-y-2">
                      <p className="text-xs font-extrabold text-[#9D174D]">
                        เลือกไพ่ในมือ 1 ใบที่จะส่งกลับเข้ากองจั่ว (เพื่อรับไพ่นางฟ้าทั้ง 2 ใบ):
                      </p>

                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        {exchangeableHand.map((hCard) => {
                          const hm = SUIT_META[hCard.suit] || SUIT_META.hearts;
                          return (
                            <motion.button
                              key={hCard.id}
                              type="button"
                              disabled={submitting}
                              whileHover={{ y: -4, scale: 1.05 }}
                              whileTap={{ scale: 0.94 }}
                              onClick={() => {
                                playCeramicTap();
                                onResolve?.({ exchangeHandCardId: hCard.id });
                              }}
                              className="w-12 h-16 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none cursor-pointer"
                              style={{
                                background: hm.cardBg,
                                borderColor: hm.borderColor,
                                color: hm.color
                              }}
                            >
                              <span className="text-xs font-black">{hCard.rank}</span>
                              <BerryIcon suit={hCard.suit} size={18} />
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
                      className="text-[11px] font-bold text-[#7A6A5E] underline underline-offset-2"
                    >
                      กลับไปเลือกไพ่ 1 ใบตามปกติ
                    </button>
                  </div>
                )}

                <p className="text-[10px] font-semibold text-[#8A796B]">
                  หน้าต่างนี้เห็นเฉพาะคุณคนเดียว • หากหมดเวลาระบบจะเลือกใบแรกให้อัตโนมัติ
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ป้ายนิมิตลับของนางฟ้าบลูเบอร์รี: แจ้งเฉพาะเจ้าตัวว่าใบบนสุดกองจั่วคือใบไหน */}
      <div className="fixed inset-x-0 top-[146px] sm:top-[116px] z-50 px-3 flex justify-center pointer-events-none">
        <AnimatePresence>
          {foresightCard && !pickState && (
            <motion.div
              key={`foresight-${foresightInfo.id}`}
              initial={{ opacity: 0, y: -16, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.94 }}
              className="pointer-events-auto p-[2px] rounded-2xl shadow-xl bg-gradient-to-r from-[#0EA5E9] via-[#E0F2FE] to-[#38BDF8]"
            >
              <div className="rounded-[14px] bg-[#0C4A6E]/95 backdrop-blur-md px-3.5 py-2 text-white flex items-center gap-3">
                <FairyIcon suit="clubs" size={28} className="shrink-0" />
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1 text-[11px] font-black text-[#BAE6FD]">
                    <Eye className="w-3.5 h-3.5" />
                    <span>นิมิตใส (รู้เฉพาะคุณ)</span>
                  </div>
                  <p className="text-xs font-bold">
                    ใบบนสุดกองจั่วใบถัดไปคือ{' '}
                    <span className="text-[#FEF08A] font-black">
                      {foresightCard.rank} {foresightSuitMeta.name}
                    </span>
                  </p>
                </div>
                <div
                  className="w-8 h-11 rounded-lg border-2 flex flex-col items-center justify-center leading-none shrink-0"
                  style={{
                    background: foresightSuitMeta.cardBg,
                    borderColor: foresightSuitMeta.borderColor,
                    color: foresightSuitMeta.color
                  }}
                >
                  <span className="text-[11px] font-black">{foresightCard.rank}</span>
                  <BerryIcon suit={foresightCard.suit} size={13} />
                </div>
                <button
                  type="button"
                  onClick={onDismissForesight}
                  className="p-1 rounded-full hover:bg-white/15 text-white/80"
                  aria-label="ปิดนิมิตใส"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}