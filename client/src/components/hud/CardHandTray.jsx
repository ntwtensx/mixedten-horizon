import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  Crown,
  Layers,
  ArrowUpDown,
  RotateCcw,
  Hand,
  Volume2,
  VolumeX
} from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import {
  SUIT_META,
  PAIR_BADGE_THEMES,
  analyzeHandPairs,
  sortCardsByPairs,
  getNeededRankLabel
} from '../utils/cardHelpers';
import { playCeramicTap, playPairSparkle } from '../utils/soundEngine';

export default function CardHandTray({
  snapshot,
  privateHand,
  discardHint,
  newlyDrawnCardId,
  soundEnabled,
  onToggleSound,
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
  const lastDragEndAtRef = useRef(0);
  const prevPairCountRef = useRef(0);
  const prevRoundNumberRef = useRef(null);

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

  // เล่นเสียงระฆังแก้วเมื่อจับคู่ในมือเพิ่มขึ้น (คู่ 1 -> คู่ 2 -> คู่ 3)
  useEffect(() => {
    if (snapshot?.status !== 'playing') {
      prevPairCountRef.current = 0;
      prevRoundNumberRef.current = null;
      return;
    }

    if (prevRoundNumberRef.current !== snapshot.roundNumber) {
      prevRoundNumberRef.current = snapshot.roundNumber;
      prevPairCountRef.current = analysis.pairCount;
      if (analysis.isCompleteKnock) {
        setTimeout(() => playPairSparkle(3), 450);
      }
      return;
    }

    if (analysis.pairCount > prevPairCountRef.current) {
      const targetLevel = analysis.pairCount;
      setTimeout(() => playPairSparkle(targetLevel), 420);
    }
    prevPairCountRef.current = analysis.pairCount;
  }, [analysis.pairCount, analysis.isCompleteKnock, snapshot?.status, snapshot?.roundNumber]);

  if (snapshot?.status !== 'playing') return null;

  if (rawCards.length === 0) {
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 cozy-glass rounded-full px-5 py-2.5 text-sm font-bold text-[#5B4D42]">
        {privateHand?.waitingNextRound
          ? 'คุณนั่งรอเข้าเล่นรอบถัดไป'
          : `กำลังรับชมรอบที่ ${snapshot.roundNumber}`}{' '}
        • ถึงตา {activeSeat?.avatar} {activeSeat?.name}
      </div>
    );
  }

  const triggerDiscardWithRect = (card) => {
    const el = document.querySelector(`[data-card-id="${card.id}"]`);
    const rect = el ? el.getBoundingClientRect() : null;
    setSelectedCardId(null);
    onDiscardCard(card, rect);
  };

  const handleCardTap = (card) => {
    if (!canDiscard || busy) return;
    if (Date.now() - lastDragEndAtRef.current < 180) return;
    if (selectedCardId === card.id) {
      triggerDiscardWithRect(card);
    } else {
      playCeramicTap();
      setSelectedCardId(card.id);
    }
  };

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-40 w-full max-w-[700px] px-2 sm:px-4 pointer-events-none flex flex-col items-center"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      {/* ป้ายคำชี้แจงขนาดใหญ่ชัดเจนเหนือไพ่ในมือ */}
      <div className="pointer-events-auto mb-3 w-full flex flex-col items-center gap-2">
        {isMyTurn ? (
          canDrawDeck || canTakeDiscard ? (
            <motion.div
              key="phase-draw-banner"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="cozy-glass rounded-[22px] p-1.5 sm:p-2 shadow-xl flex flex-wrap items-center justify-center gap-2"
            >
              {canDrawDeck && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onDrawDeck}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white shadow-lg border border-white/60 flex items-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #D98A4E, #D49A2A)' }}
                >
                  <Layers className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>จั่วจากกองไพ่</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
                    {snapshot.deckCount}
                  </span>
                </button>
              )}

              {canTakeDiscard && discardTop && discardSuit && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onTakeDiscard}
                  className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white shadow-lg border border-white/60 flex items-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-50 ${
                    discardHint?.canKnockWithIt ? 'ring-2 ring-[#FEF5D6] animate-pulse' : ''
                  }`}
                  style={{
                    background: discardHint?.canKnockWithIt
                      ? 'linear-gradient(135deg, #D49A2A, #D98A4E)'
                      : discardSuit.buttonBg
                  }}
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/95 flex items-center justify-center shrink-0">
                    <BerryIcon suit={discardTop.suit} size={16} />
                  </span>
                  <span>หยิบจากไพ่ทิ้ง</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
                    {discardTop.rank}
                    {discardHint?.canKnockWithIt ? ' • น็อก!' : ''}
                  </span>
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="phase-discard-banner"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <div className="cozy-glass rounded-[22px] px-5 sm:px-7 py-2.5 sm:py-3 border-2 border-[#D98A4E]/75 shadow-xl flex items-center gap-2.5">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FDECD8] text-[#D98A4E] flex items-center justify-center shrink-0">
                  <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce" />
                </span>
                <div className="text-left">
                  <p className="text-sm sm:text-base font-extrabold text-[#3B312B] leading-tight">
                    เลือกทิ้งไพ่ในมือ
                  </p>
                  <p className="text-[11px] sm:text-xs font-semibold text-[#7D6C5E] leading-tight mt-0.5">
                    ปัดไพ่ขึ้น หรือ แตะไพ่ 2 ครั้งเพื่อส่งให้คนถัดไป
                  </p>
                </div>
              </div>

              {canKnock && (
                <motion.button
                  type="button"
                  disabled={busy}
                  onClick={onDeclareKnock}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 1.35 }}
                  className="px-5 sm:px-6 py-3 rounded-[22px] text-sm sm:text-base font-extrabold text-white shadow-xl border-2 border-[#FEF5D6] flex items-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #D49A2A, #D98A4E)' }}
                >
                  <Crown className="w-5 h-5" />
                  <span>ประกาศน็อก! (ครบ 3 คู่)</span>
                </motion.button>
              )}

              {canDiscard && selectedCardId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const targetCard = displayCards.find((c) => c.id === selectedCardId);
                    if (targetCard) triggerDiscardWithRect(targetCard);
                  }}
                  className="px-4 sm:px-5 py-3 rounded-[22px] text-sm font-extrabold text-white bg-[#C95B49] hover:bg-[#b54c3b] shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <ArrowUp className="w-4 h-4" />
                  <span>ทิ้งใบที่เลือก</span>
                </button>
              )}
            </motion.div>
          )
        ) : (
          <div className="cozy-glass rounded-full px-4 sm:px-5 py-2 shadow-md flex items-center gap-2 text-xs sm:text-sm font-bold text-[#5B4D42]">
            <Hand className="w-4 h-4 text-[#7D6C5E] shrink-0" />
            <span>
              รอตา {activeSeat?.avatar} {activeSeat?.name} • ในมือคุณจับคู่แล้ว {analysis.pairCount}/3 คู่
            </span>
          </div>
        )}
      </div>

      {/* ถาดเรียงไพ่เบอร์รี่ 5-6 ใบ */}
      <div className="pointer-events-auto relative w-full flex flex-col items-center">
        <div
          data-vfx-anchor="hand"
          className="cozy-glass rounded-[26px] px-2.5 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 shadow-2xl max-w-full"
        >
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
                onClick={() => {
                  playCeramicTap();
                  setAutoSorted((v) => !v);
                }}
                className={`px-2 py-0.5 rounded-full border transition-colors inline-flex items-center gap-1 ${
                  autoSorted
                    ? 'bg-[#FDECD8] border-[#D98A4E]/40 text-[#B86424]'
                    : 'bg-[#F7F1E8] border-[#EFE7DB] text-[#7D6C5E]'
                }`}
              >
                <ArrowUpDown className="w-3 h-3" />
                <span>{autoSorted ? 'เรียงคู่แล้ว' : 'เรียงตามรับ'}</span>
              </button>

              {/* ปุ่มเปิด-ปิดเสียงบนมือถือระหว่างถือไพ่ */}
              <button
                type="button"
                onClick={onToggleSound}
                title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                className={`sm:hidden p-1 rounded-full transition-colors ${
                  soundEnabled
                    ? 'bg-[#FDECD8] text-[#B86424]'
                    : 'bg-[#F7F1E8] text-[#8C7A6B]'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  onResetLobby();
                }}
                title="เริ่มรอบใหม่ / กลับหน้ารอพร้อม"
                className="p-1 rounded-full bg-[#F7F1E8] hover:bg-[#FCE8E4] text-[#7D6C5E] hover:text-[#C95B49] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* แถวไพ่เบอร์รี่ 5-6 ใบ */}
          <div className="flex items-end justify-center -space-x-1.5 sm:space-x-2.5 pt-3 pb-1 px-1">
            <AnimatePresence mode="popLayout">
              {displayCards.map((card, idx) => {
                const suit = SUIT_META[card.suit] || SUIT_META.hearts;
                const pairInfo = analysis.cardPairDetails[card.id] || null;
                const pairTheme =
                  pairInfo !== null ? PAIR_BADGE_THEMES[pairInfo.pairIdx] : null;
                const isSelected = selectedCardId === card.id;
                const isDragging = draggingCardId === card.id;
                const isNewlyWarped = newlyDrawnCardId === card.id;
                const needRank = getNeededRankLabel(card.rank);

                const mid = (displayCards.length - 1) / 2;
                const tiltDeg = (idx - mid) * 2.1;

                const auraVars = pairInfo
                  ? {
                      '--aura-a': pairInfo.colorA,
                      '--aura-b': pairInfo.colorB,
                      '--aura-spark': pairInfo.sparkColor
                    }
                  : undefined;

                return (
                  <motion.div
                    key={card.id}
                    data-card-id={card.id}
                    layout
                    initial={
                      isNewlyWarped
                        ? { opacity: 0, y: 0, scale: 0.86, filter: 'brightness(2.4)' }
                        : { opacity: 0, y: 34, scale: 0.85 }
                    }
                    animate={{
                      opacity: 1,
                      y: isSelected ? -16 : 0,
                      scale: isSelected ? 1.07 : 1,
                      rotate: isSelected || isDragging ? 0 : tiltDeg,
                      filter: 'brightness(1)'
                    }}
                    exit={{
                      opacity: 0,
                      scale: 1.15,
                      y: -14,
                      filter: 'brightness(2.5) blur(6px)',
                      transition: { duration: 0.16 }
                    }}
                    transition={
                      isNewlyWarped
                        ? { type: 'spring', stiffness: 320, damping: 22, delay: 0.4 }
                        : { type: 'spring', stiffness: 380, damping: 26 }
                    }
                    drag={canDiscard && !busy ? 'y' : false}
                    dragConstraints={{ top: -120, bottom: 8 }}
                    dragElastic={0.22}
                    dragSnapToOrigin
                    onDragStart={() => {
                      playCeramicTap();
                      setDraggingCardId(card.id);
                      setSelectedCardId(card.id);
                    }}
                    onDragEnd={(_, info) => {
                      lastDragEndAtRef.current = Date.now();
                      setDraggingCardId(null);
                      if (canDiscard && !busy && (info.offset.y < -60 || info.velocity.y < -320)) {
                        triggerDiscardWithRect(card);
                      }
                    }}
                    whileHover={canDiscard ? { y: -12, scale: 1.05 } : { y: -4 }}
                    onClick={() => handleCardTap(card)}
                    className={`relative w-[54px] h-[88px] min-[390px]:w-[60px] min-[390px]:h-[96px] sm:w-[86px] sm:h-[130px] rounded-[15px] sm:rounded-[20px] select-none shrink-0 ${
                      canDiscard ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-default'
                    } ${isSelected ? 'z-30' : isDragging ? 'z-40' : 'z-10'}`}
                    style={auraVars}
                  >
                    {/* ออร่าเพลิงเวทมนตร์ไล่เฉดสีของทั้งสองไพ่ที่คู่กัน */}
                    {pairInfo && (
                      <div className="absolute -inset-1.5 sm:-inset-2 pointer-events-none">
                        <div className="magic-flame-halo absolute inset-0 rounded-[20px] sm:rounded-[24px]" />

                        <div
                          className="magic-flame-wisp absolute -top-3 left-[16%] w-4 h-7 sm:w-5 sm:h-9"
                          style={{ animationDelay: '0s' }}
                        />
                        <div
                          className="magic-flame-wisp absolute -top-4 left-1/2 -translate-x-1/2 w-5 h-8 sm:w-7 sm:h-11"
                          style={{ animationDelay: '0.45s' }}
                        />
                        <div
                          className="magic-flame-wisp absolute -top-3 right-[16%] w-4 h-7 sm:w-5 sm:h-9"
                          style={{ animationDelay: '0.9s' }}
                        />

                        <span
                          className="magic-mote absolute top-1 left-[22%] w-1.5 h-1.5"
                          style={{ animationDelay: '0.1s' }}
                        />
                        <span
                          className="magic-mote absolute top-3 right-[20%] w-2 h-2"
                          style={{ animationDelay: '0.8s' }}
                        />
                        <span
                          className="magic-mote absolute top-6 left-[48%] w-1.5 h-1.5"
                          style={{ animationDelay: '1.35s' }}
                        />

                        <div className="magic-flame-rim absolute inset-[3px] sm:inset-[4px] rounded-[17px] sm:rounded-[22px] opacity-90" />
                      </div>
                    )}

                    {/* ตัวการ์ดเซรามิกด้านใน */}
                    <div
                      className={`relative z-10 w-full h-full rounded-[15px] sm:rounded-[20px] p-1.5 sm:p-2 flex flex-col justify-between transition-shadow ${
                        isSelected
                          ? 'ring-2 ring-[#D98A4E]'
                          : isDragging
                            ? 'ring-2 ring-[#C95B49]'
                            : ''
                      }`}
                      style={{
                        background: suit.cardBg,
                        border: `2px solid ${
                          isSelected
                            ? '#D98A4E'
                            : pairInfo
                              ? 'rgba(255, 253, 249, 0.96)'
                              : suit.borderColor
                        }`,
                        boxShadow: pairInfo
                          ? `0 2px 0 ${suit.shadowRim}, 0 6px 20px ${pairInfo.colorA}45`
                          : `0 2px 0 ${suit.shadowRim}, 0 4px 0 rgba(160, 140, 125, 0.45), 0 10px 22px rgba(59, 49, 43, 0.16)`
                      }}
                    >
                      {isNewlyWarped && (
                        <div
                          className="card-warp-flash-overlay absolute inset-0 rounded-[14px] sm:rounded-[18px] pointer-events-none z-30"
                          style={{
                            animationDelay: '0.4s',
                            background: `radial-gradient(circle, #FFFFFF 22%, ${suit.sparkColor} 68%, transparent 100%)`
                          }}
                        />
                      )}

                      {(isDragging || isSelected) && canDiscard && (
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FFFDF9] text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow-md pointer-events-none z-40">
                          {isDragging ? 'ปล่อยเพื่อสลายทิ้ง ↑' : 'ปัดขึ้น / แตะทิ้ง'}
                        </div>
                      )}

                      <div
                        className="absolute inset-1 rounded-[11px] sm:rounded-[14px] border pointer-events-none opacity-65"
                        style={{ borderColor: suit.borderColor }}
                      />

                      <div className="relative z-10 flex items-center justify-between leading-none px-0.5">
                        <span
                          className="text-sm sm:text-lg font-black tracking-tight"
                          style={{ color: suit.color }}
                        >
                          {card.rank}
                        </span>
                        <BerryIcon
                          suit={card.suit}
                          size={15}
                          className="sm:w-[19px] sm:h-[19px] drop-shadow-sm"
                        />
                      </div>

                      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                        <div
                          className="w-8 h-8 min-[390px]:w-9 min-[390px]:h-9 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shadow-inner border border-white/90"
                          style={{ background: suit.softBg }}
                        >
                          <BerryIcon
                            suit={card.suit}
                            size={24}
                            className="min-[390px]:w-[28px] min-[390px]:h-[28px] sm:w-[36px] sm:h-[36px] drop-shadow-sm"
                          />
                        </div>

                        {pairInfo && pairTheme ? (
                          <span
                            className="mt-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[10px] font-extrabold leading-none text-white shadow-sm border border-white/80"
                            style={{
                              background: `linear-gradient(120deg, ${pairInfo.colorA}, ${pairInfo.colorB})`
                            }}
                          >
                            ✨ {pairTheme.label}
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