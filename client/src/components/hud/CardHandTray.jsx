import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  Crown,
  Layers,
  Sparkles,
  ArrowUpDown,
  RotateCcw,
  Hand
} from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import {
  SUIT_META,
  PAIR_BADGE_THEMES,
  analyzeHandPairs,
  sortCardsByPairs,
  getNeededRankLabel
} from '../utils/cardHelpers';

export default function CardHandTray({
  snapshot,
  privateHand,
  discardHint,
  busy,
  onDrawDeck,
  onTakeDiscard,
  onDiscardCard,
  onDeclareKnock,
  onResetLobby
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [draggingCardId, setDraggingCardId] = useState(null);
  const [autoSorted, setAutoSorted] = useState(true);

  const rawCards = privateHand?.cards || [];
  const isMyTurn = Boolean(privateHand?.isMyTurn);
  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);
  const canDiscard = Boolean(privateHand?.canDiscard);
  const canKnock = Boolean(privateHand?.canKnock);

  const discardTop = snapshot?.discardTop || null;
  const discardSuit = discardTop ? SUIT_META[discardTop.suit] || SUIT_META.hearts : null;
  const activeSeat = (snapshot?.seats || []).find(
    (s) => s.seatIndex === snapshot?.activeSeatIndex
  );

  useEffect(() => {
    if (!canDiscard || !rawCards.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(null);
    }
  }, [canDiscard, rawCards, selectedCardId]);

  const displayCards = useMemo(
    () => (autoSorted ? sortCardsByPairs(rawCards) : rawCards),
    [rawCards, autoSorted]
  );

  const analysis = useMemo(() => analyzeHandPairs(displayCards), [displayCards]);

  if (snapshot?.status !== 'playing') return null;

  if (rawCards.length === 0) {
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 cozy-glass rounded-full px-4 py-2 text-xs font-bold text-[#5B4D42]">
        กำลังรับชมรอบที่ {snapshot.roundNumber} • ถึงตา {activeSeat?.avatar} {activeSeat?.name}
      </div>
    );
  }

  const handleCardTap = (card) => {
    if (!canDiscard || busy) return;
    if (selectedCardId === card.id) {
      setSelectedCardId(null);
      onDiscardCard(card.id);
    } else {
      setSelectedCardId(card.id);
    }
  };

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-40 w-full max-w-[680px] px-2 sm:px-4 pointer-events-none flex flex-col items-center"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      {/* แถบสถานะตาเล่น + ปุ่มจั่ว 2 ทาง / ปุ่มน็อก / ปุ่มทิ้งด่วน */}
      <div className="pointer-events-auto mb-2.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full">
        <div className="cozy-glass rounded-full px-3 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#3B312B]">
          {isMyTurn ? (
            canDiscard ? (
              <>
                <ArrowUp className="w-3.5 h-3.5 text-[#D98A4E] animate-bounce" />
                <span>
                  {canKnock
                    ? 'ครบ 3 คู่แล้ว! กดประกาศน็อกได้เลย'
                    : 'ถือ 6 ใบ • ปัดไพ่ขึ้น หรือ แตะซ้ำเพื่อทิ้ง'}
                </span>
              </>
            ) : (
              <>
                <Hand className="w-3.5 h-3.5 text-[#2A9D8F]" />
                <span>ถึงตาคุณ! เลือกจั่วกองกลาง หรือ เก็บใบล่าสุด</span>
              </>
            )
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#7D6C5E]" />
              <span>
                รอตา {activeSeat?.avatar} {activeSeat?.name} • ในมือมี {analysis.pairCount}/3 คู่
              </span>
            </>
          )}
        </div>

        {/* ปุ่มลัดจั่ว 2 ที่ */}
        {isMyTurn && (canDrawDeck || canTakeDiscard) && (
          <div className="flex items-center gap-1.5">
            {canDrawDeck && (
              <button
                type="button"
                disabled={busy}
                onClick={onDrawDeck}
                className="px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shadow-md flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #D98A4E, #D49A2A)' }}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>จั่วกองกลาง ({snapshot.deckCount})</span>
              </button>
            )}

            {canTakeDiscard && discardTop && discardSuit && (
              <button
                type="button"
                disabled={busy}
                onClick={onTakeDiscard}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shadow-md flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-50 ${
                  discardHint?.canKnockWithIt ? 'ring-2 ring-[#FEF5D6] animate-pulse' : ''
                }`}
                style={{
                  background: discardHint?.canKnockWithIt
                    ? 'linear-gradient(135deg, #D49A2A, #D98A4E)'
                    : discardSuit.buttonBg
                }}
              >
                <span className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center">
                  <BerryIcon suit={discardTop.suit} size={13} />
                </span>
                <span>
                  เก็บ {discardTop.rank} {discardSuit.shortName}
                  {discardHint?.canKnockWithIt ? ' • น็อก!' : ''}
                </span>
              </button>
            )}
          </div>
        )}

        {/* ปุ่มประกาศน็อก */}
        {canKnock && (
          <motion.button
            type="button"
            disabled={busy}
            onClick={onDeclareKnock}
            initial={{ scale: 0.9 }}
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 1.4 }}
            className="px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold text-white shadow-xl border-2 border-[#FEF5D6] flex items-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #D49A2A, #D98A4E)' }}
          >
            <Crown className="w-4 h-4" />
            <span>ประกาศน็อก! (ครบ 3 คู่)</span>
          </motion.button>
        )}

        {/* ปุ่มยืนยันทิ้งใบที่เลือกอยู่ */}
        {canDiscard && selectedCardId && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const target = selectedCardId;
              setSelectedCardId(null);
              onDiscardCard(target);
            }}
            className="px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white bg-[#C95B49] hover:bg-[#b54c3b] shadow-md flex items-center gap-1 active:scale-95 transition-transform"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>ทิ้งใบที่เลือก</span>
          </button>
        )}
      </div>

      {/* ถาดเรียงไพ่เบอร์รี่ 5-6 ใบ */}
      <div className="pointer-events-auto relative w-full flex flex-col items-center">
        <div className="cozy-glass rounded-[26px] px-2.5 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 shadow-2xl max-w-full">
          {/* หัวถาด */}
          <div className="flex items-center justify-between gap-3 mb-2 px-1 text-[10px] sm:text-[11px] font-bold text-[#7D6C5E]">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#F7F1E8] text-[#5B4D42]">
                มือคุณ {displayCards.length} ใบ
              </span>
              <span
                className={`px-2 py-0.5 rounded-full ${
                  analysis.pairCount === 3
                    ? 'bg-[#FEF5D6] text-[#B07A16]'
                    : 'bg-[#DCF5F0] text-[#2A9D8F]'
                }`}
              >
                จับคู่ได้ {analysis.pairCount}/3 คู่
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSorted((v) => !v)}
                className={`px-2 py-0.5 rounded-full border transition-colors inline-flex items-center gap-1 ${
                  autoSorted
                    ? 'bg-[#FDECD8] border-[#D98A4E]/40 text-[#B86424]'
                    : 'bg-[#F7F1E8] border-[#EFE7DB] text-[#7D6C5E]'
                }`}
              >
                <ArrowUpDown className="w-3 h-3" />
                <span>{autoSorted ? 'เรียงคู่แล้ว' : 'เรียงตามรับ'}</span>
              </button>

              <button
                type="button"
                onClick={onResetLobby}
                title="เริ่มรอบใหม่ / กลับหน้ารอพร้อม"
                className="p-1 rounded-full bg-[#F7F1E8] hover:bg-[#FCE8E4] text-[#7D6C5E] hover:text-[#C95B49] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* แถวไพ่เบอร์รี่ 5-6 ใบ */}
          <div className="flex items-end justify-center -space-x-1.5 sm:space-x-2.5 pt-2 pb-1 px-0.5">
            <AnimatePresence mode="popLayout">
              {displayCards.map((card, idx) => {
                const suit = SUIT_META[card.suit] || SUIT_META.hearts;
                const pairIdx = analysis.cardPairMap[card.id];
                const pairTheme = pairIdx !== undefined ? PAIR_BADGE_THEMES[pairIdx] : null;
                const isSelected = selectedCardId === card.id;
                const isDragging = draggingCardId === card.id;
                const needRank = getNeededRankLabel(card.rank);

                const mid = (displayCards.length - 1) / 2;
                const tiltDeg = (idx - mid) * 2.1;

                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ opacity: 0, y: 36, scale: 0.85 }}
                    animate={{
                      opacity: 1,
                      y: isSelected ? -16 : 0,
                      scale: isSelected ? 1.07 : 1,
                      rotate: isSelected || isDragging ? 0 : tiltDeg
                    }}
                    exit={{ opacity: 0, y: -72, scale: 0.8 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                    drag={canDiscard && !busy ? 'y' : false}
                    dragConstraints={{ top: -120, bottom: 8 }}
                    dragElastic={0.22}
                    dragSnapToOrigin
                    onDragStart={() => {
                      setDraggingCardId(card.id);
                      setSelectedCardId(card.id);
                    }}
                    onDragEnd={(_, info) => {
                      setDraggingCardId(null);
                      if (canDiscard && !busy && (info.offset.y < -60 || info.velocity.y < -320)) {
                        setSelectedCardId(null);
                        onDiscardCard(card.id);
                      }
                    }}
                    whileHover={canDiscard ? { y: -12, scale: 1.05 } : { y: -4 }}
                    onClick={() => handleCardTap(card)}
                    className={`relative w-[62px] h-[98px] sm:w-[86px] sm:h-[130px] rounded-[15px] sm:rounded-[20px] p-1.5 sm:p-2 flex flex-col justify-between select-none shrink-0 transition-shadow ${
                      canDiscard ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-default'
                    } ${
                      isSelected
                        ? 'z-30 ring-2 ring-[#D98A4E]'
                        : isDragging
                          ? 'z-40 ring-2 ring-[#C95B49]'
                          : 'z-10'
                    }`}
                    style={{
                      background: suit.cardBg,
                      border: `2px solid ${isSelected ? '#D98A4E' : suit.borderColor}`,
                      boxShadow: `0 2px 0 ${suit.shadowRim}, 0 4px 0 rgba(160, 140, 125, 0.45), 0 10px 22px rgba(59, 49, 43, 0.16)`
                    }}
                  >
                    {/* ป้ายลอยเมื่อกำลังปัดขึ้นหรือแตะเลือก */}
                    {(isDragging || isSelected) && canDiscard && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FFFDF9] text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow-md pointer-events-none">
                        {isDragging ? 'ปล่อยเพื่อทิ้ง ↑' : 'ปัดขึ้น / แตะทิ้ง'}
                      </div>
                    )}

                    {/* กรอบตกแต่งด้านในบางๆ */}
                    <div
                      className="absolute inset-1 rounded-[11px] sm:rounded-[14px] border pointer-events-none opacity-65"
                      style={{ borderColor: suit.borderColor }}
                    />

                    {/* แถวบน: ตัวเลข + ไอคอนเบอร์รี่มุมขวา */}
                    <div className="relative z-10 flex items-center justify-between leading-none px-0.5">
                      <span
                        className="text-sm sm:text-lg font-black tracking-tight"
                        style={{ color: suit.color }}
                      >
                        {card.rank}
                      </span>
                      <BerryIcon suit={card.suit} size={15} className="sm:w-[19px] sm:h-[19px] drop-shadow-sm" />
                    </div>

                    {/* ตรงกลาง: ไอคอนผลไม้น่ารัก + ป้ายคู่หรือป้ายคู่ที่ต้องการ */}
                    <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                      <div
                        className="w-9 h-9 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shadow-inner border border-white/90"
                        style={{ background: suit.softBg }}
                      >
                        <BerryIcon
                          suit={card.suit}
                          size={28}
                          className="sm:w-[36px] sm:h-[36px] drop-shadow-sm"
                        />
                      </div>

                      {pairTheme ? (
                        <span
                          className="mt-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-extrabold leading-none border"
                          style={{
                            background: pairTheme.bg,
                            color: pairTheme.text,
                            borderColor: pairTheme.border
                          }}
                        >
                          {pairTheme.label}
                        </span>
                      ) : (
                        <span
                          className="mt-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold leading-none bg-white/80"
                          style={{ color: suit.darkColor }}
                        >
                          คู่ {needRank}
                        </span>
                      )}
                    </div>

                    {/* แถวล่าง: ชื่อผลไม้ย่อ + ตัวเลขมุมขวาล่าง */}
                    <div className="relative z-10 flex items-center justify-between leading-none px-0.5">
                      <span
                        className="hidden sm:inline text-[9px] font-bold opacity-80"
                        style={{ color: suit.darkColor }}
                      >
                        {suit.shortName}
                      </span>
                      <span
                        className="text-[11px] sm:text-xs font-black ml-auto opacity-85"
                        style={{ color: suit.color }}
                      >
                        {card.rank}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}