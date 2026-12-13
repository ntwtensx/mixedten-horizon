import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  Sparkles,
  RotateCw,
  RotateCcw,
  ArrowRight,
  Lock
} from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import RuneIcon from '../utils/RuneIcon';
import { SUIT_META, isGoldenWildCard, isBlackCatCard } from '../utils/cardHelpers';
import { playCeramicTap } from '../utils/soundEngine';
import { useLocalDeadline } from '../utils/serverClock';

function MiniResultCard({ card, badgeText, badgeClass }) {
  if (!card) return null;
  const suit = SUIT_META[card.suit] || SUIT_META.hearts;
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${badgeClass}`}>
        {badgeText}
      </span>
      <div
        className="w-10 h-[52px] sm:w-11 sm:h-14 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-0.5 leading-none py-1"
        style={{
          background: suit.cardBg,
          borderColor: suit.borderColor,
          color: suit.color
        }}
      >
        <span className="text-xs sm:text-sm font-black">
          {isBlackCatCard(card) ? 'CAT' : card.rank === 'WILD' ? '★' : card.rank}
        </span>
        {isBlackCatCard(card) ? <BlackCatIcon size={19} /> : <BerryIcon suit={card.suit} size={16} />}
      </div>
    </div>
  );
}

export default function RuneEventModal({
  runeEvent,
  myPlayerId,
  myCards = [],
  myPickedCardId = null,
  privateRuneResult = null,
  busy = false,
  onPickCard,
  onBlockedPick
}) {
  const [secondsLeft, setSecondsLeft] = useState(null);

  // ตรึง remainingMs จาก Server กับนาฬิกาเครื่องเรา (กัน Clock Skew)
  const runeLocalDeadline = useLocalDeadline(runeEvent?.remainingMs, runeEvent?.id);

  useEffect(() => {
    if (!runeEvent?.deadlineAt || runeLocalDeadline === null || runeEvent.phase !== 'picking') {
      setSecondsLeft(null);
      return undefined;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((runeLocalDeadline - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    update();
    const t = setInterval(update, 200);
    return () => clearInterval(t);
  }, [runeEvent?.deadlineAt, runeLocalDeadline, runeEvent?.phase]);

  const isVisible = Boolean(runeEvent || privateRuneResult);
  const activeType = runeEvent?.type || privateRuneResult?.type || 'carousel';
  const isCarousel = activeType === 'carousel';
  const isBlackHole = activeType === 'black_hole';

  const isParticipant = Boolean(
    runeEvent && runeEvent.participants?.some((p) => p.playerId === myPlayerId)
  );
  const iHavePicked = Boolean(
    runeEvent && (runeEvent.hasPicked?.[myPlayerId] || myPickedCardId)
  );
  const pickedCardObj = myCards.find((c) => c.id === myPickedCardId) || null;

  const headerGradient = isCarousel
    ? 'linear-gradient(110deg, #D49A2A 0%, #2A9D8F 100%)'
    : 'linear-gradient(110deg, #3B1278 0%, #7E22CE 52%, #C026D3 100%)';

  // เลือกจำนวนคอลัมน์ให้การ์ด 5 หรือ 6 ใบอยู่แถวเดียวพอดีบนมือถือ
  const gridColsClass = myCards.length >= 6 ? 'grid-cols-6' : 'grid-cols-5';

  return (
    <div
      className="fixed inset-x-0 z-[80] px-2.5 sm:px-4 flex justify-center pointer-events-none"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom, 0px))' }}
    >
      <AnimatePresence mode="wait">
        {isVisible && (
          <motion.div
            key={runeEvent?.id || privateRuneResult?.id || 'rune-modal'}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="pointer-events-auto w-full max-w-[540px]"
          >
            {/* โหมดกำลังเลือกการ์ด (8 วินาที) */}
            {runeEvent && runeEvent.phase === 'picking' ? (
              <div className="rounded-[24px] sm:rounded-[28px] liquid-glass backdrop-blur-xl border-2 border-white shadow-2xl overflow-hidden">
                {/* แถบหัวเรื่อง */}
                <div
                  className="px-3.5 py-2.5 sm:px-4 sm:py-3 text-white flex items-center justify-between gap-2"
                  style={{ background: headerGradient }}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="text-base sm:text-lg leading-none shrink-0">
                      <RuneIcon type={activeType} size={22} className="shrink-0 drop-shadow-sm" />
                    </span>
                    <span className="text-[11px] sm:text-sm font-extrabold tracking-tight truncate">
                      {isCarousel
                        ? 'รูนอักขระ: วงเวียนสลับการ์ด! เลือกการ์ด 1 ใบส่งวน'
                        : 'รูนอักขระ: หลุมดำดูดการ์ด! โยนการ์ด 1 ใบลงหลุมดำ'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCarousel && (
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold inline-flex items-center gap-1">
                        {runeEvent.direction === 'cw' ? (
                          <>
                            <RotateCw className="w-3 h-3" />
                            <span>ตามเข็ม</span>
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3 h-3" />
                            <span>ทวนเข็ม</span>
                          </>
                        )}
                      </span>
                    )}

                    {secondsLeft !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black inline-flex items-center gap-1 ${
                          secondsLeft <= 3 ? 'bg-[#E55362] animate-pulse' : 'bg-white/25'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {secondsLeft}s
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
                  {/* สถานะผู้เล่นทุกคนบนโต๊ะ */}
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {(runeEvent.participants || []).map((p) => {
                      const done = Boolean(runeEvent.hasPicked?.[p.playerId]);
                      return (
                        <span
                          key={p.playerId}
                          className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border inline-flex items-center gap-1 transition-colors ${
                            done
                              ? 'bg-[#DCF5F0] border-[#2A9D8F]/40 text-[#1F7F73]'
                              : 'bg-[#F7F1E8] border-[#EFE7DB] text-[#7D6C5E]'
                          }`}
                        >
                          <span>{p.avatar}</span>
                          <span className="max-w-[74px] truncate">{p.name}</span>
                          {done ? (
                            <CheckCircle2 className="w-3 h-3 text-[#2A9D8F] shrink-0" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#D98A4E] animate-ping" />
                          )}
                        </span>
                      );
                    })}
                  </div>

                  {/* พื้นที่เลือกการ์ด */}
                  {isParticipant ? (
                    iHavePicked ? (
                      <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] px-3.5 py-2.5 flex items-center justify-center gap-3">
                        {pickedCardObj && (
                          <MiniResultCard
                            card={pickedCardObj}
                            badgeText={isCarousel ? 'ส่งวน' : 'ลงหลุมดำ'}
                            badgeClass="bg-[#EDE6FA] text-[#6D4EA8]"
                          />
                        )}
                        <div className="text-left">
                          <p className="text-xs sm:text-sm font-extrabold text-[#3B312B] flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-[#8A6BC1] animate-spin shrink-0" />
                            <span>ล็อกการ์ดเรียบร้อยแล้ว!</span>
                          </p>
                          <p className="text-[10px] sm:text-[11px] font-semibold text-[#7D6C5E] mt-0.5">
                            รอผู้เล่นคนอื่นเลือกให้ครบ (หรือครบ 8 วิระบบจะสุ่มให้ทันที)
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-center">
                        <p className="text-[11px] sm:text-xs font-extrabold text-[#5B4D42]">
                          {isCarousel
                            ? 'แตะเลือกการ์ด 1 ใบในมือเพื่อส่งให้เพื่อนข้างๆ (พักจั่วชั่วคราว)'
                            : 'แตะเลือกการ์ดที่ไม่อยากเก็บ 1 ใบโยนเข้าหลุมดำ (ห้ามโยนเบอร์รี่ทองคำ)'}
                        </p>

                        <div
                          className={`grid ${gridColsClass} gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-2 py-0.5`}
                        >
                          {myCards.map((card) => {
                            const suit = SUIT_META[card.suit] || SUIT_META.hearts;
                            const isWild = isGoldenWildCard(card);
                            const blocked = isBlackHole && isWild;

                            return (
                              <button
                                key={card.id}
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  if (blocked) {
                                    playCeramicTap();
                                    onBlockedPick?.('เบอร์รี่ทองคำโยนลงหลุมดำไม่ได้นะ เก็บไว้ผสมสิบดีกว่า!');
                                    return;
                                  }
                                  playCeramicTap();
                                  onPickCard?.(card.id);
                                }}
                                className={`relative w-full h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl sm:rounded-2xl border-2 p-1 sm:p-1.5 flex flex-col items-center justify-between shadow-md transition-all ${
                                  blocked
                                    ? 'opacity-50 grayscale-[20%] cursor-not-allowed'
                                    : 'hover:-translate-y-1.5 hover:ring-2 hover:ring-[#8A6BC1] active:scale-95 cursor-pointer'
                                }`}
                                style={{
                                  background: suit.cardBg,
                                  borderColor: suit.borderColor,
                                  color: suit.color
                                }}
                              >
                                <span className="text-xs sm:text-base font-black leading-none self-start">
                                  {isBlackCatCard(card) ? 'CAT' : isWild ? '★' : card.rank}
                                </span>
                                {isBlackCatCard(card) ? (
                                  <BlackCatIcon size={24} className="sm:w-7 sm:h-7" />
                                ) : (
                                  <BerryIcon suit={card.suit} size={20} className="sm:w-7 sm:h-7" />
                                )}
                                <span className="text-[8px] sm:text-[9px] font-extrabold opacity-85 inline-flex items-center gap-0.5">
                                  {blocked ? (
                                    <>
                                      <Lock className="w-2.5 h-2.5" />
                                      <span>ห้ามโยน</span>
                                    </>
                                  ) : isCarousel ? (
                                    'ส่งวน'
                                  ) : (
                                    'โยนทิ้ง'
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="rounded-2xl bg-[#F7F1E8] px-3 py-2 text-center text-xs font-bold text-[#7D6C5E]">
                      กำลังรอผู้เล่นบนโต๊ะเลือกการ์ดสำหรับรูน {runeEvent.name}...
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* โหมดกำลังเล่นแอนิเมชัน / สรุปการ์ดเก่า -> การ์ดใหม่แบบกะทัดรัดไม่บังกลางโต๊ะ */
              <div
                className="p-[2px] rounded-[22px] shadow-2xl"
                style={{ background: headerGradient }}
              >
                <div className="rounded-[20px] liquid-glass backdrop-blur-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl leading-none shrink-0 animate-spin">
                      <RuneIcon type={activeType} size={22} className="shrink-0 drop-shadow-sm" />
                    </span>
                    <div className="text-left min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#3B312B] truncate">
                        {isCarousel ? 'วงเวียนสลับการ์ดทำงาน!' : 'หลุมดำคายการ์ดใหม่คืนมือ!'}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-semibold text-[#7D6C5E] truncate">
                        {privateRuneResult?.fromName
                          ? `รับการ์ดจาก ${privateRuneResult.fromName} • ส่งให้ ${privateRuneResult.toName}`
                          : isBlackHole
                            ? 'ยำรวมกับกองจั่วแล้วยิงการ์ดสุ่มคืนครบทุกคนแล้ว'
                            : 'ส่งการ์ดหมุนข้ามโต๊ะครบทุกคนแล้ว'}
                      </p>
                    </div>
                  </div>

                  {privateRuneResult?.givenCard && privateRuneResult?.receivedCard && (
                    <div className="flex items-center gap-2 shrink-0">
                      <MiniResultCard
                        card={privateRuneResult.givenCard}
                        badgeText={isCarousel ? 'ส่งออก' : 'ลงหลุม'}
                        badgeClass="bg-[#FCE8E4] text-[#C95B49]"
                      />
                      <ArrowRight className="w-4 h-4 text-[#8A6BC1] animate-pulse mt-3" />
                      <MiniResultCard
                        card={privateRuneResult.receivedCard}
                        badgeText="ได้รับใหม่"
                        badgeClass="bg-[#DCF5F0] text-[#1F7F73]"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}