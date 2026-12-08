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
  const activeSeat = (snapshot?.seats || []).find(
    (s) => s.seatIndex === snapshot?.activeSeatIndex
  );

  // ล้างการ์ดที่เลือกไว้หากเปลี่ยนตาหรือการ์ดหายไปแล้ว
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

  // โหมดผู้ชม (ไม่มีไพ่ในมือ)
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
      // แตะซ้ำที่ใบเดิม -> ทิ้งไพ่ลงโต๊ะทันที
      setSelectedCardId(null);
      onDiscardCard(card.id);
    } else {
      setSelectedCardId(card.id);
    }
  };

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-40 w-full max-w-[660px] px-2 sm:px-4 pointer-events-none flex flex-col items-center"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      {/* แถบสถานะตาเล่น + ปุ่มจั่ว 2 ทาง / ปุ่มน็อก / ปุ่มทิ้งด่วน */}
      <div className="pointer-events-auto mb-2.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full">
        {/* ป้ายบอกจังหวะการเล่น */}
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

        {/* ปุ่มลัดจั่ว 2 ที่ (กดบนโต๊ะ 3D หรือกดปุ่มนี้ก็ได้ผลเหมือนกัน) */}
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

            {canTakeDiscard && discardTop && (
              <button
                type="button"
                disabled={busy}
                onClick={onTakeDiscard}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shadow-md flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-50 ${
                  discardHint?.canKnockWithIt
                    ? 'bg-[#D49A2A] ring-2 ring-[#FEF5D6] animate-pulse'
                    : 'bg-[#2A9D8F] hover:bg-[#23867a]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  เก็บ [{discardTop.rank}
                  {(SUIT_META[discardTop.suit] || SUIT_META.spades).symbol}]
                  {discardHint?.canKnockWithIt ? ' • น็อก!' : ''}
                </span>
              </button>
            )}
          </div>
        )}

        {/* ปุ่มประกาศน็อก (เมื่อครบ 3 คู่) */}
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

        {/* ปุ่มยืนยันทิ้งใบที่เลือกอยู่ (สำหรับคนถนัดกดปุ่มแทนปัดขึ้น) */}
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

      {/* ถาดเรียงไพ่ 5-6 ใบ */}
      <div className="pointer-events-auto relative w-full flex flex-col items-center">
        <div className="cozy-glass rounded-[26px] px-2.5 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 shadow-2xl max-w-full">
          {/* หัวถาดขนาดเล็ก: ตัวนับคู่ + ปุ่มจัดเรียง + รีเซ็ตรอบ */}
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
                title="จัดเรียงไพ่ที่เข้าคู่ให้อยู่ติดกัน"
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

          {/* แถวไพ่ 5-6 ใบ */}
          <div className="flex items-end justify-center -space-x-2 sm:space-x-2.5 pt-2 pb-1 px-0.5">
            <AnimatePresence mode="popLayout">
              {displayCards.map((card, idx) => {
                const suit = SUIT_META[card.suit] || SUIT_META.spades;
                const pairIdx = analysis.cardPairMap[card.id];
                const pairTheme = pairIdx !== undefined ? PAIR_BADGE_THEMES[pairIdx] : null;
                const isSelected = selectedCardId === card.id;
                const isDragging = draggingCardId === card.id;
                const needRank = getNeededRankLabel(card.rank);

                // มุมพัดเบาๆ ให้เหมือนถือไพ่จริง
                const mid = (displayCards.length - 1) / 2;
                const tiltDeg = (idx - mid) * 2.2;

                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ opacity: 0, y: 36, scale: 0.85 }}
                    animate={{
                      opacity: 1,
                      y: isSelected ? -16 : 0,
                      scale: isSelected ? 1.06 : 1,
                      rotate: isSelected || isDragging ? 0 : tiltDeg
                    }}
                    exit={{ opacity: 0, y: -70, scale: 0.8 }}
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
                      // ปัดขึ้นเกิน 60px หรือปัดเร็วขึ้น -> ทิ้งไพ่ทันที
                      if (canDiscard && !busy && (info.offset.y < -60 || info.velocity.y < -320)) {
                        setSelectedCardId(null);
                        onDiscardCard(card.id);
                      }
                    }}
                    whileHover={canDiscard ? { y: -12, scale: 1.05 } : { y: -4 }}
                    onClick={() => handleCardTap(card)}
                    className={`ceramic-card relative w-[60px] h-[94px] sm:w-[82px] sm:h-[124px] rounded-[14px] sm:rounded-[18px] p-1.5 sm:p-2 flex flex-col justify-between select-none shrink-0 transition-shadow ${
                      canDiscard ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-default'
                    } ${
                      isSelected
                        ? 'z-30 ring-2 ring-[#D98A4E] shadow-2xl'
                        : isDragging
                          ? 'z-40 ring-2 ring-[#C95B49]'
                          : 'z-10'
                    }`}
                    style={
                      pairTheme && !isSelected
                        ? { borderColor: pairTheme.border }
                        : undefined
                    }
                  >
                    {/* ป้ายลอยเมื่อกำลังปัดขึ้นหรือแตะเลือก */}
                    {(isDragging || isSelected) && canDiscard && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FFFDF9] text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow-md pointer-events-none">
                        {isDragging ? 'ปล่อยเพื่อทิ้ง ↑' : 'ปัดขึ้น / แตะทิ้ง'}
                      </div>
                    )}

                    {/* มุมซ้ายบน */}
                    <div
                      className="flex items-center justify-between leading-none"
                      style={{ color: suit.color }}
                    >
                      <span className="text-xs sm:text-base font-extrabold">{card.rank}</span>
                      <span className="text-[11px] sm:text-sm">{suit.symbol}</span>
                    </div>

                    {/* หน้าไพ่ตรงกลาง */}
                    <div className="flex flex-col items-center justify-center my-auto">
                      <span
                        className="text-2xl sm:text-3xl font-black leading-none"
                        style={{ color: suit.color }}
                      >
                        {card.rank}
                      </span>
                      {pairTheme ? (
                        <span
                          className="mt-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-extrabold leading-none"
                          style={{ background: pairTheme.bg, color: pairTheme.text }}
                        >
                          {pairTheme.label}
                        </span>
                      ) : (
                        <span className="mt-1 text-[8px] sm:text-[9px] font-semibold text-[#8C7A6B] leading-none">
                          คู่ {needRank}
                        </span>
                      )}
                    </div>

                    {/* มุมขวาล่าง */}
                    <div
                      className="flex items-center justify-end gap-0.5 leading-none opacity-75"
                      style={{ color: suit.color }}
                    >
                      <span className="text-[10px] sm:text-xs">{suit.symbol}</span>
                      <span className="text-[10px] sm:text-xs font-extrabold">{card.rank}</span>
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